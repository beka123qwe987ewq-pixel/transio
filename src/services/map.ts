import type { Coordinates } from '@/types';

export interface MapService {
  initialize(containerId: string): Promise<void>;
  setCenter(coords: Coordinates): Promise<void>;
  setZoom(zoom: number): Promise<void>;
  addMarker(id: string, coords: Coordinates, title?: string): Promise<void>;
  removeMarker(id: string): Promise<void>;
  addRoute(path: Coordinates[]): Promise<void>;
  clearRoute(): Promise<void>;
}

class MapServiceImpl implements MapService {
  async initialize(_containerId: string): Promise<void> {
    // Stub: ready for OpenStreetMap / Leaflet integration
  }

  async setCenter(_coords: Coordinates): Promise<void> {
    // Stub
  }

  async setZoom(_zoom: number): Promise<void> {
    // Stub
  }

  async addMarker(_id: string, _coords: Coordinates, _title?: string): Promise<void> {
    // Stub
  }

  async removeMarker(_id: string): Promise<void> {
    // Stub
  }

  async addRoute(_path: Coordinates[]): Promise<void> {
    // Stub
  }

  async clearRoute(): Promise<void> {
    // Stub
  }
}

export const mapService = new MapServiceImpl();
