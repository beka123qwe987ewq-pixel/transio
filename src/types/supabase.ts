export interface LivePosition {
  id: string;
  vehicle_id: string;
  latitude: number;
  longitude: number;
  heading?: number | null;
  speed?: number | null;
  updated_at: string;
}

export interface Vehicle {
  id: string;
  vehicle_number?: string | null;
  mode?: string | null;
  operator?: string | null;
  is_active?: boolean | null;
  created_at?: string | null;
  updated_at?: string | null;
}

export interface DriverAssignment {
  id: string;
  vehicle_id: string;
  route_id: string;
  is_active?: boolean | null;
  started_at?: string | null;
  ended_at?: string | null;
  created_at?: string | null;
  updated_at?: string | null;
}

export interface RouteRow {
  id: string;
  number?: string | null;
  name?: string | null;
  mode?: string | null;
  color?: string | null;
  operator?: string | null;
  is_active?: boolean | null;
}

export interface RouteStop {
  id: string;
  route_id: string;
  stop_id: string;
  stop_name?: string | null;
  latitude?: number | null;
  longitude?: number | null;
  sequence: number;
}

export interface RouteShape {
  id: string;
  route_id: string;
  latitude: number;
  longitude: number;
  sequence: number;
}

export interface LiveVehicle {
  id: string;
  vehicle_id: string;
  vehicle_number?: string | null;
  route_id?: string | null;
  route_number?: string | null;
  route_name?: string | null;
  mode?: string | null;
  operator?: string | null;
  latitude: number;
  longitude: number;
  heading?: number | null;
  speed?: number | null;
  updated_at: string;
}
