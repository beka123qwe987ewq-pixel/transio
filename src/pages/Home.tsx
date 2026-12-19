import { useEffect, useState } from 'react';
import { SearchBar, QuickAccessGrid, InfoCard, LocationButton } from '@/components';
import { useTranslation } from '@/locales';
import type { Screen } from '@/types';

export function Home({ onChangeScreen }: { onChangeScreen: (screen: Screen) => void }) {
  const { t } = useTranslation();
  const [search, setSearch] = useState('');
  const [location, setLocation] = useState<{ lat: number; lng: number } | null>(null);

  useEffect(() => {
    setLocation(null);
  }, [t]);

  const handleLocate = () => {
    setLocation({ lat: 41.0, lng: 75.0 });
  };

  const handleSearch = (value: string) => {
    setSearch(value);
  };

  const handleQuickPress = (id: string) => {
    if (id === 'routes' || id === 'favorites') {
      onChangeScreen(id as Screen);
    }
  };

  return (
    <div className="page-content">
      <div className="header">
        <div className="header-text">
          <h1 className="title">{t('home.welcome')}</h1>
          <p className="subtitle">{t('home.subtitle')}</p>
        </div>
      </div>

      <div className="search-container">
        <SearchBar
          value={search}
          placeholderKey="home.searchPlaceholder"
          onChange={handleSearch}
          onSubmit={handleSearch}
          onLocate={handleLocate}
        />
        <div className="location-row">
          <LocationButton onLocate={handleLocate} />
        </div>
      </div>

      {location && (
        <div className="location-info badge">
          {location.lat.toFixed(3)}, {location.lng.toFixed(3)}
        </div>
      )}

      <QuickAccessGrid
        onItemPress={handleQuickPress}
        sectionTitleKey="home.quickAccess"
      />

      <InfoCard titleKey="home.infoTitle" textKey="home.infoText" />
    </div>
  );
}
