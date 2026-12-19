import { AppProvider, useApp } from '@/context/AppContext';
import { BottomNav } from '@/components';
import { FavoritesPage, MapPage, ProfilePage, RoutesPage } from '@/pages';
import type { Theme } from '@/types';

interface NavigationProps {
  theme: Theme;
  toggleTheme: () => void;
}

function NavigationContent({ theme, toggleTheme }: NavigationProps) {
  const { screen, setScreen } = useApp();

  const renderPage = () => {
    switch (screen) {
      case 'map':
        return <MapPage />;
      case 'routes':
        return <RoutesPage />;
      case 'favorites':
        return <FavoritesPage />;
      case 'profile':
        return <ProfilePage theme={theme} toggleTheme={toggleTheme} />;
      default:
        return <MapPage />;
    }
  };

  return (
    <div className="app">
      <main className="app-main">{renderPage()}</main>
      <BottomNav active={screen} onChange={setScreen} />
    </div>
  );
}

export function Navigation({ theme, toggleTheme }: NavigationProps) {
  return (
    <AppProvider>
      <NavigationContent theme={theme} toggleTheme={toggleTheme} />
    </AppProvider>
  );
}