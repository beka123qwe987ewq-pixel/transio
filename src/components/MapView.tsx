import { useEffect, useRef } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { Crosshair } from 'lucide-react';
import { geolocationService } from '@/services';
import { BISHKEK_CENTER, BISHKEK_ZOOM } from './mapConstants';

interface MapViewProps {
  center?: [number, number];
  zoom?: number;
}

export function MapView({ center = BISHKEK_CENTER, zoom = BISHKEK_ZOOM }: MapViewProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container || mapRef.current) return;

    const map = L.map(container, {
      center,
      zoom,
      zoomControl: false,
      attributionControl: true,
    });

    L.tileLayer('https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}.png', {
      subdomains: 'abcd',
      maxZoom: 19,
      attribution:
        '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>',
    }).addTo(map);

    L.control.zoom({ position: 'bottomright' }).addTo(map);

    const pinIcon = L.divIcon({
      className: 'map-pin',
      html: '<span class="map-pin-dot"></span>',
      iconSize: [20, 20],
      iconAnchor: [10, 10],
    });

    L.marker(center, { icon: pinIcon, interactive: false }).addTo(map);

    mapRef.current = map;

    let frame = 0;
    const resize = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => map.invalidateSize());
    };
    const observer = new ResizeObserver(resize);
    observer.observe(container);

    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
      map.remove();
      mapRef.current = null;
    };
  }, [center, zoom]);

  const handleLocate = async () => {
    const map = mapRef.current;
    if (!map) return;
    try {
      const position = await geolocationService.getCurrentPosition();
      map.flyTo([position.latitude, position.longitude], 15, { duration: 0.8 });
    } catch {
      map.flyTo(center, Math.max(zoom, 14), { duration: 0.8 });
    }
  };

  return (
    <div className="map-view">
      <div ref={containerRef} className="map-canvas" role="application" aria-label="Map" />
      <button type="button" className="map-locate-btn" onClick={handleLocate} aria-label="Locate me">
        <Crosshair />
      </button>
    </div>
  );
}