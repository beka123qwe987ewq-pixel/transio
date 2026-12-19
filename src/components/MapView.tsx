import { useEffect, useRef } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import type { Coordinates, Place, Route } from '@/types';

interface MapViewProps {
  initialCenter: [number, number];
  initialZoom: number;
  route: Route | null;
  userLocation: Coordinates | null;
  focusPlace: Place | null;
  dark: boolean;
  style?: 'standard' | 'voyager';
}

const TILE_LAYERS = {
  light: 'https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}.png',
  dark: 'https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}.png',
  voyager: 'https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}.png',
};

function tileUrl(dark: boolean, style: 'standard' | 'voyager'): string {
  if (dark) return TILE_LAYERS.dark;
  return style === 'voyager' ? TILE_LAYERS.voyager : TILE_LAYERS.light;
}

const ATTRIBUTION =
  '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &middot; ' +
  '<a href="https://carto.com/attributions">CARTO</a> &middot; ' +
  '<a href="https://brouter.de">BRouter</a> &middot; ' +
  '<a href="https://photon.komoot.io">Photon</a>';

const userIcon = L.divIcon({
  className: 'map-user-marker',
  html: '<span class="map-user-dot"></span>',
  iconSize: [22, 22],
  iconAnchor: [11, 11],
});

const placeIcon = L.divIcon({
  className: 'map-place-marker',
  html: '<span class="map-place-pin"></span>',
  iconSize: [28, 36],
  iconAnchor: [14, 32],
});

export function MapView({
  initialCenter,
  initialZoom,
  route,
  userLocation,
  focusPlace,
  dark,
  style = 'standard',
}: MapViewProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const tileRef = useRef<L.TileLayer | null>(null);
  const overlayRef = useRef<L.LayerGroup | null>(null);
  const initialStyleRef = useRef(style);

  useEffect(() => {
    const container = containerRef.current;
    if (!container || mapRef.current) return;

    const map = L.map(container, {
      center: initialCenter,
      zoom: initialZoom,
      zoomControl: false,
      attributionControl: true,
    });

    tileRef.current = L.tileLayer(tileUrl(false, initialStyleRef.current), {
      subdomains: 'abcd',
      maxZoom: 20,
      attribution: ATTRIBUTION,
    }).addTo(map);

    L.control.zoom({ position: 'bottomright' }).addTo(map);
    L.control.scale({ position: 'bottomleft', imperial: false }).addTo(map);
    overlayRef.current = L.layerGroup().addTo(map);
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
      tileRef.current = null;
      overlayRef.current = null;
    };
  }, [initialCenter, initialZoom]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !tileRef.current) return;

    tileRef.current.remove();
    tileRef.current = L.tileLayer(tileUrl(dark, style), {
      subdomains: 'abcd',
      maxZoom: 20,
      attribution: ATTRIBUTION,
    }).addTo(map);
  }, [dark, style]);

  useEffect(() => {
    const map = mapRef.current;
    const overlay = overlayRef.current;
    if (!map || !overlay) return;

    overlay.clearLayers();

    const routeColor = dark ? '#7fe3ff' : '#36bffa';

    if (route && route.coordinates.length > 1) {
      const latlngs = route.coordinates.map(
        ([longitude, latitude]) => [latitude, longitude] as [number, number]
      );

      L.polyline(latlngs, {
        color: '#0f172a',
        weight: 12,
        opacity: 0.28,
      }).addTo(overlay);
      L.polyline(latlngs, {
        color: routeColor,
        weight: 6,
        opacity: 0.95,
        lineCap: 'round',
        lineJoin: 'round',
      }).addTo(overlay);

      L.circleMarker([route.origin.coordinates.latitude, route.origin.coordinates.longitude], {
        radius: 8,
        color: '#ffffff',
        weight: 3,
        fillColor: '#16a34a',
        fillOpacity: 1,
      })
        .addTo(overlay)
        .bindPopup(route.origin.name);

      L.circleMarker(
        [route.destination.coordinates.latitude, route.destination.coordinates.longitude],
        {
          radius: 8,
          color: '#ffffff',
          weight: 3,
          fillColor: '#dc2626',
          fillOpacity: 1,
        }
      )
        .addTo(overlay)
        .bindPopup(route.destination.name);
    }

    if (userLocation) {
      L.circle([userLocation.latitude, userLocation.longitude], {
        radius: userLocation.accuracy ?? 50,
        color: routeColor,
        weight: 1,
        fillColor: routeColor,
        fillOpacity: 0.14,
      }).addTo(overlay);

      L.marker([userLocation.latitude, userLocation.longitude], {
        icon: userIcon,
        interactive: false,
      }).addTo(overlay);
    }

    if (focusPlace) {
      L.marker(
        [focusPlace.coordinates.latitude, focusPlace.coordinates.longitude],
        { icon: placeIcon }
      )
        .addTo(overlay)
        .bindPopup(focusPlace.name)
        .openPopup();
    }

    if (focusPlace) {
      map.flyTo(
        [focusPlace.coordinates.latitude, focusPlace.coordinates.longitude],
        16,
        { duration: 0.8 }
      );
    } else if (route && route.coordinates.length > 1) {
      const latlngs = route.coordinates.map(
        ([longitude, latitude]) => [latitude, longitude] as [number, number]
      );
      map.fitBounds(L.latLngBounds(latlngs), { padding: [48, 48], maxZoom: 15 });
    } else if (userLocation) {
      map.flyTo(
        [userLocation.latitude, userLocation.longitude],
        Math.max(map.getZoom(), 15),
        { duration: 0.8 }
      );
    }
  }, [route, userLocation, focusPlace, dark]);

  return (
    <div className="map-view">
      <div
        ref={containerRef}
        className="map-canvas"
        role="application"
        aria-label="Map"
      />
    </div>
  );
}