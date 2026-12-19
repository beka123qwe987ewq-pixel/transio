import { createContext, useContext } from 'react';
import type { Locale } from './dictionary';

export interface TranslationContextValue {
  locale: Locale;
  t: (key: string) => string;
  changeLanguage: (lang: Locale) => void;
  availableLocales: Locale[];
  localeLabels: Record<Locale, string>;
}

export const TranslationContext = createContext<TranslationContextValue | null>(null);

export function useTranslation(): TranslationContextValue {
  const ctx = useContext(TranslationContext);
  if (!ctx) {
    throw new Error('useTranslation must be used within a TranslationProvider');
  }
  return ctx;
}