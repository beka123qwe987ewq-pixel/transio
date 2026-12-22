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

export async function fetchLivePositions(
  _options: LivePositionsOptions = {}
): Promise<LiveVehicle[]> {
  const sb = getSupabaseClient();
  if (!sb) return [];

  // 1. Получаем текущие позиции с привязкой к транспортным средствам
  const { data: positions, error: positionsError } = await sb
    .from('live_positions')
    .select('*, vehicles(*)');

  if (positionsError) return [];

  const rows = (positions ?? []) as Array<
    LivePosition & { vehicles: Vehicle | null }
  >;

  if (rows.length === 0) return [];

  // 2. Получаем активные назначения водителей с маршрутами
  const vehicleIds = rows
    .map((r) => r.vehicles?.id)
    .filter((id): id is string => Boolean(id));

  const { data: assignments, error: assignmentsError } = await sb
    .from('driver_assignments')
    .select('*, routes(*)')
    .in('vehicle_id', vehicleIds)
    .eq('is_active', true);

  if (assignmentsError) return [];

  // 3. Строим карту vehicle_id → маршрут через активное назначение
  const assignmentByVehicle = new Map<string, RouteRow | null>();
  for (const a of (assignments ?? []) as Array<
    DriverAssignment & { routes: RouteRow | null }
  >) {
    if (a.vehicle_id) {
      assignmentByVehicle.set(a.vehicle_id, a.routes ?? null);
    }
  }

  // 4. Собираем результат
  return rows.map((item) => {
    const vehicle = item.vehicles ?? ({} as Vehicle);
    const v = vehicle as unknown as Record<string, unknown>;
    const route = assignmentByVehicle.get(vehicle.id) ?? null;

    return {
      id: item.id,
      vehicle_id: item.vehicle_id,
      vehicle_number: (v.vehicle_number as string | null) ?? null,
      route_id: (route as RouteRow | null)?.id ?? null,
      route_number: ((route as Record<string, unknown> | null)?.['number'] as
        | string
        | null) ?? null,
      route_name: ((route as Record<string, unknown> | null)?.['name'] as
        | string
        | null) ?? null,
      mode: (((
        route as Record<string, unknown> | null
      )?.['mode'] as string | null) ??
        (v.mode as string | null)) ?? null,
      operator: (((
        route as Record<string, unknown> | null
      )?.['operator'] as string | null) ??
        (v.operator as string | null)) ?? null,
      latitude: item.latitude,
      longitude: item.longitude,
      heading: (item as unknown as Record<string, unknown>).heading as
        | number
        | null,
      speed: (item as unknown as Record<string, unknown>).speed as
        | number
        | null,
      updated_at: item.updated_at,
    };
  });
}

export async function fetchRoutes(): Promise<RouteRow[]> {
  const sb = getSupabaseClient();
  if (!sb) return [];

  const { data, error } = await sb
    .from('routes')
    .select('*')
    .eq('is_active', true);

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

export async function fetchRouteShapes(routeId?: string): Promise<RouteShape[]> {
  const sb = getSupabaseClient();
  if (!sb) return [];

  let query = sb.from('route_shapes').select('*');

  if (routeId) {
    query = query.eq('route_id', routeId);
  }

  const { data, error } = await query;
  if (error) return [];
  return (data ?? []) as RouteShape[];
}
