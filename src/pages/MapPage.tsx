import { useCallback, useEffect, useState } from 'react';
import {
  Loader2,
  LocateFixed,
  MapPin,
  Navigation,
  Route,
  Search,
  X,
} from 'lucide-react';
import {
  BISHKEK_CENTER,
  BISHKEK_ZOOM,
  MapSearchOverlay,
  MapView,
  RoutePlanner,
} from '@/components';
import { useApp } from '@/context/AppContext';
import { useOnlineStatus, useRoutePlanner, useTheme } from '@/hooks';
import { useTranslation } from '@/locales';
import { geocodingService, geolocationService, GeolocationError } from '@/services';
import type { Coordinates, Place } from '@/types';
import { formatDistance, formatDuration } from '@/utils/format';

export function MapPage() {
  const { t, locale } = useTranslation();
  const { theme } = useTheme();
  const {
    pendingRoute,
    pendingFocusPlace,
    setPendingRoute,
    setPendingFocusPlace,
    addRecentRoute,
  } = useApp();
  const online = useOnlineStatus();
  const [userLocation, setUserLocation] = useState<Coordinates | null>(null);
  const [locating, setLocating] = useState(false);
  const [geoError, setGeoError] = useState<string | null>(null);
  const [focusPlace, setFocusPlace] = useState<Place | null>(pendingFocusPlace);
  const [searchOpen, setSearchOpen] = useState(false);
  const [plannerOpen, setPlannerOpen] = useState(false);
  const [mapError, setMapError] = useState<string | null>(null);
  const [mapRetry, setMapRetry] = useState(0);

  const planner = useRoutePlanner({
    initialRoute: pendingRoute,
    onRouteBuilt: (route) => {
      addRecentRoute(route);
      setFocusPlace(null);
    },
  });

  useEffect(() => {
    if (!pendingRoute) return;
    setPlannerOpen(true);
    setPendingRoute(null);
  }, [pendingRoute, setPendingRoute]);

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
    setFocusPlace(place);
    setPendingFocusPlace(place);
  };

  const summaryLabel = planner.route
    ? `${formatDistance(planner.route.distanceMeters, locale)} · ${formatDuration(
        planner.route.durationSeconds,
        locale
      )}`
    : focusPlace
      ? focusPlace.name
      : t('routes.selectBothHint');

  const summaryMeta = planner.route
    ? `${planner.origin.place?.name ?? planner.origin.text} → ${planner.destination.place?.name ?? planner.destination.text}`
    : focusPlace
      ? t('routes.routeTitle')
      : t('map.region');

  return (
    <div className="map-page">
      <div className="map-topbar">
        <div className="map-brand-chip">
          <span className="map-brand-mark" aria-hidden="true">
            <svg width="20" height="20" viewBox="0 0 48 48" fill="none">
              <rect width="48" height="48" rx="12" fill="currentColor" />
              <path
                stroke="currentColor"
                strokeWidth="3.5"
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M8 24 L20 12 L36 24"
              />
              <circle cx="20" cy="12" r="3" fill="currentColor" />
              <path fill="currentColor" d="M20 15 L24 19 L28 15 Z" />
              <circle cx="24" cy="19" r="1.5" fill="currentColor" />
            </svg>
          </span>
          <span className="map-brand-text">
            <strong>MoveKG</strong>
            <small>{t('map.region')}</small>
          </span>
        </div>

        <button
          type="button"
          className="map-search-pill"
          onClick={() => setSearchOpen(true)}
        >
          <Search aria-hidden="true" />
          <span>{t('map.searchPlaceholder')}</span>
        </button>

        <button
          type="button"
          className="map-locate-button"
          onClick={handleLocate}
          disabled={locating}
          aria-label={t('map.locate')}
          title={t('map.locate')}
        >
          {locating ? <Loader2 className="spin" aria-hidden="true" /> : <LocateFixed aria-hidden="true" />}
        </button>
      </div>

      <div className="map-notices">
        {!online && <div className="map-online-banner">{t('errors.offline')}</div>}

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

        {focusPlace && !searchOpen && (
          <div className="map-focus-pill">
            <MapPin aria-hidden="true" />
            <span>{focusPlace.name}</span>
            <button type="button" onClick={clearFocus} aria-label={t('common.close')}>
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
          dark={theme === 'dark'}
          onError={handleMapError}
        />
      </div>

      <div className="map-panel">
        {plannerOpen ? (
          <div className="map-sheet">
            <RoutePlanner controller={planner} online={online} />
          </div>
        ) : (
          <div className="map-summary-card">
            <div className="map-summary-icon">
              {planner.route ? <Route aria-hidden="true" /> : <Navigation aria-hidden="true" />}
            </div>
            <div className="map-summary-copy">
              <span className="map-summary-kicker">
                {planner.route ? t('routes.routeTitle') : t('routes.buildTitle')}
              </span>
              <span className="map-summary-title">{summaryLabel}</span>
              <span className="map-summary-meta">{summaryMeta}</span>
            </div>
          </div>
        )}
      </div>

      <button
        type="button"
        className="map-route-button"
        onClick={() => setPlannerOpen((value) => !value)}
        aria-expanded={plannerOpen}
        aria-label={plannerOpen ? t('common.close') : t('routes.buildTitle')}
      >
        {plannerOpen ? <X aria-hidden="true" /> : <Route aria-hidden="true" />}
        <span>{plannerOpen ? t('common.close') : t('routes.buildTitle')}</span>
      </button>

      <MapSearchOverlay
        open={searchOpen}
        online={online}
        onClose={() => setSearchOpen(false)}
        onSelect={handleSearchSelect}
      />
    </div>
  );
}