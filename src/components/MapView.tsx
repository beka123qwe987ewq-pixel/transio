import { useEffect, useImperativeHandle, useRef } from 'react';
import L from 'leaflet';
import { maplibreGL } from '@maplibre/maplibre-gl-leaflet';
import 'maplibre-gl/dist/maplibre-gl.css';
import 'leaflet/dist/leaflet.css';
import type {
  Coordinates,
  Place,
  Route,
  LiveVehicle,
  RouteShape,
} from '@/types';

interface MapViewProps {
  initialCenter: [number, number];
  initialZoom: number;
  route: Route | null;
  userLocation: Coordinates | null;
  focusPlace: Place | null;
  vehicles: LiveVehicle[];
  routeShapes: RouteShape[];
  dark: boolean;
  onError?: (message: string) => void;
  zoomApiRef?: React.Ref<{ zoomIn: () => void; zoomOut: () => void; centerOn: (lat: number, lng: number) => void }>;
  navigationMode?: boolean;
  carPosition?: Coordinates | null;
  carHeading?: number;
  traveledIndex?: number;
  onUserPan?: () => void;
}

const STYLE_URLS = {
  light: 'https://tiles.openfreemap.org/styles/positron',
  dark: 'https://tiles.openfreemap.org/styles/fiord',
} as const;

const GRAPHITE_PAINT = {
  light: {
    background: '#e5e7eb',
    water: '#9ca3af',
    landuse: '#f3f4f6',
    building: '#d1d5db',
    park: '#a3bfa6',
    wood: '#bbc7b3',
    road: '#9ca3af',
    roadMajor: '#ffffff',
    boundary: '#d1d5db',
    label: '#374151',
    labelHalo: '#ffffff',
  },
  dark: {
    background: '#374151',
    water: '#4b5563',
    landuse: '#4b5563',
    building: '#6b7280',
    park: '#3f624f',
    wood: '#4a5d48',
    road: '#6b7280',
    roadMajor: '#9ca3af',
    boundary: '#4b5563',
    label: '#e5e7eb',
    labelHalo: '#374151',
  },
} as const;

function applyGraphiteStyle(maplibreMap: any, dark: boolean) {
  const theme = dark ? GRAPHITE_PAINT.dark : GRAPHITE_PAINT.light;

  const layers = maplibreMap.getStyle().layers ?? [];

  for (const layer of layers) {
    const id = layer.id;
    const type = layer.type;

    try {
      if (type === 'background') {
        maplibreMap.setPaintProperty(id, 'background-color', theme.background);
      } else if (type === 'fill' || type === 'fill-extrusion') {
        if (id.includes('water') || id === 'waterway') {
          maplibreMap.setPaintProperty(id, 'fill-color', theme.water);
        } else if (
          id.includes('park') ||
          id.includes('wood') ||
          id.includes('landcover') ||
          id.includes('glacier') ||
          id.includes('ice_shelf')
        ) {
          maplibreMap.setPaintProperty(id, 'fill-color', theme.park);
        } else if (id.includes('landuse')) {
          maplibreMap.setPaintProperty(id, 'fill-color', theme.landuse);
        } else if (id.includes('building')) {
          maplibreMap.setPaintProperty(id, 'fill-color', theme.building);
        } else {
          maplibreMap.setPaintProperty(id, 'fill-color', theme.landuse);
        }
      } else if (type === 'line') {
        if (id.includes('water') || id.includes('waterway')) {
          maplibreMap.setPaintProperty(id, 'line-color', theme.water);
        } else if (id.includes('boundary')) {
          maplibreMap.setPaintProperty(id, 'line-color', theme.boundary);
        } else if (id.includes('railway')) {
          maplibreMap.setPaintProperty(id, 'line-color', theme.road);
        } else if (
          id.includes('highway') ||
          id.includes('road') ||
          id.includes('tunnel') ||
          id.includes('aeroway')
        ) {
          if (
            id.includes('major') ||
            id.includes('motorway') ||
            id.includes('bridge') ||
            id.includes('inner')
          ) {
            maplibreMap.setPaintProperty(id, 'line-color', theme.roadMajor);
          } else {
            maplibreMap.setPaintProperty(id, 'line-color', theme.road);
          }
        } else {
          maplibreMap.setPaintProperty(id, 'line-color', theme.road);
        }
      } else if (type === 'symbol') {
        maplibreMap.setPaintProperty(id, 'text-color', theme.label);
        maplibreMap.setPaintProperty(id, 'text-halo-color', theme.labelHalo);
        maplibreMap.setPaintProperty(id, 'text-halo-width', 1.5);
      } else if (type === 'circle') {
        maplibreMap.setPaintProperty(id, 'circle-color', theme.building);
      }
    } catch {
      // layer may not support this property
    }
  }
}

function addHouseNumberLayer(maplibreMap: any, dark: boolean) {
  const layerId = 'house-number-label';
  if (maplibreMap.getLayer(layerId)) return;

  const theme = dark ? GRAPHITE_PAINT.dark : GRAPHITE_PAINT.light;

  try {
    maplibreMap.addLayer({
      id: layerId,
      type: 'symbol',
      source: 'openmaptiles',
      'source-layer': 'building',
      filter: ['==', '$type', 'Point'],
      minzoom: 16,
      layout: {
        'text-field': ['get', 'addr:housenumber'],
        'text-size': 10,
        'text-font': ['Open Sans Regular', 'Arial Unicode MS Regular', 'sans-serif'],
        'text-anchor': 'center',
        'text-allow-overlap': true,
        'text-ignore-placement': true,
      },
      paint: {
        'text-color': theme.label,
        'text-halo-color': theme.labelHalo,
        'text-halo-width': 1.5,
      },
    });
  } catch {
    // layer may not be supported
  }
}

const ATTRIBUTION =
  '© <a href="https://openfreemap.org" target="_blank" rel="noopener noreferrer">OpenFreeMap</a> · ' +
  '© <a href="https://openmaptiles.org" target="_blank" rel="noopener noreferrer">OpenMapTiles</a> · ' +
  '© <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap</a> contributors';

const userIcon = L.divIcon({
  className: 'map-user-marker',
  html: `<svg width="24" height="24" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
    <defs>
      <filter id="userShadow" x="-50%" y="-50%" width="200%" height="200%">
        <feDropShadow dx="0" dy="1" stdDeviation="1" flood-color="#000" flood-opacity="0.3"/>
      </filter>
    </defs>
    <g filter="url(#userShadow)">
      <circle cx="12" cy="12" r="5" fill="#3b82f6" stroke="#fff" stroke-width="2"/>
      <path d="M12 2 L16 9 L12 7 L8 9 Z" fill="#1d4ed8" stroke="#fff" stroke-width="1" stroke-linejoin="round"/>
    </g>
  </svg>`,
  iconSize: [24, 24],
  iconAnchor: [12, 12],
});

const carIcon = L.divIcon({
  className: 'map-car-marker',
  html: `<svg width="36" height="36" viewBox="0 0 36 36" xmlns="http://www.w3.org/2000/svg">
    <defs>
      <filter id="carShadow" x="-50%" y="-50%" width="200%" height="200%">
        <feDropShadow dx="0" dy="1" stdDeviation="1.5" flood-color="#000" flood-opacity="0.35"/>
      </filter>
    </defs>
    <g filter="url(#carShadow)">
      <ellipse cx="18" cy="20" rx="9" ry="13" fill="#1e40af" stroke="#fff" stroke-width="1.5"/>
      <rect x="11" y="10" width="14" height="16" rx="4" fill="#3b82f6" stroke="#fff" stroke-width="1.5"/>
      <rect x="13" y="12" width="10" height="5" rx="1.5" fill="#bfdbfe"/>
      <rect x="13" y="20" width="10" height="3" rx="1" fill="#1e3a8a"/>
      <circle cx="13" cy="27" r="2" fill="#111"/>
      <circle cx="23" cy="27" r="2" fill="#111"/>
      <circle cx="13" cy="9" r="2" fill="#111"/>
      <circle cx="23" cy="9" r="2" fill="#111"/>
    </g>
  </svg>`,
  iconSize: [36, 36],
  iconAnchor: [18, 18],
});

const placeIcon = L.divIcon({
  className: 'map-place-marker',
  html: '<span class="map-place-pin"></span>',
  iconSize: [28, 36],
  iconAnchor: [14, 32],
});

const vehicleIcon = L.divIcon({
  className: 'map-vehicle-marker',
  html: '<span class="map-vehicle-dot"></span>',
  iconSize: [18, 18],
  iconAnchor: [9, 9],
});

const originIcon = L.divIcon({
  className: 'map-route-origin-marker',
  html: '<span class="map-route-letter map-route-letter-a">A</span>',
  iconSize: [26, 26],
  iconAnchor: [13, 13],
});

const destinationIcon = L.divIcon({
  className: 'map-route-destination-marker',
  html: '<span class="map-route-letter map-route-letter-b">B</span>',
  iconSize: [26, 26],
  iconAnchor: [13, 13],
});

export function MapView({
  initialCenter,
  initialZoom,
  route,
  userLocation,
  focusPlace,
  vehicles,
  routeShapes,
  dark,
  onError,
  zoomApiRef,
  navigationMode,
  carPosition,
  carHeading,
  traveledIndex,
  onUserPan,
}: MapViewProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const layerRef = useRef<ReturnType<typeof maplibreGL> | null>(null);
  const overlayRef = useRef<L.LayerGroup | null>(null);
  const routeLayersRef = useRef<L.Layer[]>([]);
  const vehicleMarkersRef = useRef<Map<string, L.Marker>>(new Map());
  const routeShapeLayersRef = useRef<L.Polyline[]>([]);
  const initialDarkRef = useRef(dark);
  const darkRef = useRef(dark);
  const onErrorRef = useRef(onError);
  const zoomApiRefInternal = useRef<{ zoomIn: () => void; zoomOut: () => void } | null>(null);

  useEffect(() => {
    darkRef.current = dark;
  }, [dark]);

  useEffect(() => {
    onErrorRef.current = onError;
  }, [onError]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container || mapRef.current) return;

    const map = L.map(container, {
      center: initialCenter,
      zoom: initialZoom,
      zoomControl: false,
      attributionControl: false,
      minZoom: 2,
      maxZoom: 20,
      maxBounds: [
        [39.2, 69.2],
        [43.4, 87.4],
      ],
      maxBoundsViscosity: 0.8,
    });

    const layer = maplibreGL({
      style: STYLE_URLS[initialDarkRef.current ? 'dark' : 'light'],
      interactive: false,
      attributionControl: false,
      fadeDuration: 0,
    }).addTo(map);

    const maplibreMap = layer.getMaplibreMap();
    const attribution = L.control.attribution({ position: 'bottomright' }).addTo(map);
    const syncAttribution = () => {
      const container = attribution.getContainer();
      if (container) container.innerHTML = ATTRIBUTION;
    };

    const syncMap = () => {
      syncAttribution();
      applyGraphiteStyle(maplibreMap, darkRef.current);
      addHouseNumberLayer(maplibreMap, darkRef.current);
      if (darkRef.current && maplibreMap.getLayer('landcover_wood')) {
        maplibreMap.setLayoutProperty('landcover_wood', 'visibility', 'none');
      }
    };

    if (maplibreMap.loaded()) syncMap();
    else maplibreMap.on('load', syncMap);

    L.control.scale({ position: 'bottomleft', imperial: false }).addTo(map);
    overlayRef.current = L.layerGroup().addTo(map);
    mapRef.current = map;
    layerRef.current = layer;

    zoomApiRefInternal.current = {
      zoomIn: () => map.zoomIn(),
      zoomOut: () => map.zoomOut(),
    };

    let frame = 0;
    const resize = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        map.invalidateSize();
        maplibreMap.resize();
      });
    };
    const observer = new ResizeObserver(resize);
    observer.observe(container);
    resize();

    let errorTimer = 0;
    const handleMapError = (event: { error?: { message?: string } }) => {
      window.clearTimeout(errorTimer);
      errorTimer = window.setTimeout(() => {
        onErrorRef.current?.(event.error?.message ?? 'Map failed to load');
      }, 1200);
    };
    maplibreMap.on('error', handleMapError);

    if (onUserPan) {
      map.on('dragstart', onUserPan);
    }

    return () => {
      maplibreMap.off('error', handleMapError);
      window.clearTimeout(errorTimer);
      observer.disconnect();
      cancelAnimationFrame(frame);
      map.remove();
      mapRef.current = null;
      layerRef.current = null;
      overlayRef.current = null;
    };
  }, [initialCenter, initialZoom]);

  useEffect(() => {
    const maplibreMap = layerRef.current?.getMaplibreMap();
    if (!maplibreMap) return;
    maplibreMap.setStyle(STYLE_URLS[dark ? 'dark' : 'light']);
    const onStyleLoad = () => {
      applyGraphiteStyle(maplibreMap, dark);
      addHouseNumberLayer(maplibreMap, dark);
    };
    if (maplibreMap.loaded()) onStyleLoad();
    else maplibreMap.once('load', onStyleLoad);
    return () => {
      try { maplibreMap.off('load', onStyleLoad); } catch { }
    };
  }, [dark]);

  useEffect(() => {
    const map = mapRef.current;
    const overlay = overlayRef.current;
    if (!map || !overlay) return;

    // Remove only previous route-related layers (not vehicle/user/car markers)
    for (const l of routeLayersRef.current) {
      try { overlay.removeLayer(l); } catch { /* ignore */ }
    }
    routeLayersRef.current = [];
    const track = (l: L.Layer) => { routeLayersRef.current.push(l); return l; };

    const routeColor = '#36bffa';

    if (route && route.coordinates.length > 1) {
      const latlngs = route.coordinates.map(
        ([longitude, latitude]) => [latitude, longitude] as [number, number]
      );

      const ti = Math.max(0, Math.min(latlngs.length - 1, traveledIndex ?? 0));

      if (ti > 0) {
        track(L.polyline(latlngs.slice(0, ti + 1), {
          color: '#9ca3af',
          weight: 6,
          opacity: 0.7,
          lineCap: 'round',
          lineJoin: 'round',
        }).addTo(overlay));
      }
      const remaining = latlngs.slice(ti);
      if (remaining.length > 1) {
        track(L.polyline(remaining, {
          color: '#0f172a',
          weight: 10,
          opacity: 0.55,
          lineCap: 'round',
          lineJoin: 'round',
        }).addTo(overlay));
        track(L.polyline(remaining, {
          color: routeColor,
          weight: 6,
          opacity: 0.95,
          lineCap: 'round',
          lineJoin: 'round',
        }).addTo(overlay));
      }

      track(L.marker(
        [route.origin.coordinates.latitude, route.origin.coordinates.longitude],
        { icon: originIcon, interactive: false }
      ).addTo(overlay).bindPopup(route.origin.name));

      track(L.marker(
        [route.destination.coordinates.latitude, route.destination.coordinates.longitude],
        { icon: destinationIcon, interactive: false }
      ).addTo(overlay).bindPopup(route.destination.name));
    }

    if (userLocation && !navigationMode) {
      const circle = L.circle([userLocation.latitude, userLocation.longitude], {
        radius: userLocation.accuracy ?? 50,
        color: routeColor,
        weight: 1,
        fillColor: routeColor,
        fillOpacity: 0.14,
      }).addTo(overlay);
      track(circle);

      const m = L.marker([userLocation.latitude, userLocation.longitude], {
        icon: userIcon,
        interactive: false,
      }).addTo(overlay);
      track(m);
    }

    if (focusPlace) {
      const m = L.marker(
        [focusPlace.coordinates.latitude, focusPlace.coordinates.longitude],
        { icon: placeIcon }
      ).addTo(overlay);
      track(m);
    }
  }, [route, userLocation, focusPlace, dark, traveledIndex, navigationMode]);

  // Car marker during navigation
  const carMarkerRef = useRef<L.Marker | null>(null);
  useEffect(() => {
    const overlay = overlayRef.current;
    if (!overlay) return;

    if (!navigationMode) {
      if (carMarkerRef.current) {
        overlay.removeLayer(carMarkerRef.current);
        carMarkerRef.current = null;
      }
      return;
    }

    if (!carMarkerRef.current) {
      const marker = L.marker([0, 0], {
        icon: carIcon,
        interactive: false,
        zIndexOffset: 1000,
      }).addTo(overlay);
      carMarkerRef.current = marker;
    }

    return () => {
      // keep marker; cleanup on unmount handled below
    };
  }, [navigationMode]);

  useEffect(() => {
    const marker = carMarkerRef.current;
    if (!marker || !navigationMode || !carPosition) return;
    marker.setLatLng([carPosition.latitude, carPosition.longitude]);
    const el = marker.getElement();
    if (el) {
      const inner = el.querySelector('.map-car-icon') as HTMLElement | null;
      if (inner) inner.style.transform = `rotate(${carHeading ?? 0}deg)`;
    }
  }, [navigationMode, carPosition, carHeading]);

  useEffect(() => {
    return () => {
      const overlay = overlayRef.current;
      if (carMarkerRef.current && overlay) {
        overlay.removeLayer(carMarkerRef.current);
        carMarkerRef.current = null;
      }
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    const overlay = overlayRef.current;
    if (!map || !overlay) return;

    const activeIds = new Set(vehicles.map((v) => v.id));

    for (const vehicle of vehicles) {
      const latlng: [number, number] = [vehicle.latitude, vehicle.longitude];
      const existing = vehicleMarkersRef.current.get(vehicle.id);

      if (existing) {
        existing.setLatLng(latlng);
      } else {
        const marker = L.marker(latlng, {
          icon: vehicleIcon,
          interactive: true,
        })
          .addTo(overlay)
          .bindPopup(
            `<strong>${vehicle.vehicle_number ?? 'Автобус'}</strong><br>` +
            `${vehicle.route_number ?? ''} ${vehicle.route_name ?? ''}`.trim()
          );
        vehicleMarkersRef.current.set(vehicle.id, marker);
      }
    }

    for (const id of vehicleMarkersRef.current.keys()) {
      if (!activeIds.has(id)) {
        const marker = vehicleMarkersRef.current.get(id);
        if (marker) {
          overlay.removeLayer(marker);
          vehicleMarkersRef.current.delete(id);
        }
      }
    }
  }, [vehicles, overlayRef]);

  useEffect(() => {
    const map = mapRef.current;
    const overlay = overlayRef.current;
    if (!map || !overlay) return;

    for (const layer of routeShapeLayersRef.current) {
      overlay.removeLayer(layer);
    }
    routeShapeLayersRef.current = [];

    for (const shape of routeShapes) {
      if (shape.latitude == null || shape.longitude == null) continue;
      const latlng: [number, number] = [shape.latitude, shape.longitude];
      const polyline = L.polyline([latlng], {
        color: '#36bffa',
        weight: 3,
        opacity: 0.6,
      }).addTo(overlay);
      routeShapeLayersRef.current.push(polyline);
    }
  }, [routeShapes, overlayRef]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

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
      map.fitBounds(L.latLngBounds(latlngs), { padding: [110, 60], paddingTopLeft: [60, 110], paddingBottomRight: [60, 200], maxZoom: 15 });
    } else if (userLocation) {
      map.flyTo(
        [userLocation.latitude, userLocation.longitude],
        Math.max(map.getZoom(), 15),
        { duration: 0.8 }
      );
    } else if (vehicles.length > 0) {
      const bounds = vehicles.map((v) => [v.latitude, v.longitude] as [number, number]);
      map.fitBounds(L.latLngBounds(bounds), { padding: [48, 48], maxZoom: 14 });
    }
  }, [focusPlace, route, userLocation, vehicles]);

  useImperativeHandle(
    zoomApiRef,
    () => ({
      zoomIn: () => mapRef.current?.zoomIn(),
      zoomOut: () => mapRef.current?.zoomOut(),
      centerOn: (lat: number, lng: number) => {
        const m = mapRef.current;
        if (m) m.setView([lat, lng], Math.max(m.getZoom(), 16), { animate: true, duration: 0.6 });
      },
    }),
    []
  );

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
