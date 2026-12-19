import type { Favorite, Route } from '@/types';

const STORAGE_KEY = 'transio_favorites';
const RECENT_KEY = 'transio_recent_routes';
const SEARCH_HISTORY_KEY = 'transio_search_history';
const MAX_RECENT_ROUTES = 10;
const MAX_SEARCH_HISTORY = 8;

function isRoute(value: unknown): value is Route {
  if (typeof value !== 'object' || value === null) return false;
  const route = value as Partial<Route>;
  return (
    typeof route.id === 'string' &&
    typeof route.origin === 'object' &&
    route.origin !== null &&
    typeof route.destination === 'object' &&
    route.destination !== null &&
    (route.mode === 'car' || route.mode === 'walk') &&
    typeof route.distanceMeters === 'number' &&
    typeof route.durationSeconds === 'number' &&
    Array.isArray(route.coordinates) &&
    route.coordinates.every(
      (point) =>
        Array.isArray(point) &&
        point.length === 2 &&
        point.every((coordinate) => typeof coordinate === 'number' && Number.isFinite(coordinate))
    )
  );
}

export interface StorageService {
  getFavorites(): Favorite[];
  saveFavorite(favorite: Favorite): void;
  removeFavorite(id: string): void;
  hasFavorite(id: string): boolean;
  getRecentRoutes(): Route[];
  saveRecentRoute(route: Route): void;
  removeRecentRoute(id: string): void;
  clearRecentRoutes(): void;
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

  getRecentRoutes(): Route[] {
    try {
      const raw = localStorage.getItem(RECENT_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw) as unknown;
      if (!Array.isArray(parsed)) return [];
      return parsed.filter(isRoute).slice(0, MAX_RECENT_ROUTES);
    } catch {
      return [];
    }
  }

  saveRecentRoute(route: Route): void {
    try {
      const existing = this.getRecentRoutes().filter((item) => item.id !== route.id);
      const updated = [route, ...existing].slice(0, MAX_RECENT_ROUTES);
      localStorage.setItem(RECENT_KEY, JSON.stringify(updated));
    } catch {
      return;
    }
  }

  removeRecentRoute(id: string): void {
    try {
      const updated = this.getRecentRoutes().filter((item) => item.id !== id);
      localStorage.setItem(RECENT_KEY, JSON.stringify(updated));
    } catch {
      // Silently fail if storage unavailable
    }
  }

  clearRecentRoutes(): void {
    try {
      localStorage.removeItem(RECENT_KEY);
    } catch {
      return;
    }
  }
}

export function getSearchHistory(): string[] {
  try {
    const raw = localStorage.getItem(SEARCH_HISTORY_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((item): item is string => typeof item === 'string' && item.trim().length > 0)
      .slice(0, MAX_SEARCH_HISTORY);
  } catch {
    return [];
  }
}

export function addSearchHistory(query: string): string[] {
  const trimmed = query.trim();
  if (trimmed.length < 2) return getSearchHistory();

  const history = getSearchHistory();
  const next = [
    trimmed,
    ...history.filter((item) => item.toLocaleLowerCase() !== trimmed.toLocaleLowerCase()),
  ].slice(0, MAX_SEARCH_HISTORY);

  try {
    localStorage.setItem(SEARCH_HISTORY_KEY, JSON.stringify(next));
  } catch {
    return history;
  }

  return next;
}

export function clearSearchHistory(): void {
  try {
    localStorage.removeItem(SEARCH_HISTORY_KEY);
  } catch {
    return;
  }
}

export const storageService = new StorageServiceImpl();