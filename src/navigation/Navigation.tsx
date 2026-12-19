import { useState } from 'react';
import { useTheme } from '@/hooks';
import { BottomNav } from '@/components';
import {
  Home,
  MapPage,
  RoutesPage,
  FavoritesPage,
  ProfilePage,
} from '@/pages';
import type { Screen } from '@/types';

export function Navigation() {
  const [active, setActive] = useState<Screen>('home');
  const { toggleTheme } = useTheme();

  const renderPage = () => {
    switch (active) {
      case 'home':
        return <Home onChangeScreen={setActive} />;
      case 'map':
        return <MapPage />;
      case 'routes':
        return <RoutesPage />;
      case 'favorites':
        return <FavoritesPage />;
      case 'profile':
        return <ProfilePage toggleTheme={toggleTheme} />;
      default:
        return <Home onChangeScreen={setActive} />;
    }
  };

  return (
    <div className="app">
      <main className="app-main">
        {renderPage()}
      </main>
      <BottomNav active={active} onChange={setActive} />
    </div>
  );
}
