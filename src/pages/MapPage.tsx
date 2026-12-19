import { useEffect, useState } from 'react';
import {
  Layers,
  Loader2,
  LocateFixed,
  Map as MapIcon,
  MapPin,
  Navigation,
  Route,
  Search,
  X,
} from 'lucide-react';
import {
  KYRGYZSTAN_CENTER,
  KYRGYZSTAN_ZOOM,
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

type BaseLayer = 'standard' | 'voyager';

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
  const [baseLayer, setBaseLayer] = useState<BaseLayer>('standard');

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
          <span className="map-brand-mark">
            <Navigation aria-hidden="true" />
          </span>
          <span className="map-brand-text">
            <strong>TRANSIO</strong>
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

        <div className="map-top-actions">
          {!online && (
            <span className="status-pill status-offline">{t('common.offline')}</span>
          )}
        </div>
      </div>

      <div className="map-layer-toggle" role="group" aria-label={t('map.layersLabel')}>
        <button
          type="button"
          className={`layer-option ${baseLayer === 'standard' ? 'active' : ''}`}
          onClick={() => setBaseLayer('standard')}
          aria-pressed={baseLayer === 'standard'}
        >
          <MapIcon aria-hidden="true" />
          {t('map.layerMap')}
        </button>
        <button
          type="button"
          className={`layer-option ${baseLayer === 'voyager' ? 'active' : ''}`}
          onClick={() => setBaseLayer('voyager')}
          aria-pressed={baseLayer === 'voyager'}
        >
          <Layers aria-hidden="true" />
          {t('map.layerVoyager')}
        </button>
      </div>

      <button
        type="button"
        className="map-locate-float"
        onClick={handleLocate}
        disabled={locating}
        aria-label={t('map.locate')}
        title={t('map.locate')}
      >
        {locating ? <Loader2 className="spin" aria-hidden="true" /> : <LocateFixed aria-hidden="true" />}
      </button>

      <div className="map-notices">
        {!online && <div className="map-online-banner">{t('errors.offline')}</div>}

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
          initialCenter={KYRGYZSTAN_CENTER}
          initialZoom={KYRGYZSTAN_ZOOM}
          route={planner.route}
          userLocation={userLocation}
          focusPlace={focusPlace}
          dark={theme === 'dark'}
          style={baseLayer}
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
            <button
              type="button"
              className="btn btn-primary map-summary-cta"
              onClick={() => setPlannerOpen(true)}
            >
              <Route aria-hidden="true" />
              {planner.route ? t('routes.routeTitle') : t('routes.buildTitle')}
            </button>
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