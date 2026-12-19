import type { Favorite } from '@/types';

const STORAGE_KEY = 'transio_favorites';

export interface StorageService {
  getFavorites(): Favorite[];
  saveFavorite(favorite: Favorite): void;
  removeFavorite(id: string): void;
  hasFavorite(id: string): boolean;
}

class StorageServiceImpl implements StorageService {
  getFavorites(): Favorite[] {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw) as Favorite[];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }

  saveFavorite(favorite: Favorite): void {
    try {
      const existing = this.getFavorites();
      if (existing.some((f) => f.id === favorite.id)) return;
      localStorage.setItem(STORAGE_KEY, JSON.stringify([...existing, favorite]));
    } catch {
      // Silently fail if storage unavailable
    }
  }

  removeFavorite(id: string): void {
    try {
      const updated = this.getFavorites().filter((f) => f.id !== id);
      localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
    } catch {
      // Silently fail if storage unavailable
    }
  }

  hasFavorite(id: string): boolean {
    return this.getFavorites().some((f) => f.id === id);
  }
}

export const storageService = new StorageServiceImpl();