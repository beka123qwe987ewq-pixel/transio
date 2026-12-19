import { MapPin, Navigation, Star, Trash2 } from 'lucide-react';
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
    <div className="favorite-item">
      <button type="button" className="favorite-main" onClick={onPress}>
        <span className="favorite-info">
          <MapPin className="favorite-icon" />
          <span className="favorite-text">
            <span className="favorite-name">{item.name}</span>
            {item.address && <span className="favorite-address">{item.address}</span>}
          </span>
        </span>
      </button>

      <button
        type="button"
        className="favorite-open"
        onClick={onPress}
        aria-label={t('favorites.openOnMap')}
      >
        <Navigation aria-hidden="true" />
      </button>

      <button
        type="button"
        className="favorite-delete"
        onClick={(event) => {
          event.stopPropagation();
          onDelete();
        }}
        aria-label={t('favorites.delete')}
      >
        <Trash2 aria-hidden="true" />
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
        <Star className="empty-icon" aria-hidden="true" />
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
