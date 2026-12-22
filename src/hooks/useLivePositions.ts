import { useCallback, useEffect, useState } from 'react';
import {
  fetchLivePositions,
  fetchRoutes,
  fetchRouteShapes,
  fetchRouteStops,
  isSupabaseConfigured,
  type LiveVehicle,
  type RouteRow,
  type RouteShape,
  type RouteStop,
} from '@/services/supabase';

const POLL_INTERVAL_MS = 15000;

export function useLivePositions() {
  const [vehicles, setVehicles] = useState<LiveVehicle[]>([]);
  const [routes, setRoutes] = useState<RouteRow[]>([]);
  const [routeShapes, setRouteShapes] = useState<RouteShape[]>([]);
  const [routeStops, setRouteStops] = useState<RouteStop[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!isSupabaseConfigured()) {
      setError('supabase-not-configured');
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const [positions, routeList, shapes, stops] = await Promise.all([
        fetchLivePositions(),
        fetchRoutes(),
        fetchRouteShapes(),
        fetchRouteStops(),
      ]);

      setVehicles(positions);
      setRoutes(routeList);
      setRouteShapes(shapes);
      setRouteStops(stops);
    } catch {
      setError('load-error');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
    const timer = setInterval(load, POLL_INTERVAL_MS);
    return () => clearInterval(timer);
  }, [load]);

  return {
    vehicles,
    routes,
    routeShapes,
    routeStops,
    loading,
    error,
    reload: load,
    configured: isSupabaseConfigured(),
  };
}
