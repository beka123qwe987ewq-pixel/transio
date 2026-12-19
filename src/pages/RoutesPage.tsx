import { Route, Trash2, X } from 'lucide-react';
import { RoutePlanner, TransitCard } from '@/components';
import { useApp } from '@/context/AppContext';
import { useOnlineStatus, useRoutePlanner } from '@/hooks';
import { useTranslation } from '@/locales';
import { formatDistance, formatDateTime, formatDuration } from '@/utils/format';

export function RoutesPage() {
  const { t, locale } = useTranslation();
  const {
    setPendingRoute,
    setScreen,
    recentRoutes,
    removeRecentRoute,
    clearRecentRoutes,
    addRecentRoute,
  } = useApp();
  const online = useOnlineStatus();
  const planner = useRoutePlanner({ onRouteBuilt: addRecentRoute });

  const openOnMap = () => {
    if (planner.route) {
      setPendingRoute(planner.route);
      setScreen('map');
    }
  };

  return (
    <div className="page-content routes-page">
      <div className="header">
        <div className="header-text">
          <h1 className="title">{t('routes.title')}</h1>
          <p className="subtitle">{t('routes.subtitle')}</p>
        </div>
      </div>

      <RoutePlanner controller={planner} online={online} onOpenMap={openOnMap} />

      <section className="routes-section">
        <div className="section-header">
          <h2 className="section-subtitle">{t('routes.recentTitle')}</h2>
          {recentRoutes.length > 0 && (
            <button type="button" className="link-button" onClick={clearRecentRoutes}>
              <Trash2 aria-hidden="true" />
              {t('routes.clearHistory')}
            </button>
          )}
        </div>

        {recentRoutes.length === 0 ? (
          <div className="empty-state">
            <Route className="empty-icon" aria-hidden="true" />
            <span className="empty-title">{t('routes.recentEmpty')}</span>
            <span className="empty-sub">{t('routes.recentEmptySub')}</span>
          </div>
        ) : (
          <div className="recent-list">
            {recentRoutes.map((route) => (
              <div className="recent-route" key={route.id}>
                <button
                  type="button"
                  className="recent-route-main"
                  onClick={() => {
                    setPendingRoute(route);
                    setScreen('map');
                  }}
                >
                  <span className={`recent-route-icon ${route.mode}`}>
                    <Route aria-hidden="true" />
                  </span>
                  <span className="recent-route-text">
                    <span className="recent-route-points">
                      {route.origin.name} → {route.destination.name}
                    </span>
                    <span className="recent-route-meta">
                      {formatDistance(route.distanceMeters, locale)} ·{' '}
                      {formatDuration(route.durationSeconds, locale)} ·{' '}
                      {route.mode === 'car' ? t('routes.modeCar') : t('routes.modeWalk')}
                    </span>
                    <span className="recent-route-date">
                      {formatDateTime(route.createdAt, locale)}
                    </span>
                  </span>
                </button>
                <button
                  type="button"
                  className="recent-route-remove"
                  onClick={() => removeRecentRoute(route.id)}
                  aria-label={t('routes.removeRecent')}
                >
                  <X aria-hidden="true" />
                </button>
              </div>
            ))}
          </div>
        )}
      </section>

      <TransitCard />
    </div>
  );
}