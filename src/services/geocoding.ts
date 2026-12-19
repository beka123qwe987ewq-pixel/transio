import type { Coordinates, Place } from '@/types';

export type GeocodingErrorCode =
  | 'empty-query'
  | 'invalid-query'
  | 'not-found'
  | 'timeout'
  | 'network'
  | 'rate-limit'
  | 'server'
  | 'offline'
  | 'unknown';

export class GeocodingError extends Error {
  readonly code: GeocodingErrorCode;

  constructor(code: GeocodingErrorCode, message?: string) {
    super(message ?? `Geocoding error: ${code}`);
    this.name = 'GeocodingError';
    this.code = code;
  }
}

interface PhotonProperties {
  osm_type?: string;
  osm_id?: string | number;
  osm_key?: string;
  osm_value?: string;
  type?: string;
  name?: string;
  street?: string;
  housenumber?: string;
  postcode?: string;
  city?: string;
  district?: string;
  county?: string;
  state?: string;
  country?: string;
  countrycode?: string;
  [key: string]: unknown;
}

interface PhotonFeature {
  type: string;
  geometry?: {
    type: string;
    coordinates?: [number, number];
  };
  properties?: PhotonProperties;
}

interface PhotonResponse {
  features: PhotonFeature[];
}

const PHOTON_SEARCH_URL = 'https://photon.komoot.io/api/';
const PHOTON_REVERSE_URL = 'https://photon.komoot.io/reverse';
const SEARCH_BIAS = { latitude: 41.2, longitude: 74.5 };
const KYRGYZSTAN_BOUNDS = {
  minLat: 39.2,
  maxLat: 43.4,
  minLon: 69.2,
  maxLon: 87.4,
};
const CACHE_LIMIT = 200;

const cache = new Map<string, Place[]>();

function isFeatureCollection(value: unknown): value is PhotonResponse {
  return (
    typeof value === 'object' &&
    value !== null &&
    Array.isArray((value as PhotonResponse).features)
  );
}

function buildPlace(feature: PhotonFeature): Place | null {
  const properties = feature.properties;
  const coordinates = feature.geometry?.coordinates;
  if (!properties || !coordinates || coordinates.length < 2) return null;

  const [longitude, latitude] = coordinates;
  if (!Number.isFinite(longitude) || !Number.isFinite(latitude)) return null;

  const street = (properties.street ?? '').trim();
  const housenumber = (properties.housenumber ?? '').trim();
  const name = (properties.name ?? '').trim();
  const city = (properties.city ?? properties.district ?? properties.county ?? '').trim();
  const state = (properties.state ?? '').trim();
  const country = (properties.country ?? '').trim();
  const countryCode = (properties.countrycode ?? '').trim().toUpperCase();
  const hasNumber = Boolean(street && housenumber);
  const primary =
    hasNumber
      ? `${street}, ${housenumber}`
      : name && properties.osm_key !== 'highway'
        ? name
        : street || name || city || 'Location';

  const secondaryParts = [
    name && name !== primary ? name : '',
    street && street !== primary ? street : '',
    city && city !== primary ? city : '',
    state && state !== primary ? state : '',
    country && country !== primary ? country : '',
  ];
  const address = [...new Set(secondaryParts.filter(Boolean))].join(', ') || undefined;
  const id = `${properties.osm_type ?? 'feature'}_${properties.osm_id ?? `${longitude},${latitude}`}`;

  return {
    id,
    name: primary,
    address,
    coordinates: { latitude, longitude },
    type: 'poi',
    createdAt: Date.now(),
    category:
      properties.osm_key && properties.osm_value
        ? `${properties.osm_key}.${properties.osm_value}`
        : properties.type,
    countryCode: countryCode || undefined,
  };
}

function isKyrgyzstanPlace(place: Place): boolean {
  if (place.countryCode) return place.countryCode === 'KG';
  const { latitude, longitude } = place.coordinates;
  return (
    latitude >= KYRGYZSTAN_BOUNDS.minLat &&
    latitude <= KYRGYZSTAN_BOUNDS.maxLat &&
    longitude >= KYRGYZSTAN_BOUNDS.minLon &&
    longitude <= KYRGYZSTAN_BOUNDS.maxLon
  );
}

async function requestJson(
  url: string,
  signal?: AbortSignal,
  timeoutMs = 12000
): Promise<unknown> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), timeoutMs);
  const forwardAbort = () => controller.abort();

  if (signal) {
    if (signal.aborted) controller.abort();
    else signal.addEventListener('abort', forwardAbort, { once: true });
  }

  try {
    const response = await fetch(url, {
      signal: controller.signal,
      headers: { Accept: 'application/json' },
    });

    if (response.status === 429) throw new GeocodingError('rate-limit');
    if (response.status === 404) throw new GeocodingError('not-found');
    if (!response.ok) {
      throw new GeocodingError(response.status >= 500 ? 'server' : 'invalid-query');
    }

    return (await response.json()) as unknown;
  } catch (error) {
    if (error instanceof GeocodingError) throw error;
    if (controller.signal.aborted) throw new GeocodingError('timeout');
    throw new GeocodingError('network');
  } finally {
    clearTimeout(timeout);
    if (signal) signal.removeEventListener('abort', forwardAbort);
  }
}

function toPlaces(payload: unknown): Place[] {
  if (!isFeatureCollection(payload)) return [];
  return payload.features
    .map(buildPlace)
    .filter((place): place is Place => place !== null && isKyrgyzstanPlace(place));
}

export const geocodingService = {
  async search(query: string, signal?: AbortSignal): Promise<Place[]> {
    const trimmed = query.trim();
    if (trimmed.length < 2) return [];

    const key = trimmed.toLocaleLowerCase();
    const cached = cache.get(key);
    if (cached) return cached;

    const params = new URLSearchParams({
      q: trimmed,
      limit: '8',
      lat: String(SEARCH_BIAS.latitude),
      lon: String(SEARCH_BIAS.longitude),
    });

    const payload = await requestJson(`${PHOTON_SEARCH_URL}?${params.toString()}`, signal);
    const places = toPlaces(payload);

    if (cache.size >= CACHE_LIMIT) cache.clear();
    cache.set(key, places);

    return places;
  },

  async reverse(coords: Coordinates, signal?: AbortSignal): Promise<Place | null> {
    const params = new URLSearchParams({
      lat: String(coords.latitude),
      lon: String(coords.longitude),
      limit: '1',
    });

    const payload = await requestJson(`${PHOTON_REVERSE_URL}?${params.toString()}`, signal);
    const places = toPlaces(payload);
    return places[0] ?? null;
  },
};