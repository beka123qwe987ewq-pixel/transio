import { createContext, useContext, useState, useCallback, type ReactNode } from 'react';
import type { Locale } from './dictionary';
import {
  locales,
  defaultLocale,
  localeLabels,
  getTranslation,
} from './dictionary';

interface TranslationContextValue {
  locale: Locale;
  t: (key: string) => string;
  changeLanguage: (lang: Locale) => void;
  availableLocales: Locale[];
  localeLabels: Record<Locale, string>;
}

const TranslationContext = createContext<TranslationContextValue | null>(null);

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

export function useTranslation(): TranslationContextValue {
  const ctx = useContext(TranslationContext);
  if (!ctx) {
    throw new Error('useTranslation must be used within a TranslationProvider');
  }
  return ctx;
}
