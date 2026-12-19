import { useCallback, useEffect, useState } from 'react';
import type { Favorite } from '@/types';
import { storageService } from '@/services';

export function useFavorites() {
  const [favorites, setFavorites] = useState<Favorite[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadFavorites();
  }, []);

  const loadFavorites = useCallback(async () => {
    try {
      const items = await storageService.getFavorites();
      setFavorites(items);
    } catch {
      setFavorites([]);
    } finally {
      setLoading(false);
    }
  }, []);

  const addFavorite = useCallback(async (favorite: Favorite): Promise<boolean> => {
    try {
      const exists = await storageService.hasFavorite(favorite.id);
      if (exists) return false;
      await storageService.saveFavorite(favorite);
      setFavorites((prev) => [...prev, favorite]);
      return true;
    } catch {
      return false;
    }
  }, []);

  const removeFavorite = useCallback(async (id: string): Promise<boolean> => {
    try {
      await storageService.removeFavorite(id);
      setFavorites((prev) => prev.filter((f) => f.id !== id));
      return true;
    } catch {
      return false;
    }
  }, []);

  const isFavorite = useCallback(
    (id: string) => favorites.some((f) => f.id === id),
    [favorites]
  );

  return {
    favorites,
    loading,
    addFavorite,
    removeFavorite,
    isFavorite,
    refresh: loadFavorites,
  };
}
