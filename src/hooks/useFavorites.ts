import { useCallback, useState } from 'react';
import type { Favorite } from '@/types';
import { storageService } from '@/services';

export function useFavorites() {
  const [favorites, setFavorites] = useState<Favorite[]>(() => storageService.getFavorites());

  const addFavorite = useCallback((favorite: Favorite): boolean => {
    if (storageService.hasFavorite(favorite.id)) return false;
    storageService.saveFavorite(favorite);
    setFavorites((prev) => [...prev, favorite]);
    return true;
  }, []);

  const removeFavorite = useCallback((id: string): boolean => {
    if (!storageService.hasFavorite(id)) return false;
    storageService.removeFavorite(id);
    setFavorites((prev) => prev.filter((f) => f.id !== id));
    return true;
  }, []);

  const toggleFavorite = useCallback((favorite: Favorite): boolean => {
    if (storageService.hasFavorite(favorite.id)) {
      storageService.removeFavorite(favorite.id);
      setFavorites((prev) => prev.filter((item) => item.id !== favorite.id));
      return false;
    }
    storageService.saveFavorite(favorite);
    setFavorites((prev) =>
      prev.some((item) => item.id === favorite.id) ? prev : [...prev, favorite]
    );
    return true;
  }, []);

  const isFavorite = useCallback(
    (id: string) => favorites.some((f) => f.id === id),
    [favorites]
  );

  const refresh = useCallback(() => {
    setFavorites(storageService.getFavorites());
  }, []);

  return {
    favorites,
    addFavorite,
    removeFavorite,
    toggleFavorite,
    isFavorite,
    refresh,
  };
}