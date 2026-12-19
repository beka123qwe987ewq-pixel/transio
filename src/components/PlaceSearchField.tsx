import { useEffect, useRef, useState, type KeyboardEvent } from 'react';
import { Check, Loader2, MapPin, Star } from 'lucide-react';
import { useGeocoding } from '@/hooks';
import { useTranslation } from '@/locales';
import { GeocodingError } from '@/services';
import type { Place } from '@/types';

interface PlaceSearchFieldProps {
  id: string;
  label: string;
  placeholder: string;
  value: string;
  selectedPlaceName?: string | null;
  online: boolean;
  onChange: (value: string) => void;
  onSelect: (place: Place) => void;
  isFavorite: (place: Place) => boolean;
  onToggleFavorite: (place: Place) => void;
}

function translateGeocodingError(
  error: GeocodingError | null,
  online: boolean,
  t: (key: string) => string
): string | null {
  if (!online) return t('errors.offline');
  if (!error) return null;

  switch (error.code) {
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

export function PlaceSearchField({
  id,
  label,
  placeholder,
  value,
  selectedPlaceName = null,
  online,
  onChange,
  onSelect,
  isFavorite,
  onToggleFavorite,
}: PlaceSearchFieldProps) {
  const { t } = useTranslation();
  const { results, loading, error, search, clear } = useGeocoding();
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const selected = Boolean(selectedPlaceName && value === selectedPlaceName);
  const message = translateGeocodingError(error, online, t);
  const showResults = open && !selected && value.trim().length >= 2;

  useEffect(() => {
    if (!online) {
      setOpen(false);
      clear();
      return;
    }

    if (selected) {
      setOpen(false);
      return;
    }

    if (value.trim().length < 2) {
      setOpen(false);
      void search(value);
      return;
    }

    const timer = window.setTimeout(() => {
      void search(value).then(() => {
        setOpen(true);
      });
    }, 320);

    return () => window.clearTimeout(timer);
  }, [value, selected, online, search, clear]);

  useEffect(() => {
    if (!open) return;

    const handlePointerDown = (event: PointerEvent) => {
      if (!containerRef.current?.contains(event.target as Node)) {
        setOpen(false);
      }
    };

    document.addEventListener('pointerdown', handlePointerDown);
    return () => document.removeEventListener('pointerdown', handlePointerDown);
  }, [open]);

  const handleSelect = (place: Place) => {
    onSelect(place);
    setOpen(false);
  };

  const handleRetry = () => {
    void search(value).then(() => setOpen(true));
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Escape') {
      setOpen(false);
      return;
    }

    if (event.key === 'Enter' && showResults && results[0]) {
      event.preventDefault();
      handleSelect(results[0]);
      return;
    }

    if (event.key === 'ArrowDown' && showResults) {
      event.preventDefault();
      const first = containerRef.current?.querySelector<HTMLButtonElement>(
        '.place-result-main'
      );
      first?.focus();
    }
  };

  return (
    <div
      ref={containerRef}
      className={`place-field ${showResults ? 'place-field-open' : ''}`}
    >
      <label className="place-field-label" htmlFor={id}>
        {label}
      </label>
      <div className="place-field-control">
        <MapPin className="place-field-icon" aria-hidden="true" />
        <input
          id={id}
          type="text"
          className="place-field-input"
          value={value}
          placeholder={placeholder}
          autoComplete="off"
          spellCheck={false}
          role="combobox"
          aria-expanded={showResults}
          aria-controls={`${id}-results`}
          aria-autocomplete="list"
          onChange={(event) => {
            onChange(event.target.value);
            setOpen(false);
          }}
          onFocus={() => {
            if (!selected && value.trim().length >= 2 && online) {
              setOpen(true);
            }
          }}
          onKeyDown={handleKeyDown}
        />
        {loading && <Loader2 className="place-field-spinner spin" aria-hidden="true" />}
        {selected && <Check className="place-field-check" aria-hidden="true" />}
      </div>

      {!online && <div className="place-field-error">{t('errors.offline')}</div>}

      {showResults && (
        <div className="place-results" id={`${id}-results`} role="listbox">
          {loading && results.length === 0 && (
            <div className="place-state">
              <Loader2 className="spin" aria-hidden="true" />
              {t('common.searching')}
            </div>
          )}

          {!loading && message && (
            <div className="place-state place-state-error">
              <span>{message}</span>
              <button type="button" onClick={handleRetry}>
                {t('common.retry')}
              </button>
            </div>
          )}

          {!loading && !message && results.length === 0 && (
            <div className="place-state">{t('common.noResults')}</div>
          )}

          {results.map((place) => {
            const favorite = isFavorite(place);
            return (
              <div className="place-result" key={place.id} role="option" aria-selected="false">
                <button
                  type="button"
                  className="place-result-main"
                  onClick={() => handleSelect(place)}
                >
                  <MapPin className="place-result-icon" aria-hidden="true" />
                  <span className="place-result-text">
                    <span className="place-result-name">{place.name}</span>
                    {place.address && (
                      <span className="place-result-address">{place.address}</span>
                    )}
                  </span>
                </button>
                <button
                  type="button"
                  className={`place-favorite ${favorite ? 'is-favorite' : ''}`}
                  onClick={() => onToggleFavorite(place)}
                  aria-label={
                    favorite ? t('favorites.remove') : t('favorites.save')
                  }
                  aria-pressed={favorite}
                >
                  <Star fill={favorite ? 'currentColor' : 'none'} aria-hidden="true" />
                </button>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}