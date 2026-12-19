import type { Route, RoutePoint } from '@/types';

export interface RoutingService {
  buildRoute(origin: RoutePoint, destination: RoutePoint): Promise<Route | null>;
  calculateETA(distanceMeters: number): Promise<number>;
}

class RoutingServiceImpl implements RoutingService {
  async buildRoute(_origin: RoutePoint, _destination: RoutePoint): Promise<Route | null> {
    // Stub: ready for real routing integration
    return null;
  }

  async calculateETA(_distanceMeters: number): Promise<number> {
    // Stub
    return 0;
  }
}

export const routingService = new RoutingServiceImpl();
