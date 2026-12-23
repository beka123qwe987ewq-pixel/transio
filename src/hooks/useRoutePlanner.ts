import { useCallback, useEffect, useRef, useState } from 'react';
import { routingService, RoutingError } from '@/services';
import type { Place, Route, RouteMode, RoutePoint } from '@/types';

export interface RoutePointDraft {
  text: string;
  place: Place | null;
}

export interface RoutePlannerController {
  origin: RoutePointDraft;
  destination: RoutePointDraft;
  mode: RouteMode;
  route: Route | null;
  building: boolean;
  error: RoutingError | null;
  canBuild: boolean;
  updateOriginText: (text: string) => void;
  updateDestinationText: (text: string) => void;
  selectOrigin: (place: Place) => void;
  selectDestination: (place: Place) => void;
  setOriginPlace: (place: Place, rebuild?: boolean) => void;
  setDestinationPlace: (place: Place, rebuild?: boolean) => void;
  setMode: (mode: RouteMode) => void;
  swap: () => void;
  build: () => void;
  clearRoute: () => void;
  reset: () => void;
}

interface UseRoutePlannerOptions {
  initialRoute?: Route | null;
  onRouteBuilt?: (route: Route) => void;
}

function routePointToPlace(point: RoutePoint, createdAt: number): Place {
  return {
    id: point.id,
    name: point.name,
    coordinates: point.coordinates,
    type: 'poi',
    createdAt,
    category: 'route',
  };
}

function draftFromRoute(
  route: Route,
  side: 'origin' | 'destination'
): RoutePointDraft {
  const point = side === 'origin' ? route.origin : route.destination;
  return {
    text: point.name,
    place: routePointToPlace(point, route.createdAt),
  };
}

export function useRoutePlanner({
  initialRoute = null,
  onRouteBuilt,
}: UseRoutePlannerOptions = {}): RoutePlannerController {
  const [origin, setOriginState] = useState<RoutePointDraft>(() =>
    initialRoute ? draftFromRoute(initialRoute, 'origin') : { text: '', place: null }
  );
  const [destination, setDestinationState] = useState<RoutePointDraft>(() =>
    initialRoute ? draftFromRoute(initialRoute, 'destination') : { text: '', place: null }
  );
  const [mode, setModeState] = useState<RouteMode>(initialRoute?.mode ?? 'car');
  const [route, setRoute] = useState<Route | null>(initialRoute);
  const [building, setBuilding] = useState(false);
  const [error, setError] = useState<RoutingError | null>(null);
  const appliedInitialRouteId = useRef<string | null>(initialRoute?.id ?? null);
  const onRouteBuiltRef = useRef(onRouteBuilt);

  onRouteBuiltRef.current = onRouteBuilt;

  useEffect(() => {
    if (!initialRoute) return;
    if (appliedInitialRouteId.current === initialRoute.id) return;

    appliedInitialRouteId.current = initialRoute.id;
    setOriginState(draftFromRoute(initialRoute, 'origin'));
    setDestinationState(draftFromRoute(initialRoute, 'destination'));
    setModeState(initialRoute.mode);
    setRoute(initialRoute);
    setError(null);
  }, [initialRoute]);

  const buildFor = useCallback(
    async (
      nextOrigin: RoutePointDraft,
      nextDestination: RoutePointDraft,
      nextMode: RouteMode
    ) => {
      if (!nextOrigin.place || !nextDestination.place) {
        setError(new RoutingError('invalid-route'));
        return;
      }
      if (nextOrigin.place.id === nextDestination.place.id) {
        setError(new RoutingError('same-point'));
        return;
      }

      setBuilding(true);
      setError(null);

      try {
        const built = await routingService.buildRoute(
          nextOrigin.place,
          nextDestination.place,
          nextMode
        );
        setRoute(built);
        onRouteBuiltRef.current?.(built);
      } catch (error) {
        setError(
          error instanceof RoutingError ? error : new RoutingError('unknown')
        );
      } finally {
        setBuilding(false);
      }
    },
    []
  );

  const build = useCallback(() => {
    void buildFor(origin, destination, mode);
  }, [buildFor, destination, mode, origin]);

  const updateOriginText = useCallback((text: string) => {
    setOriginState({ text, place: null });
    setRoute(null);
    setError(null);
  }, []);

  const updateDestinationText = useCallback((text: string) => {
    setDestinationState({ text, place: null });
    setRoute(null);
    setError(null);
  }, []);

  const selectOrigin = useCallback((place: Place) => {
    setOriginState({ text: place.name, place });
    setError(null);
    setRoute((current) =>
      current && current.origin.id === place.id ? current : null
    );
  }, []);

  const selectDestination = useCallback((place: Place) => {
    setDestinationState({ text: place.name, place });
    setError(null);
    setRoute((current) =>
      current && current.destination.id === place.id ? current : null
    );
  }, []);

  const setOriginPlace = useCallback(
    (place: Place, rebuild = false) => {
      setOriginState({ text: place.name, place });
      setError(null);

      if (!rebuild) {
        setRoute((current) =>
          current && current.origin.id === place.id ? current : null
        );
        return;
      }

      setRoute(null);
      if (destination.place) {
        void buildFor({ text: place.name, place }, destination, mode);
      }
    },
    [buildFor, destination, mode]
  );

  const setDestinationPlace = useCallback(
    (place: Place, rebuild = false) => {
      setDestinationState({ text: place.name, place });
      setError(null);

      if (!rebuild) {
        setRoute((current) =>
          current && current.destination.id === place.id ? current : null
        );
        return;
      }

      setRoute(null);
      if (origin.place) {
        void buildFor(origin, { text: place.name, place }, mode);
      }
    },
    [buildFor, mode, origin]
  );

  const setMode = useCallback((nextMode: RouteMode) => {
    setModeState(nextMode);
    setRoute(null);
    setError(null);
  }, []);

  const swap = useCallback(() => {
    const nextOrigin = destination;
    const nextDestination = origin;
    setOriginState(nextOrigin);
    setDestinationState(nextDestination);
    setRoute(null);
    setError(null);
    if (
      nextOrigin.place &&
      nextDestination.place &&
      nextOrigin.place.id !== nextDestination.place.id
    ) {
      void buildFor(nextOrigin, nextDestination, mode);
    }
  }, [buildFor, destination, mode, origin]);

  const clearRoute = useCallback(() => {
    setRoute(null);
    setError(null);
  }, []);

  const reset = useCallback(() => {
    setOriginState({ text: '', place: null });
    setDestinationState({ text: '', place: null });
    setRoute(null);
    setError(null);
  }, []);

  return {
    origin,
    destination,
    mode,
    route,
    building,
    error,
    canBuild:
      Boolean(origin.place && destination.place) &&
      origin.place?.id !== destination.place?.id &&
      !building,
    updateOriginText,
    updateDestinationText,
    selectOrigin,
    selectDestination,
    setOriginPlace,
    setDestinationPlace,
    setMode,
    swap,
    build,
    clearRoute,
    reset,
  };
}