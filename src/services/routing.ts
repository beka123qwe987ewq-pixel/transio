import type { Route, RouteMode, RoutePoint } from '@/types';

export type RoutingErrorCode =
  | 'invalid-route'
  | 'same-point'
  | 'no-route'
  | 'timeout'
  | 'network'
  | 'rate-limit'
  | 'server'
  | 'unknown';

export class RoutingError extends Error {
  readonly code: RoutingErrorCode;

  constructor(code: RoutingErrorCode, message?: string) {
    super(message ?? `Routing error: ${code}`);
    this.name = 'RoutingError';
    this.code = code;
  }
}

const BRouter_URL = 'https://brouter.de/brouter';
const PROFILES: Record<RouteMode, string> = {
  car: 'car-fast',
  walk: 'trekking',
};
const CACHE_LIMIT = 30;
const REQUEST_TIMEOUT_MS = 45000;

const cache = new Map<string, Route>();

function haversineMeters(
  a: [number, number],
  b: [number, number]
): number {
  const toRadians = (value: number) => (value * Math.PI) / 180;
  const [longitudeA, latitudeA] = a;
  const [longitudeB, latitudeB] = b;
  const lat1 = toRadians(latitudeA);
  const lat2 = toRadians(latitudeB);
  const deltaLat = lat2 - lat1;
  const deltaLon = toRadians(longitudeB - longitudeA);
  const haversine =
    Math.sin(deltaLat / 2) ** 2 +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(deltaLon / 2) ** 2;
  return 2 * 6371000 * Math.asin(Math.sqrt(haversine));
}

function isValidPoint(point: RoutePoint): boolean {
  return (
    Boolean(point.id) &&
    Boolean(point.name) &&
    Number.isFinite(point.coordinates.latitude) &&
    Number.isFinite(point.coordinates.longitude)
  );
}

function parseDuration(xml: string): number | null {
  const match = xml.match(
    /time\s*=\s*([0-9]+\s*h(?:\s*[0-9]+\s*m)?(?:\s*[0-9]+\s*s)?|[0-9]+\s*m(?:\s*[0-9]+\s*s)?|[0-9]+\s*s)/i
  );
  if (!match) return null;

  let seconds = 0;
  for (const part of match[1].matchAll(/(\d+)\s*(h|m|s)/g)) {
    const amount = Number(part[1]);
    const unit = part[2].toLowerCase();
    seconds += amount * (unit === 'h' ? 3600 : unit === 'm' ? 60 : 1);
  }
  return seconds;
}

function parseGpx(xml: string): {
  coordinates: [number, number][];
  distanceMeters: number;
  durationSeconds: number;
} {
  const document = new DOMParser().parseFromString(xml, 'application/xml');
  if (document.querySelector('parsererror')) {
    throw new RoutingError('no-route', 'Invalid routing response');
  }

  const points = Array.from(document.querySelectorAll('trkpt'))
    .map((point) => {
      const longitude = Number(point.getAttribute('lon'));
      const latitude = Number(point.getAttribute('lat'));
      return [longitude, latitude] as [number, number];
    })
    .filter(([longitude, latitude]) => Number.isFinite(longitude) && Number.isFinite(latitude));

  if (points.length < 2) {
    throw new RoutingError('no-route', 'Routing response has no geometry');
  }

  const distanceMatch = xml.match(/track-length\s*=\s*([0-9.]+)/i);
  const metadataDistance = distanceMatch ? Number(distanceMatch[1]) : Number.NaN;
  const routeDistance =
    Number.isFinite(metadataDistance) && metadataDistance > 0
      ? metadataDistance
      : points.reduce((total, point, index) => {
          if (index === 0) return total;
          return total + haversineMeters(points[index - 1], point);
        }, 0);

  const parsedDuration = parseDuration(xml);
  const durationSeconds = parsedDuration ?? 0;

  const toleranceMeters = 12;
  const simplified: [number, number][] = [points[0]];
  let last = points[0];

  for (const point of points.slice(1)) {
    if (haversineMeters(last, point) >= toleranceMeters) {
      simplified.push(point);
      last = point;
    }
  }

  const lastPoint = points[points.length - 1];
  if (simplified[simplified.length - 1] !== lastPoint) simplified.push(lastPoint);

  return {
    coordinates: simplified,
    distanceMeters: Math.round(routeDistance),
    durationSeconds: Math.max(1, Math.round(durationSeconds)),
  };
}

function cacheKey(
  mode: RouteMode,
  origin: RoutePoint,
  destination: RoutePoint
): string {
  return `${mode}|${origin.coordinates.longitude.toFixed(5)},${origin.coordinates.latitude.toFixed(5)}|${destination.coordinates.longitude.toFixed(5)},${destination.coordinates.latitude.toFixed(5)}`;
}

async function fetchRoute(
  origin: RoutePoint,
  destination: RoutePoint,
  mode: RouteMode
): Promise<{
  coordinates: [number, number][];
  distanceMeters: number;
  durationSeconds: number;
}> {
  const params = new URLSearchParams({
    lonlats: `${origin.coordinates.longitude},${origin.coordinates.latitude}|${destination.coordinates.longitude},${destination.coordinates.latitude}`,
    profile: PROFILES[mode],
    format: 'gpx',
    instructions: 'no',
    alternativeidx: '0',
  });

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  try {
    const response = await fetch(`${BRouter_URL}?${params.toString()}`, {
      signal: controller.signal,
      headers: {
        Accept: 'application/gpx+xml, application/xml;q=0.9, */*;q=0.8',
      },
    });

    if (response.status === 400) throw new RoutingError('no-route');
    if (response.status === 429) throw new RoutingError('rate-limit');
    if (!response.ok) {
      throw new RoutingError(response.status >= 500 ? 'server' : 'invalid-route');
    }

    return parseGpx(await response.text());
  } catch (error) {
    if (error instanceof RoutingError) throw error;
    if (controller.signal.aborted) throw new RoutingError('timeout');
    throw new RoutingError('network');
  } finally {
    clearTimeout(timeout);
  }
}

export const routingService = {
  async buildRoute(
    origin: RoutePoint,
    destination: RoutePoint,
    mode: RouteMode
  ): Promise<Route> {
    if (!isValidPoint(origin) || !isValidPoint(destination)) {
      throw new RoutingError('invalid-route');
    }
    if (haversineMeters(
      [origin.coordinates.longitude, origin.coordinates.latitude],
      [destination.coordinates.longitude, destination.coordinates.latitude]
    ) < 1) {
      throw new RoutingError('same-point');
    }

    const key = cacheKey(mode, origin, destination);
    const cached = cache.get(key);
    if (cached) return cached;

    let lastError: RoutingError | null = null;

    for (let attempt = 0; attempt < 2; attempt += 1) {
      try {
        const result = await fetchRoute(origin, destination, mode);
        const route: Route = {
          id: `route_${mode}_${origin.id}_${destination.id}_${Date.now()}`,
          origin,
          destination,
          mode,
          coordinates: result.coordinates,
          distanceMeters: result.distanceMeters,
          durationSeconds:
            result.durationSeconds > 0
              ? result.durationSeconds
              : Math.round(result.distanceMeters / (mode === 'car' ? 14.8 : 1.2)),
          provider: 'BRouter',
          createdAt: Date.now(),
        };

        if (cache.size >= CACHE_LIMIT) cache.clear();
        cache.set(key, route);
        return route;
      } catch (error) {
        lastError = error instanceof RoutingError ? error : new RoutingError('unknown');

        if (
          attempt === 0 &&
          (lastError.code === 'no-route' ||
            lastError.code === 'network' ||
            lastError.code === 'timeout')
        ) {
          await new Promise((resolve) => window.setTimeout(resolve, 600));
          continue;
        }

        throw lastError;
      }
    }

    throw lastError ?? new RoutingError('unknown');
  },
};