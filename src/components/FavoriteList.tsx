import { MapPin } from 'lucide-react';
import type { Favorite } from '@/types';
import { useTranslation } from '@/locales';

interface FavoriteItemProps {
  item: Favorite;
  onDelete: () => void;
  onPress: () => void;
}

export function FavoriteItem({ item, onDelete, onPress }: FavoriteItemProps) {
  const { t } = useTranslation();

  return (
    <div className="favorite-item" onClick={onPress}>
      <div className="favorite-info">
        <MapPin className="favorite-icon" />
        <div className="favorite-text">
          <span className="favorite-name">{item.name}</span>
          {item.address && <span className="favorite-address">{item.address}</span>}
        </div>
      </div>
      <button
        type="button"
        className="favorite-delete"
        onClick={(e) => {
          e.stopPropagation();
          onDelete();
        }}
        aria-label={t('favorites.delete')}
      >
        {t('favorites.delete')}
      </button>
    </div>
  );
}

interface FavoriteListProps {
  items: Favorite[];
  onDelete: (id: string) => void;
  onPress: (item: Favorite) => void;
}

export function FavoriteList({ items, onDelete, onPress }: FavoriteListProps) {
  const { t } = useTranslation();

  if (items.length === 0) {
    return (
      <div className="empty-state">
        <span className="empty-title">{t('favorites.empty')}</span>
        <span className="empty-sub">{t('favorites.emptySub')}</span>
      </div>
    );
  }

  return (
    <div className="favorite-list">
      {items.map((item) => (
        <FavoriteItem
          key={item.id}
          item={item}
          onPress={() => onPress(item)}
          onDelete={() => onDelete(item.id)}
        />
      ))}
    </div>
  );
}
