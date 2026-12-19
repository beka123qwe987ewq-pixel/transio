import { useEffect } from 'react';
import { useTheme } from '@/hooks';
import { TranslationProvider } from '@/locales';
import { Navigation } from '@/navigation';

function AppContent() {
  const { theme, toggleTheme } = useTheme();

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
  }, [theme]);

  return (
    <TranslationProvider>
      <Navigation theme={theme} toggleTheme={toggleTheme} />
    </TranslationProvider>
  );
}

export default function App() {
  return <AppContent />;
}