import { MapPin, Navigation, Star, X } from 'lucide-react';
import { useFavorites } from '@/hooks';
import { useTranslation } from '@/locales';
import { calculateDistanceMeters, formatDistance } from '@/utils/format';
import type { Coordinates, Place } from '@/types';

interface PlaceBottomPanelProps {
  place: Place;
  userLocation: Coordinates | null;
  onClose: () => void;
  onRouteHere: (place: Place) => void;
}

const TYPE_LABELS = {
  stop: 'routes.typeStop',
  poi: 'routes.typePoi',
  favorite: 'routes.typeFavorite',
} as const;

export function PlaceBottomPanel({
  place,
  userLocation,
  onClose,
  onRouteHere,
}: PlaceBottomPanelProps) {
  const { t, locale } = useTranslation();
  const { favorites, toggleFavorite } = useFavorites();
  const isFavorite = favorites.some((item) => item.id === place.id);

  const distance =
    userLocation != null
      ? calculateDistanceMeters(
          userLocation.latitude,
          userLocation.longitude,
          place.coordinates.latitude,
          place.coordinates.longitude
        )
      : null;

  const typeKey =
    place.category === 'route'
      ? 'routes.typeRoute'
      : TYPE_LABELS[place.type] ?? 'routes.typePoi';

  return (
    <div className="place-bottom-panel" role="dialog" aria-modal="false">
      <button
        type="button"
        className="place-bottom-panel-close"
        onClick={onClose}
        aria-label={t('common.close')}
      >
        <X aria-hidden="true" />
      </button>

      <div className="place-bottom-panel-body">
        <div className="place-bottom-panel-info">
          <span className="place-bottom-panel-type">{t(typeKey)}</span>
          <h2 className="place-bottom-panel-name">{place.name}</h2>
          {place.address && (
            <span className="place-bottom-panel-address">{place.address}</span>
          )}
          {distance != null && (
            <span className="place-bottom-panel-distance">
              <MapPin aria-hidden="true" />
              {formatDistance(distance, locale)}
            </span>
          )}
        </div>

        <div className="place-bottom-panel-actions">
          <button
            type="button"
            className={`btn btn-outline place-bottom-panel-fav ${isFavorite ? 'is-favorite' : ''}`}
            onClick={() => toggleFavorite(place)}
            aria-label={isFavorite ? t('favorites.remove') : t('favorites.save')}
            aria-pressed={isFavorite}
          >
            <Star fill={isFavorite ? 'currentColor' : 'none'} aria-hidden="true" />
          </button>
          <button
            type="button"
            className="btn btn-primary place-bottom-panel-route"
            onClick={() => onRouteHere(place)}
          >
            <Navigation aria-hidden="true" />
            {t('routes.routeHere')}
          </button>
        </div>
      </div>
    </div>
  );
}
