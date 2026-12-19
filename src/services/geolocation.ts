import { Geolocation } from '@capacitor/geolocation';
import type { Coordinates, LocationPermission } from '@/types';

const GEOLOCATION_OPTIONS: PositionOptions = {
  enableHighAccuracy: true,
  timeout: 10000,
  maximumAge: 60000,
};

export type GeolocationErrorCode =
  | 'permission-denied'
  | 'timeout'
  | 'position-unavailable'
  | 'unknown';

export class GeolocationError extends Error {
  readonly code: GeolocationErrorCode;

  constructor(code: GeolocationErrorCode, message?: string) {
    super(message ?? `Geolocation error: ${code}`);
    this.name = 'GeolocationError';
    this.code = code;
  }
}

export interface GeolocationService {
  requestPermission(): Promise<LocationPermission>;
  getCurrentPosition(): Promise<Coordinates>;
  watchPosition(onChange: (coords: Coordinates) => void): () => void;
}

class GeolocationServiceImpl implements GeolocationService {
  async requestPermission(): Promise<LocationPermission> {
    try {
      const status = await Geolocation.requestPermissions();
      return {
        granted: status.location === 'granted',
        status: status.location === 'granted' ? 'granted' : status.location === 'denied' ? 'denied' : 'prompt',
      };
    } catch {
      return { granted: false, status: 'denied' };
    }
  }

  async getCurrentPosition(): Promise<Coordinates> {
    try {
      const position = await Geolocation.getCurrentPosition(GEOLOCATION_OPTIONS);
      return this.mapPosition(position);
    } catch (err) {
      throw this.mapError(err);
    }
  }

  watchPosition(onChange: (coords: Coordinates) => void): () => void {
    let watchId: string | null = null;

    Geolocation.watchPosition(
      { ...GEOLOCATION_OPTIONS, enableHighAccuracy: true },
      (position) => {
        if (position) onChange(this.mapPosition(position));
      }
    )
      .then((id) => {
        watchId = id;
      })
      .catch(() => {
        // ignore watch errors
      });

    return async () => {
      if (watchId) {
        try {
          await Geolocation.clearWatch({ id: watchId });
        } catch {
          // ignore
        }
        watchId = null;
      }
    };
  }

  private mapPosition(position: {
    coords: {
      latitude: number;
      longitude: number;
      accuracy: number;
      altitude: number | null;
      speed: number | null;
      heading: number | null;
    };
    timestamp: number;
  }): Coordinates {
    return {
      latitude: position.coords.latitude,
      longitude: position.coords.longitude,
      accuracy: position.coords.accuracy,
      altitude: position.coords.altitude ?? undefined,
      speed: position.coords.speed ?? undefined,
      heading: position.coords.heading ?? undefined,
      timestamp: position.timestamp,
    };
  }

  private mapError(err: unknown): GeolocationError {
    if (err instanceof GeolocationError) return err;

    const message = err instanceof Error ? err.message : '';
    const code = (err as { code?: number }).code;

    if (code === 1 || /permission/i.test(message)) {
      return new GeolocationError('permission-denied', message);
    }
    if (code === 3 || /timeout/i.test(message)) {
      return new GeolocationError('timeout', message);
    }
    if (code === 2 || /position|location/i.test(message)) {
      return new GeolocationError('position-unavailable', message);
    }

    return new GeolocationError('unknown', message);
  }
}

export const geolocationService = new GeolocationServiceImpl();
