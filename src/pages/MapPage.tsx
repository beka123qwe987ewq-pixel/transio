import { MapView, BISHKEK_CENTER, BISHKEK_ZOOM } from '@/components';
import { useTranslation } from '@/locales';

export function MapPage() {
  const { t } = useTranslation();

  return (
    <div className="map-page">
      <header className="map-header">
        <div className="header-text">
          <h1 className="title">{t('map.title')}</h1>
        </div>
      </header>
      <div className="map-container">
        <MapView center={BISHKEK_CENTER} zoom={BISHKEK_ZOOM} />
      </div>
    </div>
  );
}