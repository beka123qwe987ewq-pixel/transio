import type { Coordinates } from './location';

export type PlaceType = 'stop' | 'poi' | 'favorite';

export interface Place {
  id: string;
  name: string;
  address?: string;
  coordinates: Coordinates;
  type: PlaceType;
  createdAt: number;
  category?: string;
  countryCode?: string;
}

export interface RoutePoint {
  id: string;
  name: string;
  coordinates: Coordinates;
}

export type RouteMode = 'car' | 'walk';

export interface Route {
  id: string;
  origin: RoutePoint;
  destination: RoutePoint;
  mode: RouteMode;
  coordinates: [number, number][];
  distanceMeters: number;
  durationSeconds: number;
  provider: string;
  createdAt: number;
}

export type Favorite = Place;