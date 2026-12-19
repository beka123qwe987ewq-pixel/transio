import type { Favorite } from '@/types';

const STORAGE_KEY = 'transio_favorites';

export interface StorageService {
  getFavorites(): Promise<Favorite[]>;
  saveFavorite(favorite: Favorite): Promise<void>;
  removeFavorite(id: string): Promise<void>;
  hasFavorite(id: string): Promise<boolean>;
}

class StorageServiceImpl implements StorageService {
  async getFavorites(): Promise<Favorite[]> {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return [];
      return JSON.parse(raw);
    } catch {
      return [];
    }
  }

  async saveFavorite(favorite: Favorite): Promise<void> {
    try {
      const existing = await this.getFavorites();
      if (existing.some((f) => f.id === favorite.id)) return;
      const updated = [...existing, favorite];
      localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
    } catch {
      // Silently fail if storage unavailable
    }
  }

  async removeFavorite(id: string): Promise<void> {
    try {
      const existing = await this.getFavorites();
      const updated = existing.filter((f) => f.id !== id);
      localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
    } catch {
      // Silently fail if storage unavailable
    }
  }

  async hasFavorite(id: string): Promise<boolean> {
    const existing = await this.getFavorites();
    return existing.some((f) => f.id === id);
  }
}

export const storageService = new StorageServiceImpl();
