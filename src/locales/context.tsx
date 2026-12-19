import { useState, useCallback, type ReactNode } from 'react';
import type { Locale } from './dictionary';
import { locales, defaultLocale, localeLabels, getTranslation } from './dictionary';
import { TranslationContext, type TranslationContextValue } from './TranslationContext';

export function TranslationProvider({ children }: { children: ReactNode }) {
  const [locale, setLocale] = useState<Locale>(defaultLocale);

  const t = useCallback(
    (key: string): string => {
      return getTranslation(locale, key);
    },
    [locale]
  );

  const changeLanguage = (newLocale: Locale) => {
    setLocale(newLocale);
  };

  const value: TranslationContextValue = {
    locale,
    t,
    changeLanguage,
    availableLocales: Object.keys(locales) as Locale[],
    localeLabels,
  };

  return (
    <TranslationContext.Provider value={value}>
      {children}
    </TranslationContext.Provider>
  );
}