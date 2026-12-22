export interface LivePosition {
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
  plate_number?: string | null;
  active?: boolean | null;
}

export interface DriverAssignment {
  id: string;
  driver_id: string;
  vehicle_id: string;
  route_id: string;
  active?: boolean | null;
}

export interface RouteRow {
  id: string;
  name?: string | null;
  active?: boolean | null;
}

export interface RouteStop {
  id: string;
  route_id: string;
  latitude?: number | null;
  longitude?: number | null;
}

export interface RouteShape {
  route_id: string;
  latitude?: number | null;
  longitude?: number | null;
}

export interface LiveVehicle {
  id: string;
  vehicle_id: string;
  vehicle_number?: string | null;
  route_id?: string | null;
  route_number?: string | null;
  route_name?: string | null;
  latitude: number;
  longitude: number;
  heading?: number | null;
  speed?: number | null;
  updated_at: string;
}
