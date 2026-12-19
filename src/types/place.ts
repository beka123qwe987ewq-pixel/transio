import type { Coordinates } from './location';

export interface Place {
  id: string;
  name: string;
  address?: string;
  coordinates: Coordinates;
  type: 'stop' | 'poi' | 'favorite';
  createdAt: number;
}

export interface RoutePoint {
  id: string;
  name: string;
  coordinates: Coordinates;
}

export interface Route {
  id: string;
  origin: RoutePoint;
  destination: RoutePoint;
  waypoints?: RoutePoint[];
  createdAt: number;
}

export type Favorite = Place;
