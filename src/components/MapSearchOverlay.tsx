import { useEffect, useRef, useState } from 'react';
import { History, Loader2, MapPin, Search, Star, X } from 'lucide-react';
import { useFavorites, useGeocoding, useSearchHistory } from '@/hooks';
import { useTranslation } from '@/locales';
import type { Place } from '@/types';

interface MapSearchOverlayProps {
  open: boolean;
  online: boolean;
  onClose: () => void;
  onSelect: (place: Place) => void;
}

function translateGeocodingError(
  code: string,
  online: boolean,
  t: (key: string) => string
): string | null {
  if (!online) return t('errors.offline');

  switch (code) {
    case 'timeout':
      return t('errors.timeout');
    case 'network':
      return t('errors.network');
    case 'rate-limit':
      return t('errors.rateLimit');
    case 'server':
      return t('errors.server');
    case 'not-found':
      return t('errors.notFound');
    case 'invalid-query':
      return t('errors.invalidQuery');
    default:
      return t('errors.geocoding');
  }
}

export function MapSearchOverlay({
  open,
  online,
  onClose,
  onSelect,
}: MapSearchOverlayProps) {
  const { t } = useTranslation();
  const { results, loading, error, search } = useGeocoding();
  const { favorites, toggleFavorite } = useFavorites();
  const { history, add: addSearch, clear: clearSearch } = useSearchHistory();
  const [query, setQuery] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) return;
    inputRef.current?.focus();
  }, [open]);

  useEffect(() => {
    if (!open) return;

    const handleKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [open, onClose]);

  useEffect(() => {
    if (!open) return;

    if (query.trim().length < 2) {
      void search(query);
      return;
    }

    const timer = window.setTimeout(() => {
      void search(query.trim());
    }, 260);

    return () => window.clearTimeout(timer);
  }, [open, query, search]);

  if (!open) return null;

  const message = error ? translateGeocodingError(error.code, online, t) : null;
  const isFavorite = (place: Place) => favorites.some((item) => item.id === place.id);
  const handleSelect = (place: Place) => {
    addSearch(query.trim() || place.name);
    onSelect(place);
    onClose();
  };

  return (
    <div className="map-search-layer" role="dialog" aria-modal="true" aria-label={t('map.searchLabel')}>
      <div className="map-search-scrim" onClick={onClose} aria-hidden="true" />

      <div className="map-search-panel">
        <div className="map-search-head">
          <h2 className="map-search-title">{t('map.searchLabel')}</h2>
          <button
            type="button"
            className="map-search-close"
            onClick={onClose}
            aria-label={t('common.close')}
          >
            <X aria-hidden="true" />
          </button>
        </div>

        <div className="map-search-form">
          <Search aria-hidden="true" />
          <input
            ref={inputRef}
            type="text"
            className="map-search-input"
            value={query}
            placeholder={t('map.searchPlaceholder')}
            aria-label={t('map.searchPlaceholder')}
            autoComplete="off"
            spellCheck={false}
            onChange={(event) => setQuery(event.target.value)}
          />
          {query.length > 0 && (
            <button
              type="button"
              className="map-search-clear"
              onClick={() => {
                setQuery('');
                inputRef.current?.focus();
              }}
              aria-label={t('common.clear')}
            >
              <X aria-hidden="true" />
            </button>
          )}
        </div>

        <div className="map-search-results">
          {query.trim().length < 2 && (
            <>
              <div className="map-search-state">{t('map.searchHint')}</div>
              {history.length > 0 && (
                <div className="map-search-history">
                  <div className="map-search-history-head">
                    <span>
                      <History aria-hidden="true" />
                      {t('map.recentSearches')}
                    </span>
                    <button type="button" onClick={clearSearch}>
                      {t('map.clearHistory')}
                    </button>
                  </div>
                  <div className="map-search-history-list">
                    {history.map((item) => (
                      <button
                        type="button"
                        key={item}
                        onClick={() => {
                          setQuery(item);
                          inputRef.current?.focus();
                        }}
                      >
                        {item}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </>
          )}

          {loading && results.length === 0 && (
            <div className="map-search-state">
              <Loader2 className="spin" aria-hidden="true" />
              {t('common.searching')}
            </div>
          )}

          {!loading && message && (
            <div className="map-search-state map-search-state-error">
              <span>{message}</span>
              <button type="button" onClick={() => void search(query.trim())}>
                {t('common.retry')}
              </button>
            </div>
          )}

          {!loading && !message && query.trim().length >= 2 && results.length === 0 && (
            <div className="map-search-state">{t('common.noResults')}</div>
          )}

          {results.map((place) => {
            const favorite = isFavorite(place);
            return (
              <div className="map-search-result" key={place.id}>
                <button
                  type="button"
                  className="map-search-result-main"
                  onClick={() => handleSelect(place)}
                >
                  <MapPin className="map-search-result-icon" aria-hidden="true" />
                  <span className="map-search-result-text">
                    <span className="map-search-result-name">{place.name}</span>
                    {place.address && (
                      <span className="map-search-result-address">{place.address}</span>
                    )}
                  </span>
                </button>
                <button
                  type="button"
                  className={`map-search-favorite ${favorite ? 'is-favorite' : ''}`}
                  onClick={() => toggleFavorite(place)}
                  aria-label={favorite ? t('favorites.remove') : t('favorites.save')}
                  aria-pressed={favorite}
                >
                  <Star fill={favorite ? 'currentColor' : 'none'} aria-hidden="true" />
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}