import type { TransitStop } from '../types';

const OVERPASS_ENDPOINTS = [
  'https://overpass-api.de/api/interpreter',
  'https://overpass.kumi.systems/api/interpreter'
];

interface OverpassElement {
  type: string;
  id: number;
  lat?: number;
  lon?: number;
  center?: { lat: number; lon: number };
  tags?: Record<string, string>;
}

interface OverpassResponse {
  elements: OverpassElement[];
}

export async function fetchStops(
  bbox: [number, number, number, number],
  signal?: AbortSignal
): Promise<TransitStop[]> {
  const [south, west, north, east] = bbox;
  const query = `[out:json][timeout:25];
(
  node["highway"="bus_stop"](${south},${west},${north},${east});
  node["public_transport"="platform"](${south},${west},${north},${east});
  node["public_transport"="stop_position"](${south},${west},${north},${east});
  way["public_transport"="platform"](${south},${west},${north},${east});
  relation["public_transport"="stop_area"](${south},${west},${north},${east});
);
out center tags;`;

  let lastError: unknown;
  for (const endpoint of OVERPASS_ENDPOINTS) {
    try {
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded;charset=UTF-8' },
        body: `data=${encodeURIComponent(query)}`,
        signal
      });
      if (!response.ok) throw new Error(`Overpass HTTP ${response.status}`);
      const data = (await response.json()) as OverpassResponse;

      const unique = new Map<string, TransitStop>();
      for (const element of data.elements ?? []) {
        const lat = element.lat ?? element.center?.lat;
        const lon = element.lon ?? element.center?.lon;
        if (typeof lat !== 'number' || typeof lon !== 'number') continue;

        const tags = element.tags ?? {};
        const name = tags.name || tags['name:ru'] || tags['name:ky'] || tags.ref || 'Остановка без названия';
        const kind = tags.highway === 'bus_stop'
          ? 'bus_stop'
          : tags.public_transport || 'platform';

        const stop: TransitStop = {
          id: `${element.type}/${element.id}`,
          name,
          lat,
          lon,
          kind,
          source: 'OpenStreetMap'
        };
        unique.set(stop.id, stop);
      }
      return [...unique.values()];
    } catch (error) {
      if (signal?.aborted) throw error;
      lastError = error;
    }
  }
  throw lastError instanceof Error ? lastError : new Error('All Overpass endpoints failed');
}
