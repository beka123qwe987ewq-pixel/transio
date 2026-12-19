import { useCallback, useEffect, useRef, useState } from 'react';
import { GeocodingError, geocodingService } from '@/services';
import type { Place } from '@/types';

export function useGeocoding() {
  const [results, setResults] = useState<Place[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<GeocodingError | null>(null);
  const controllerRef = useRef<AbortController | null>(null);
  const requestIdRef = useRef(0);

  const search = useCallback(async (query: string): Promise<Place[]> => {
    const trimmed = query.trim();

    if (trimmed.length < 2) {
      controllerRef.current?.abort();
      controllerRef.current = null;
      requestIdRef.current += 1;
      setResults([]);
      setError(null);
      setLoading(false);
      return [];
    }

    controllerRef.current?.abort();
    const controller = new AbortController();
    controllerRef.current = controller;
    const requestId = requestIdRef.current + 1;
    requestIdRef.current = requestId;

    setLoading(true);
    setError(null);

    try {
      const places = await geocodingService.search(trimmed, controller.signal);
      if (requestId !== requestIdRef.current) return places;
      setResults(places);
      return places;
    } catch (error) {
      if (controller.signal.aborted || requestId !== requestIdRef.current) return [];
      const geocodingError =
        error instanceof GeocodingError ? error : new GeocodingError('unknown');
      setError(geocodingError);
      return [];
    } finally {
      if (requestId === requestIdRef.current) {
        controllerRef.current = null;
        setLoading(false);
      }
    }
  }, []);

  useEffect(
    () => () => {
      controllerRef.current?.abort();
    },
    []
  );

  const clear = useCallback(() => {
    setResults([]);
    setError(null);
  }, []);

  return { results, loading, error, search, clear };
}