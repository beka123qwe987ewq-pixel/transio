import { FavoriteList } from '@/components';
import { useFavorites } from '@/hooks';
import { useTranslation } from '@/locales';
import type { Favorite } from '@/types';

export function FavoritesPage() {
  const { t } = useTranslation();
  const { favorites, removeFavorite, isFavorite } = useFavorites();

  const handleDelete = async (id: string) => {
    await removeFavorite(id);
  };

  const handlePress = (item: Favorite) => {
    void isFavorite(item.id);
  };

  return (
    <div className="page-content">
      <div className="header">
        <div className="header-text">
          <h1 className="title">{t('favorites.title')}</h1>
        </div>
      </div>

      <FavoriteList
        items={favorites}
        onDelete={handleDelete}
        onPress={handlePress}
      />
    </div>
  );
}
