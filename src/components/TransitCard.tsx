import { AlertCircle, Bus, Loader2, RefreshCw, Route } from 'lucide-react';
import { useTransitDataset } from '@/hooks';
import { useTranslation } from '@/locales';
import type { TransitMode } from '@/types';

function modeLabel(mode: TransitMode, t: (key: string) => string): string {
  switch (mode) {
    case 'bus':
      return t('transit.modeBus');
    case 'minibus':
      return t('transit.modeMinibus');
    case 'trolleybus':
      return t('transit.modeTrolleybus');
    case 'tram':
      return t('transit.modeTram');
    case 'rail':
      return t('transit.modeRail');
    default:
      return mode;
  }
}

export function TransitCard() {
  const { t } = useTranslation();
  const { status, dataset, reload } = useTransitDataset();

  return (
    <section className="card transit-card" aria-labelledby="transit-title">
      <div className="transit-header">
        <div className="transit-title-wrap">
          <Bus className="transit-icon" aria-hidden="true" />
          <div>
            <h2 id="transit-title" className="transit-title">
              {t('transit.title')}
            </h2>
            <span className={`transit-status transit-status-${status}`}>
              {status === 'loading' && <Loader2 className="spin" aria-hidden="true" />}
              {status === 'error' && <AlertCircle aria-hidden="true" />}
              {status === 'available' && <span className="status-dot" aria-hidden="true" />}
              {status === 'empty' && <span className="status-dot" aria-hidden="true" />}
              {status === 'loading' && t('transit.loading')}
              {status === 'available' && t('transit.available')}
              {status === 'empty' && t('transit.empty')}
              {status === 'error' && t('transit.error')}
            </span>
          </div>
        </div>
        <button
          type="button"
          className="icon-button-small"
          onClick={reload}
          aria-label={t('common.retry')}
        >
          <RefreshCw aria-hidden="true" />
        </button>
      </div>

      {status === 'available' && dataset && (
        <>
          <div className="transit-stats">
            <span>
              <Route aria-hidden="true" />
              {dataset.routes.length} {t('transit.routes')}
            </span>
            <span>
              <Bus aria-hidden="true" />
              {dataset.stops.length} {t('transit.stops')}
            </span>
            <span>
              <Route aria-hidden="true" />
              {dataset.trips.length} {t('transit.trips')}
            </span>
          </div>

          {dataset.routes.length > 0 && (
            <div className="transit-route-list">
              {dataset.routes.slice(0, 5).map((route) => (
                <div className="transit-route" key={route.id}>
                  <span className="transit-route-number">{route.number}</span>
                  <span className="transit-route-name">
                    {route.name ?? modeLabel(route.mode, t)}
                  </span>
                  <span className="transit-route-meta">
                    {modeLabel(route.mode, t)} · {route.stops.length}
                  </span>
                </div>
              ))}
            </div>
          )}

          <p className="transit-hint">{t('transit.availableHint')}</p>
        </>
      )}

      {status === 'empty' && (
        <p className="transit-hint">{t('transit.emptyHint')}</p>
      )}

      {status === 'error' && (
        <p className="transit-hint transit-error">{t('transit.errorHint')}</p>
      )}
    </section>
  );
}