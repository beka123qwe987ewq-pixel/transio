import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { storageService } from '@/services';
import type { Place, Route, RouteMode, Screen } from '@/types';

interface AppContextValue {
  screen: Screen;
  setScreen: (screen: Screen) => void;
  pendingRoute: Route | null;
  setPendingRoute: (route: Route | null) => void;
  pendingFocusPlace: Place | null;
  setPendingFocusPlace: (place: Place | null) => void;
  recentRoutes: Route[];
  addRecentRoute: (route: Route) => void;
  removeRecentRoute: (id: string) => void;
  clearRecentRoutes: () => void;
  // Persistent map route state (survives tab switches)
  mapRoute: Route | null;
  setMapRoute: (route: Route | null) => void;
  mapRouteOrigin: Place | null;
  setMapRouteOrigin: (place: Place | null) => void;
  mapRouteDestination: Place | null;
  setMapRouteDestination: (place: Place | null) => void;
  mapRouteMode: RouteMode;
  setMapRouteMode: (mode: RouteMode) => void;
  clearMapRoute: () => void;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: ReactNode }) {
  const [screen, setScreen] = useState<Screen>('map');
  const [pendingRoute, setPendingRoute] = useState<Route | null>(null);
  const [pendingFocusPlace, setPendingFocusPlace] = useState<Place | null>(null);
  const [recentRoutes, setRecentRoutes] = useState<Route[]>(() =>
    storageService.getRecentRoutes()
  );
  const [mapRoute, setMapRoute] = useState<Route | null>(null);
  const [mapRouteOrigin, setMapRouteOrigin] = useState<Place | null>(null);
  const [mapRouteDestination, setMapRouteDestination] = useState<Place | null>(null);
  const [mapRouteMode, setMapRouteMode] = useState<RouteMode>('car');

  const addRecentRoute = useCallback((route: Route) => {
    storageService.saveRecentRoute(route);
    setRecentRoutes(storageService.getRecentRoutes());
  }, []);

  const removeRecentRoute = useCallback((id: string) => {
    storageService.removeRecentRoute(id);
    setRecentRoutes(storageService.getRecentRoutes());
  }, []);

  const clearRecentRoutes = useCallback(() => {
    storageService.clearRecentRoutes();
    setRecentRoutes([]);
  }, []);

  const clearMapRoute = useCallback(() => {
    setMapRoute(null);
    setMapRouteOrigin(null);
    setMapRouteDestination(null);
    setMapRouteMode('car');
  }, []);

  const value = useMemo<AppContextValue>(
    () => ({
      screen,
      setScreen,
      pendingRoute,
      setPendingRoute,
      pendingFocusPlace,
      setPendingFocusPlace,
      recentRoutes,
      addRecentRoute,
      removeRecentRoute,
      clearRecentRoutes,
      mapRoute,
      setMapRoute,
      mapRouteOrigin,
      setMapRouteOrigin,
      mapRouteDestination,
      setMapRouteDestination,
      mapRouteMode,
      setMapRouteMode,
      clearMapRoute,
    }),
    [
      screen,
      pendingRoute,
      pendingFocusPlace,
      recentRoutes,
      addRecentRoute,
      removeRecentRoute,
      clearRecentRoutes,
      mapRoute,
      mapRouteOrigin,
      mapRouteDestination,
      mapRouteMode,
      clearMapRoute,
    ]
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp(): AppContextValue {
  const context = useContext(AppContext);
  if (!context) throw new Error('useApp must be used within AppProvider');
  return context;
}