export type TransitMode = 'bus' | 'minibus' | 'trolleybus' | 'tram' | 'rail';

export interface TransitStop {
  id: string;
  name: string;
  coordinates: [number, number];
  routes?: string[];
}

export interface TransitRouteStop {
  stopId: string;
  stopName?: string;
  sequence: number;
}

export interface TransitRoute {
  id: string;
  number: string;
  name?: string;
  mode: TransitMode;
  operator?: string;
  color?: string;
  stops: TransitRouteStop[];
}

export interface TransitTrip {
  id: string;
  routeId: string;
  stopId: string;
  departure: string;
  arrival?: string;
  durationMinutes?: number;
}

export interface TransitDataset {
  schemaVersion: 1;
  country: string;
  updatedAt: string | null;
  source: string;
  stops: TransitStop[];
  routes: TransitRoute[];
  trips: TransitTrip[];
}

export type TransitLoadStatus = 'loading' | 'available' | 'empty' | 'error';

export interface TransitLoadState {
  status: TransitLoadStatus;
  dataset: TransitDataset | null;
  error: string | null;
}