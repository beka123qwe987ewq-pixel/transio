import { useCallback, useState } from 'react';
import type { Coordinates, LocationPermission } from '@/types';
import { geolocationService } from '@/services';

export function useGeolocation() {
  const [coords, setCoords] = useState<Coordinates | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [permission, setPermission] = useState<LocationPermission | null>(null);

  const requestPermission = useCallback(async (): Promise<LocationPermission> => {
    setLoading(true);
    setError(null);
    try {
      const perm = await geolocationService.requestPermission();
      setPermission(perm);
      return perm;
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Unknown error';
      setError(message);
      return { granted: false, status: 'denied' };
    } finally {
      setLoading(false);
    }
  }, []);

  const getCurrentPosition = useCallback(async (): Promise<Coordinates | null> => {
    setLoading(true);
    setError(null);
    try {
      const position = await geolocationService.getCurrentPosition();
      setCoords(position);
      return position;
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Unknown error';
      setError(message);
      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  const clearError = useCallback(() => {
    setError(null);
  }, []);

  return {
    coords,
    loading,
    error,
    permission,
    requestPermission,
    getCurrentPosition,
    clearError,
  };
}
