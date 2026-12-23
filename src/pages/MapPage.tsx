import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowLeftRight,
  Loader2,
  LocateFixed,
  Search,
  X,
} from 'lucide-react';
import {
  BISHKEK_CENTER,
  BISHKEK_ZOOM,
  MapSearchOverlay,
  MapView,
} from '@/components';
import { PlaceBottomPanel } from '@/components/PlaceBottomPanel';
import { useApp } from '@/context/AppContext';
import { useLivePositions, useOnlineStatus, useRoutePlanner, useTheme } from '@/hooks';
import { useTranslation } from '@/locales';
import { geocodingService, geolocationService, GeolocationError } from '@/services';
import { formatDistance, formatDuration, calculateDistanceMeters } from '@/utils/format';
import type { Coordinates, Place } from '@/types';

export function MapPage() {
  const { t, locale } = useTranslation();
  const { theme } = useTheme();
  const {
    pendingRoute,
    setPendingRoute,
    pendingFocusPlace,
    setPendingFocusPlace,
    addRecentRoute,
    mapRoute,
    setMapRoute,
    mapRouteOrigin,
    setMapRouteOrigin,
    mapRouteDestination,
    setMapRouteDestination,
    mapRouteMode,
    setMapRouteMode,
    clearMapRoute,
    navIsNavigating,
    navPosition,
    navHeading,
    navAccuracy,
    navError,
    navOffRoute,
    navProgressIndex,
    navRemainingMeters,
    navFollowCamera,
    setNavFollowCamera,
    startNavigation,
    stopNavigation,
  } = useApp();
  const online = useOnlineStatus();
  const [userLocation, setUserLocation] = useState<Coordinates | null>(null);
  const [locating, setLocating] = useState(false);
  const [geoError, setGeoError] = useState<string | null>(null);
  const [focusPlace, setFocusPlace] = useState<Place | null>(pendingFocusPlace);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchSide, setSearchSide] = useState<'origin' | 'destination' | null>(null);
  const [showStartPrompt, setShowStartPrompt] = useState(false);
  const [mapError, setMapError] = useState<string | null>(null);
  const [mapRetry, setMapRetry] = useState(0);
  const zoomApiRef = useRef<{ zoomIn: () => void; zoomOut: () => void; centerOn: (lat: number, lng: number) => void } | null>(null);

  const { vehicles, routeShapes, loading, error: supabaseError, configured, reload } =
    useLivePositions();

  const planner = useRoutePlanner({
    initialRoute: pendingRoute ?? mapRoute,
    onRouteBuilt: (route) => {
      addRecentRoute(route);
    },
  });

  // Restore persisted route state on mount
  useEffect(() => {
    if (pendingRoute) {
      // coming from RoutesPage
      if (pendingRoute.origin) {
        const o: Place = {
          id: pendingRoute.origin.id,
          name: pendingRoute.origin.name,
          coordinates: pendingRoute.origin.coordinates,
          type: 'poi',
          createdAt: Date.now(),
        };
        planner.setOriginPlace(o);
      }
      if (pendingRoute.destination) {
        const d: Place = {
          id: pendingRoute.destination.id,
          name: pendingRoute.destination.name,
          coordinates: pendingRoute.destination.coordinates,
          type: 'poi',
          createdAt: Date.now(),
        };
        planner.setDestinationPlace(d);
      }
      planner.setMode(pendingRoute.mode);
      setPendingRoute(null);
    } else if (mapRouteOrigin) {
      planner.setOriginPlace(mapRouteOrigin);
    }
    if (!pendingRoute && mapRouteDestination) {
      planner.setDestinationPlace(mapRouteDestination);
    }
    if (!pendingRoute && mapRouteMode) {
      planner.setMode(mapRouteMode);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Sync planner state -> AppContext (persistence across tabs)
  useEffect(() => {
    if (planner.origin.place) setMapRouteOrigin(planner.origin.place);
  }, [planner.origin.place, setMapRouteOrigin]);

  useEffect(() => {
    if (planner.destination.place) setMapRouteDestination(planner.destination.place);
  }, [planner.destination.place, setMapRouteDestination]);

  useEffect(() => {
    setMapRouteMode(planner.mode);
  }, [planner.mode, setMapRouteMode]);

  useEffect(() => {
    if (planner.route) setMapRoute(planner.route);
  }, [planner.route, setMapRoute]);

  useEffect(() => {
    if (pendingFocusPlace) setFocusPlace(pendingFocusPlace);
  }, [pendingFocusPlace]);

  const clearFocus = () => {
    setFocusPlace(null);
    setPendingFocusPlace(null);
  };

  const handleMapError = useCallback(() => {
    if (online) setMapError(t('errors.map'));
  }, [online, t]);

  useEffect(() => {
    if (online) setMapError(null);
  }, [online]);

  const retryMap = () => {
    setMapError(null);
    setMapRetry((value) => value + 1);
  };

  const handleLocate = async () => {
    setLocating(true);
    setGeoError(null);

    try {
      const permission = await geolocationService.requestPermission();
      if (!permission.granted) throw new GeolocationError('permission-denied');

      const position = await geolocationService.getCurrentPosition();
      setUserLocation(position);

      let current: Place;
      try {
        const reverse = await geocodingService.reverse(position);
        current =
          reverse ??
          ({
            id: 'current-location',
            name: t('routes.currentLocation'),
            coordinates: position,
            type: 'poi',
            createdAt: Date.now(),
          } satisfies Place);
      } catch {
        current = {
          id: 'current-location',
          name: t('routes.currentLocation'),
          coordinates: position,
          type: 'poi',
          createdAt: Date.now(),
        };
      }

      setFocusPlace(current);
      planner.setOriginPlace(current, true);
    } catch (error) {
      setGeoError(error instanceof GeolocationError ? error.code : 'unknown');
    } finally {
      setLocating(false);
    }
  };

  const handleSearchSelect = (place: Place) => {
    if (searchSide === 'origin') {
      planner.setOriginPlace(place, true);
      setSearchSide(null);
    } else if (searchSide === 'destination') {
      planner.setDestinationPlace(place, true);
      setSearchSide(null);
    } else {
      setFocusPlace(place);
      setPendingFocusPlace(place);
    }
    setSearchOpen(false);
  };

  const handleSwap = () => {
    planner.swap();
  };

  const resetRoute = useCallback(() => {
    planner.reset();
    clearMapRoute();
    setFocusPlace(null);
    setPendingFocusPlace(null);
    setSearchSide(null);
  }, [planner, clearMapRoute, setPendingFocusPlace]);

  // Android Back + Escape handling
  useEffect(() => {
    if (searchOpen) return;

    const handler = (e: Event) => {
      e.preventDefault?.();
      if (navIsNavigating) {
        stopNavigation();
        return;
      }
      if (planner.route) {
        resetRoute();
      }
    };
    const keyHandler = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        if (navIsNavigating) {
          stopNavigation();
          return;
        }
        if (planner.route) resetRoute();
      }
    };

    document.addEventListener('backbutton', handler);
    window.addEventListener('keydown', keyHandler);
    return () => {
      document.removeEventListener('backbutton', handler);
      window.removeEventListener('keydown', keyHandler);
    };
  }, [planner.route, searchOpen, navIsNavigating, resetRoute, stopNavigation]);

  const handleStartNavigation = async () => {
    if (!route || !route.coordinates || route.coordinates.length < 2) return;
    const loc = navPosition ?? userLocation;
    if (loc) {
      const d = calculateDistanceMeters(
        loc.latitude,
        loc.longitude,
        route.origin.coordinates.latitude,
        route.origin.coordinates.longitude
      );
      if (d > 200) {
        setShowStartPrompt(true);
        return;
      }
    }
    await startNavigation();
  };

  const startFromMyLocation = async () => {
    setShowStartPrompt(false);
    let loc = navPosition ?? userLocation;
    if (!loc) {
      try {
        const permission = await geolocationService.requestPermission();
        if (!permission.granted) throw new GeolocationError('permission-denied');
        const position = await geolocationService.getCurrentPosition();
        setUserLocation(position);
        loc = position;
      } catch (e) {
        setGeoError(e instanceof GeolocationError ? e.code : 'unknown');
        return;
      }
    }
    const current: Place = {
      id: 'current-location',
      name: t('routes.currentLocation'),
      coordinates: loc,
      type: 'poi',
      createdAt: Date.now(),
    };
    planner.setOriginPlace(current, true);
    setTimeout(() => {
      void startNavigation();
    }, 1500);
  };

  useEffect(() => {
    if (!navIsNavigating || !navFollowCamera || !navPosition || !zoomApiRef.current) return;
    zoomApiRef.current.centerOn(navPosition.latitude, navPosition.longitude);
  }, [navIsNavigating, navFollowCamera, navPosition]);

  const handleUserPan = useCallback(() => {
    if (navIsNavigating) setNavFollowCamera(false);
  }, [navIsNavigating, setNavFollowCamera]);

  const handleFinishNavigation = () => {
    stopNavigation();
  };

  const handleCenterOnCar = () => {
    setNavFollowCamera(true);
    if (navPosition && zoomApiRef.current) {
      zoomApiRef.current.centerOn(navPosition.latitude, navPosition.longitude);
    }
  };

  const openSearchFor = (side: 'origin' | 'destination') => {
    setSearchSide(side);
    setSearchOpen(true);
  };

  const route = planner.route;
  const originName = planner.origin.place?.name || t('map.pointOnMap');
  const destinationName = planner.destination.place?.name || t('map.pointOnMap');

  return (
    <div className="map-page">
      {route ? (
        <div className="map-route-card">
          <div className="map-route-card-row" onClick={() => openSearchFor('origin')}>
            <span className="map-route-card-label">{t('routes.origin')}</span>
            <span className="map-route-card-value">{originName}</span>
          </div>
          <div className="map-route-card-row" onClick={() => openSearchFor('destination')}>
            <span className="map-route-card-label">{t('routes.destination')}</span>
            <span className="map-route-card-value">{destinationName}</span>
          </div>
          <div className="map-route-card-actions">
            <button
              type="button"
              className="map-route-card-start"
              onClick={handleStartNavigation}
              disabled={navIsNavigating}
            >
              {navIsNavigating ? <Loader2 className="spin" aria-hidden="true" /> : null}
              {t('navigation.start')}
            </button>
            <button
              type="button"
              className="map-route-card-swap"
              onClick={handleSwap}
              disabled={planner.building || navIsNavigating}
              aria-label={t('routes.swap')}
              title={t('routes.swap')}
            >
              {planner.building ? <Loader2 className="spin" aria-hidden="true" /> : <ArrowLeftRight aria-hidden="true" />}
            </button>
            <button
              type="button"
              className="map-route-card-close"
              onClick={resetRoute}
              disabled={navIsNavigating}
              aria-label={t('routes.clearRoute')}
              title={t('routes.clearRoute')}
            >
              <X aria-hidden="true" />
            </button>
          </div>
        </div>
      ) : (
        <div className="map-topbar">
          <button
            type="button"
            className="map-search-field"
            onClick={() => {
              setSearchSide(null);
              setSearchOpen(true);
            }}
          >
            <Search aria-hidden="true" />
            <span>{t('map.searchPlaceholder')}</span>
          </button>
        </div>
      )}

      <div className="map-notices">
        {!online && <div className="map-online-banner">{t('errors.offline')}</div>}

        {!configured && (
          <div className="map-error-banner" role="alert">
            <span>{t('transit.unconfigured')}</span>
          </div>
        )}

        {configured && supabaseError && !loading && (
          <div className="map-error-banner" role="alert">
            <span>{t('transit.loadError')}</span>
            <button type="button" onClick={reload}>
              {t('common.retry')}
            </button>
          </div>
        )}

        {mapError && (
          <div className="map-error-banner" role="alert">
            <span>{mapError}</span>
            <button type="button" onClick={retryMap}>
              {t('common.retry')}
            </button>
          </div>
        )}

        {geoError && (
          <div className="map-error-banner" role="alert">
            <span>{t(`errors.${geoError}`)}</span>
            <button
              type="button"
              onClick={() => setGeoError(null)}
              aria-label={t('common.close')}
            >
              <X aria-hidden="true" />
            </button>
          </div>
        )}

        {planner.error && (
          <div className="map-error-banner" role="alert">
            <span>{t(`errors.${planner.error.code === 'same-point' ? 'samePoint' : planner.error.code === 'no-route' ? 'noRoute' : 'routing'}`)}</span>
            <button
              type="button"
              onClick={() => planner.clearRoute()}
              aria-label={t('common.close')}
            >
              <X aria-hidden="true" />
            </button>
          </div>
        )}
      </div>

      <div className="map-container">
        <MapView
          key={mapRetry}
          initialCenter={BISHKEK_CENTER}
          initialZoom={BISHKEK_ZOOM}
          route={planner.route}
          userLocation={userLocation}
          focusPlace={focusPlace}
          vehicles={vehicles}
          routeShapes={routeShapes}
          dark={theme === 'dark'}
          onError={handleMapError}
          zoomApiRef={zoomApiRef}
          onUserPan={handleUserPan}
          navigationMode={navIsNavigating}
          carPosition={navPosition}
          carHeading={navHeading}
          traveledIndex={navProgressIndex}
        />

        <div className="map-controls">
          <button
            type="button"
            className="map-zoom-button"
            onClick={() => zoomApiRef.current?.zoomIn()}
            aria-label={t('map.zoomIn')}
            title={t('map.zoomIn')}
          >
            <span aria-hidden="true">+</span>
          </button>
          <button
            type="button"
            className="map-zoom-button"
            onClick={() => zoomApiRef.current?.zoomOut()}
            aria-label={t('map.zoomOut')}
            title={t('map.zoomOut')}
          >
            <span aria-hidden="true">−</span>
          </button>
          <button
            type="button"
            className="map-control-button"
            onClick={handleLocate}
            disabled={locating}
            aria-label={t('map.locate')}
            title={t('map.locate')}
          >
            {locating ? <Loader2 className="spin" aria-hidden="true" /> : <LocateFixed aria-hidden="true" />}
          </button>
        </div>

        {route && (route.distanceMeters > 0 || route.durationSeconds > 0) && (
          <div className="map-route-info">
            {route.distanceMeters > 0 && (
              <span className="map-route-info-item">
                {t('routes.distance')}: {formatDistance(route.distanceMeters, locale)}
              </span>
            )}
            {route.durationSeconds > 0 && (
              <span className="map-route-info-item">
                {t('routes.travelTime')}: {formatDuration(route.durationSeconds, locale)}
              </span>
            )}
            {planner.building && <Loader2 className="spin" aria-hidden="true" />}
          </div>
        )}

        {navIsNavigating && (
          <div className="map-nav-panel">
            <div className="map-nav-panel-top">
              <span className="map-nav-panel-dest">{route?.destination.name ?? t('routes.destination')}</span>
              <button type="button" className="map-nav-panel-finish" onClick={handleFinishNavigation}>
                {t('navigation.finish')}
              </button>
            </div>
            <div className="map-nav-panel-info">
              {navRemainingMeters > 0 && (
                <span>{t('routes.distance')}: {formatDistance(navRemainingMeters, locale)}</span>
              )}
              {route && route.durationSeconds > 0 && (
                <span>{t('routes.travelTime')}: {formatDuration(route.durationSeconds, locale)}</span>
              )}
              {navAccuracy != null && (
                <span>±{Math.round(navAccuracy)} м</span>
              )}
            </div>
            {navError && (
              <div className="map-nav-panel-msg">{t(`errors.${navError}`)}</div>
            )}
            {navOffRoute && (
              <div className="map-nav-panel-msg map-nav-panel-warn">{t('navigation.offRoute')}</div>
            )}
            <div className="map-nav-panel-actions">
              {!navFollowCamera && (
                <button type="button" className="map-nav-panel-center" onClick={handleCenterOnCar}>
                  {t('navigation.center')}
                </button>
              )}
            </div>
          </div>
        )}

        {showStartPrompt && (
          <div className="map-start-prompt">
            <span>{t('navigation.startNotFromLocation')}</span>
            <button type="button" onClick={startFromMyLocation}>
              {t('navigation.startFromMyLocation')}
            </button>
            <button type="button" onClick={() => setShowStartPrompt(false)}>
              {t('common.cancel')}
            </button>
          </div>
        )}

        {focusPlace && (
          <PlaceBottomPanel
            place={focusPlace}
            userLocation={userLocation}
            onClose={clearFocus}
            onRouteHere={(p) => {
              planner.setDestinationPlace(p, true);
            }}
          />
        )}
      </div>

      <MapSearchOverlay
        open={searchOpen}
        online={online}
        onClose={() => {
          setSearchOpen(false);
          setSearchSide(null);
        }}
        onSelect={handleSearchSelect}
      />
    </div>
  );
}
