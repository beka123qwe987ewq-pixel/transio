import { FavoriteList } from '@/components';
import { useApp } from '@/context/AppContext';
import { useFavorites } from '@/hooks';
import { useTranslation } from '@/locales';
import type { Favorite } from '@/types';

export function FavoritesPage() {
  const { t } = useTranslation();
  const { favorites, removeFavorite } = useFavorites();
  const { setPendingFocusPlace, setScreen } = useApp();

  const handlePress = (item: Favorite) => {
    setPendingFocusPlace(item);
    setScreen('map');
  };

  return (
    <div className="page-content">
      <div className="header">
        <div className="header-text">
          <h1 className="title">{t('favorites.title')}</h1>
        </div>
        <div className="header-actions">
          <span className="badge">{favorites.length}</span>
        </div>
      </div>

      <FavoriteList
        items={favorites}
        onDelete={removeFavorite}
        onPress={handlePress}
      />
    </div>
  );
}