import { useEffect } from 'react';
import { TranslationProvider } from '@/locales';
import { Navigation } from '@/navigation';
import { useTheme } from '@/hooks';

function ThemeInitializer() {
  const { theme } = useTheme();

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
  }, [theme]);

  return null;
}

export default function App() {
  return (
    <TranslationProvider>
      <ThemeInitializer />
      <Navigation />
    </TranslationProvider>
  );
}
