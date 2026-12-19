import { MapPlaceholder, LocationButton } from '@/components';
import { useTranslation } from '@/locales';

export function MapPage() {
  const { t } = useTranslation();

  return (
    <div className="page-content">
      <div className="header">
        <div className="header-text">
          <h1 className="title">{t('map.title')}</h1>
        </div>
      </div>

      <div className="map-container">
        <MapPlaceholder
          titleKey="map.title"
          subtitleKey="map.subtitle"
        />
        <div className="map-controls">
          <LocationButton onLocate={() => {}} />
        </div>
      </div>
    </div>
  );
}
