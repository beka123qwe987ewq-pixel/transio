import { useState } from 'react';
import { Route } from 'lucide-react';
import { RouteInput } from '@/components';
import { useTranslation } from '@/locales';

export function RoutesPage() {
  const { t } = useTranslation();
  const [origin, setOrigin] = useState('');
  const [destination, setDestination] = useState('');

  const handleBuild = () => {
    if (!origin.trim() || !destination.trim()) return;
  };

  return (
    <div className="page-content">
      <div className="header">
        <div className="header-text">
          <h1 className="title">{t('routes.title')}</h1>
        </div>
      </div>

      <div className="card route-builder">
        <div className="route-section">
          <RouteInput
            labelKey="routes.origin"
            placeholderKey="routes.originPlaceholder"
            value={origin}
            onChange={setOrigin}
          />
          <RouteInput
            labelKey="routes.destination"
            placeholderKey="routes.destinationPlaceholder"
            value={destination}
            onChange={setDestination}
          />
        </div>
        <div className="route-divider" />
        <button
          type="button"
          className="btn btn-primary route-build-btn"
          onClick={handleBuild}
          disabled={!origin.trim() || !destination.trim()}
        >
          <Route />
          {t('routes.build')}
        </button>
      </div>
    </div>
  );
}
