import { useEffect, useState } from 'react';
import { Loader2, LocateFixed, MapPin, Navigation, X } from 'lucide-react';
import { MapView, RoutePlanner } from '@/components';
import { useApp } from '@/context/AppContext';
import { useOnlineStatus, useRoutePlanner, useTheme } from '@/hooks';
import { useTranslation } from '@/locales';
import { geocodingService, geolocationService, GeolocationError } from '@/services';
import type { Coordinates, Place } from '@/types';
import { KYRGYZSTAN_CENTER, KYRGYZSTAN_ZOOM } from '@/components';

export function MapPage() {
  const { t } = useTranslation();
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

  const planner = useRoutePlanner({
    initialRoute: pendingRoute,
    onRouteBuilt: (route) => {
      addRecentRoute(route);
      setFocusPlace(null);
    },
  });

  useEffect(() => {
    if (pendingRoute) setPendingRoute(null);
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

  return (
    <div className="map-page">
      <header className="map-header">
        <div className="map-brand">
          <span className="map-brand-mark">
            <Navigation aria-hidden="true" />
          </span>
          <span className="map-brand-text">
            <strong>TRANSIO</strong>
            <small>{t('map.region')}</small>
          </span>
        </div>

        <div className="map-header-actions">
          {!online && (
            <span className="status-pill status-offline">{t('common.offline')}</span>
          )}
          <button
            type="button"
            className="map-icon-button"
            onClick={handleLocate}
            disabled={locating}
            aria-label={t('map.locate')}
            title={t('map.locate')}
          >
            {locating ? <Loader2 className="spin" aria-hidden="true" /> : <LocateFixed aria-hidden="true" />}
          </button>
        </div>
      </header>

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

        {focusPlace && (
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
        />
      </div>

      <div className="map-panel">
        <RoutePlanner controller={planner} online={online} />
      </div>
    </div>
  );
}