import { useState } from 'react';
import { ArrowRight, ArrowUpDown, Car, Footprints, Loader2, MapPin, Navigation, Route, X } from 'lucide-react';
import { useFavorites, useGeolocation } from '@/hooks';
import { useTranslation } from '@/locales';
import { GeolocationError, RoutingError, geolocationService } from '@/services';
import type { Place, RouteMode } from '@/types';
import { formatDistance, formatDuration } from '@/utils/format';
import { PlaceSearchField } from './PlaceSearchField';
import type { RoutePlannerController } from '@/hooks';

interface RoutePlannerProps {
  controller: RoutePlannerController;
  online: boolean;
  onOpenMap?: () => void;
}

function translateRoutingError(
  error: RoutingError | null,
  t: (key: string) => string
): string | null {
  if (!error) return null;

  switch (error.code) {
    case 'same-point':
      return t('routes.samePoint');
    case 'invalid-route':
      return t('routes.invalidRoute');
    case 'no-route':
      return t('routes.noRoute');
    case 'timeout':
      return t('errors.timeout');
    case 'network':
      return t('errors.network');
    case 'rate-limit':
      return t('errors.rateLimit');
    case 'server':
      return t('errors.server');
    default:
      return t('errors.routing');
  }
}

export function RoutePlanner({ controller, online, onOpenMap }: RoutePlannerProps) {
  const { t, locale } = useTranslation();
  const { isFavorite, toggleFavorite } = useFavorites();
  const { loading: geoLoading } = useGeolocation();
  const [locateError, setLocateError] = useState<string | null>(null);
  const {
    origin,
    destination,
    mode,
    route,
    building,
    error,
    canBuild,
    updateOriginText,
    updateDestinationText,
    selectOrigin,
    selectDestination,
    setMode,
    swap,
    build,
    clearRoute,
    reset,
    setOriginPlace,
  } = controller;

  const samePoint =
    Boolean(origin.place && destination.place && origin.place.id === destination.place.id);
  const missingPoints = !origin.place || !destination.place;
  const routingMessage = translateRoutingError(error, t);
  const showRetry =
    Boolean(routingMessage) &&
    !route &&
    error?.code !== 'same-point' &&
    error?.code !== 'invalid-route';

  const handleModeChange = (nextMode: RouteMode) => {
    if (nextMode !== mode) setMode(nextMode);
  };

  const handleUseMyLocation = async () => {
    if (!online) return;
    setLocateError(null);
    try {
      const granted = await geolocationService.requestPermission();
      if (!granted.granted) {
        setLocateError(t('errors.permission-denied'));
        return;
      }
      const position = await geolocationService.getCurrentPosition();
      const place: Place = {
        id: 'my-location',
        name: t('routes.currentLocation'),
        coordinates: position,
        type: 'poi',
        createdAt: Date.now(),
      };
      setOriginPlace(place, true);
    } catch (err) {
      if (err instanceof GeolocationError) {
        setLocateError(t(`errors.${err.code}`));
      } else {
        setLocateError(t('errors.unknown'));
      }
    }
  };

  return (
    <div
      className={`card route-planner ${route ? 'route-planner--active' : ''}`}
      aria-busy={building}
    >
      <div className="route-planner-header">
        <span className="section-title">
          {route ? t('routes.routeTitle') : t('routes.buildTitle')}
        </span>
        {(origin.place || destination.place || route) && (
          <button
            type="button"
            className="icon-button-small"
            onClick={reset}
            aria-label={t('common.reset')}
          >
            <X aria-hidden="true" />
          </button>
        )}
      </div>

      {!online && (
        <div className="banner banner-offline">{t('errors.offline')}</div>
      )}

      {locateError && (
        <div className="banner banner-error">
          <span>{locateError}</span>
          <button type="button" onClick={() => setLocateError(null)}>
            {t('common.close')}
          </button>
        </div>
      )}

      <div className="route-fields">
        <PlaceSearchField
          id="route-origin"
          label={t('routes.origin')}
          placeholder={t('routes.originPlaceholder')}
          value={origin.text}
          selectedPlaceName={origin.place?.name ?? null}
          online={online}
          onChange={updateOriginText}
          onSelect={selectOrigin}
          isFavorite={(place) => isFavorite(place.id)}
          onToggleFavorite={toggleFavorite}
        />

        {online && origin.place ? null : (
          <button
            type="button"
            className="icon-button-small route-locate-button"
            onClick={handleUseMyLocation}
            disabled={geoLoading || !online}
            aria-label={t('map.locate')}
            title={t('map.locate')}
          >
            {geoLoading ? <Loader2 className="spin" aria-hidden="true" /> : <MapPin aria-hidden="true" />}
          </button>
        )}

        <div className="route-swap-row">
          <span className="route-swap-line" aria-hidden="true" />
          <button
            type="button"
            className="icon-button-small route-swap-button"
            onClick={swap}
            disabled={!origin.place || !destination.place}
            aria-label={t('routes.swap')}
          >
            <ArrowUpDown aria-hidden="true" />
          </button>
          <span className="route-swap-line" aria-hidden="true" />
        </div>

        <PlaceSearchField
          id="route-destination"
          label={t('routes.destination')}
          placeholder={t('routes.destinationPlaceholder')}
          value={destination.text}
          selectedPlaceName={destination.place?.name ?? null}
          online={online}
          onChange={updateDestinationText}
          onSelect={selectDestination}
          isFavorite={(place) => isFavorite(place.id)}
          onToggleFavorite={toggleFavorite}
        />
      </div>

      <div className="route-mode-row">
        <div className="segmented" role="group" aria-label={t('routes.modeLabel')}>
          <button
            type="button"
            className={mode === 'car' ? 'active' : ''}
            aria-pressed={mode === 'car'}
            onClick={() => handleModeChange('car')}
          >
            <Car aria-hidden="true" />
            {t('routes.modeCar')}
          </button>
          <button
            type="button"
            className={mode === 'walk' ? 'active' : ''}
            aria-pressed={mode === 'walk'}
            onClick={() => handleModeChange('walk')}
          >
            <Footprints aria-hidden="true" />
            {t('routes.modeWalk')}
          </button>
        </div>
        {route && (
          <span className="route-mode-pill">
            {route.mode === 'car' ? t('routes.modeCar') : t('routes.modeWalk')}
          </span>
        )}
      </div>

      {route ? (
        <div className="route-summary">
          <div className="route-summary-numbers">
            <span className="route-summary-distance">
              {formatDistance(route.distanceMeters, locale)}
            </span>
            <span className="route-summary-duration">
              {formatDuration(route.durationSeconds, locale)}
            </span>
          </div>

          <div className="route-summary-points">
            <span className="route-summary-point">
              <MapPin aria-hidden="true" />
              <span>{route.origin.name}</span>
            </span>
            <ArrowRight className="route-summary-arrow" aria-hidden="true" />
            <span className="route-summary-point">
              <MapPin aria-hidden="true" />
              <span>{route.destination.name}</span>
            </span>
          </div>

          <div className="route-summary-meta">
            <span>{t('routes.estimated')}</span>
            <span>{route.provider}</span>
          </div>

          <div className="route-summary-actions">
            {onOpenMap && (
              <button type="button" className="btn btn-primary" onClick={onOpenMap}>
                <Navigation aria-hidden="true" />
                {t('routes.openOnMap')}
              </button>
            )}
            <button type="button" className="btn btn-outline" onClick={clearRoute}>
              <X aria-hidden="true" />
              {t('routes.clearRoute')}
            </button>
          </div>
        </div>
      ) : (
        <>
          {showRetry && routingMessage && (
            <div className="banner banner-error">
              <span>{routingMessage}</span>
              <button type="button" onClick={build}>
                {t('common.retry')}
              </button>
            </div>
          )}

          {samePoint && (
            <p className="route-hint">{t('routes.samePoint')}</p>
          )}

          {missingPoints && (
            <p className="route-hint">{t('routes.selectBothHint')}</p>
          )}

          <button
            type="button"
            className="btn btn-primary route-build-btn"
            onClick={build}
            disabled={!canBuild || !online}
          >
            {building ? <Loader2 className="spin" aria-hidden="true" /> : <Route aria-hidden="true" />}
            {building ? t('common.building') : t('routes.build')}
          </button>
        </>
      )}
    </div>
  );
}