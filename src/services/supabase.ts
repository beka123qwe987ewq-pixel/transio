import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import type {
  LivePosition,
  Vehicle,
  DriverAssignment,
  RouteRow,
  RouteStop,
  RouteShape,
  LiveVehicle,
} from '@/types/supabase';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;

let client: SupabaseClient | null = null;

export function getSupabaseClient(): SupabaseClient | null {
  if (!supabaseUrl || !supabaseKey) return null;
  if (!client) {
    client = createClient(supabaseUrl, supabaseKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
  }
  return client;
}

export function isSupabaseConfigured(): boolean {
  return Boolean(supabaseUrl && supabaseKey);
}

export type {
  LivePosition,
  Vehicle,
  DriverAssignment,
  RouteRow,
  RouteStop,
  RouteShape,
  LiveVehicle,
};

export interface LivePositionsOptions {
  routeId?: string;
}

export async function fetchLivePositions(): Promise<LiveVehicle[]> {
  const sb = getSupabaseClient();
  if (!sb) return [];

  const { data: positions, error: positionsError } = await sb
    .from('live_positions')
    .select('*, vehicles(*)');

  if (positionsError) return [];

  const rows = (positions ?? []) as Array<
    LivePosition & { vehicles: Vehicle | null }
  >;

  if (rows.length === 0) return [];

  const vehicleIds = rows
    .map((r) => r.vehicles?.id)
    .filter((id): id is string => Boolean(id));

  const { data: assignments } = await sb
    .from('driver_assignments')
    .select('*')
    .in('vehicle_id', vehicleIds);

  const { data: routes } = await sb.from('routes').select('*');

  const routeById = new Map<string, RouteRow | null>();
  for (const r of (routes ?? []) as RouteRow[]) {
    routeById.set(r.id, r);
  }

  const routeIdByVehicle = new Map<string, string | null>();
  for (const a of (assignments ?? []) as DriverAssignment[]) {
    if (a.vehicle_id) {
      routeIdByVehicle.set(a.vehicle_id, a.route_id ?? null);
    }
  }

  return rows.map((item) => {
    const vehicle = item.vehicles ?? ({} as Vehicle);
    const routeId = routeIdByVehicle.get(vehicle.id) ?? null;
    const route = routeId ? routeById.get(routeId) ?? null : null;

    return {
      id: item.vehicle_id,
      vehicle_id: item.vehicle_id,
      vehicle_number: vehicle.vehicle_number ?? null,
      route_id: routeId,
      route_number: null,
      route_name: route?.name ?? null,
      mode: null,
      operator: null,
      latitude: item.latitude,
      longitude: item.longitude,
      heading: item.heading ?? null,
      speed: item.speed ?? null,
      updated_at: item.updated_at,
    };
  });
}

export async function fetchRoutes(): Promise<RouteRow[]> {
  const sb = getSupabaseClient();
  if (!sb) return [];

  const { data, error } = await sb.from('routes').select('*');

  if (error) return [];
  return (data ?? []) as RouteRow[];
}

export async function fetchRouteStops(routeId?: string): Promise<RouteStop[]> {
  const sb = getSupabaseClient();
  if (!sb) return [];

  let query = sb.from('route_stops').select('*');

  if (routeId) {
    query = query.eq('route_id', routeId);
  }

  const { data, error } = await query;
  if (error) return [];
  return (data ?? []) as RouteStop[];
}

export async function fetchRouteShapes(): Promise<RouteShape[]> {
  return [];
}
