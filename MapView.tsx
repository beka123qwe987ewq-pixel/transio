import { useEffect, useRef } from 'react';
import maplibregl, { type Map as MapLibreMap } from 'maplibre-gl';
import type { TransitStop } from '../types';

interface Props {
  center: [number, number];
  zoom: number;
  stops: TransitStop[];
  selectedStop: TransitStop | null;
  onSelectStop: (stop: TransitStop) => void;
  onMapReady?: (map: MapLibreMap) => void;
}

const styleUrl = import.meta.env.VITE_MAP_STYLE_URL || 'https://tiles.openfreemap.org/styles/liberty';

export default function MapView({ center, zoom, stops, selectedStop, onSelectStop, onMapReady }: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<MapLibreMap | null>(null);
  const onSelectRef = useRef(onSelectStop);

  useEffect(() => { onSelectRef.current = onSelectStop; }, [onSelectStop]);

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;
    const map = new maplibregl.Map({
      container: containerRef.current,
      style: styleUrl,
      center,
      zoom,
      attributionControl: true
    });
    map.addControl(new maplibregl.NavigationControl({ showCompass: false }), 'top-right');
    mapRef.current = map;
    map.on('load', () => onMapReady?.(map));
    return () => {
      map.remove();
      mapRef.current = null;
    };
  // Initial map creation only. City changes are handled below.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    if (map) map.flyTo({ center, zoom, duration: 850 });
  }, [center, zoom]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    const updateStops = () => {
      const geojson: GeoJSON.FeatureCollection<GeoJSON.Point> = {
      type: 'FeatureCollection',
      features: stops.map(stop => ({
        type: 'Feature',
        geometry: { type: 'Point', coordinates: [stop.lon, stop.lat] },
        properties: { id: stop.id, name: stop.name, kind: stop.kind }
      }))
    };

      const source = map.getSource('transio-stops') as maplibregl.GeoJSONSource | undefined;
      if (source) {
        source.setData(geojson);
      } else {
        map.addSource('transio-stops', { type: 'geojson', data: geojson });
        map.addLayer({
        id: 'transio-stops-circles',
        type: 'circle',
        source: 'transio-stops',
        paint: {
          'circle-radius': ['interpolate', ['linear'], ['zoom'], 9, 3, 14, 6, 17, 8],
          'circle-color': '#0D9488',
          'circle-stroke-color': '#FFFFFF',
          'circle-stroke-width': 1.5
        }
      });
        map.addLayer({
          id: 'transio-stops-hit',
          type: 'circle',
          source: 'transio-stops',
          paint: { 'circle-radius': 14, 'circle-color': '#000000', 'circle-opacity': 0 }
        });
        map.on('click', 'transio-stops-hit', event => {
          const feature = event.features?.[0];
          const id = feature?.properties?.id;
          const stop = stops.find(item => item.id === id);
          if (stop) onSelectRef.current(stop);
        });
        map.on('mouseenter', 'transio-stops-hit', () => { map.getCanvas().style.cursor = 'pointer'; });
        map.on('mouseleave', 'transio-stops-hit', () => { map.getCanvas().style.cursor = ''; });
      }
    };

    if (map.isStyleLoaded()) updateStops();
    else map.once('load', updateStops);
  }, [stops]);

  useEffect(() => {
    const map = mapRef.current;
    if (map && selectedStop) {
      map.flyTo({ center: [selectedStop.lon, selectedStop.lat], zoom: 16, duration: 650 });
    }
  }, [selectedStop]);

  return <div className="map-canvas" ref={containerRef} />;
}
