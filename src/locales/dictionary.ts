import ru from './ru.json';
import ky from './ky.json';
import en from './en.json';

export type Locale = 'ru' | 'ky' | 'en';

export const locales = {
  ru,
  ky,
  en,
} as const;

export const defaultLocale: Locale = 'ru';

export type LocaleKey = string;

export const localeLabels: Record<Locale, string> = {
  ru: 'Русский',
  ky: 'Кыргызча',
  en: 'English',
};

function resolvePath(dictionary: unknown, path: string): unknown {
  const parts = path.split('.');
  let current: unknown = dictionary;
  for (const part of parts) {
    if (current === null || current === undefined || typeof current !== 'object') {
      return undefined;
    }
    current = (current as Record<string, unknown>)[part];
  }
  return current;
}

export function getTranslation(locale: Locale, key: LocaleKey): string {
  const dictionary = locales[locale] as unknown as Record<string, unknown>;
  const value = resolvePath(dictionary, key);
  if (typeof value === 'string') {
    return value;
  }
  const fallback = resolvePath(locales[defaultLocale] as unknown as Record<string, unknown>, key);
  if (typeof fallback === 'string') {
    return fallback;
  }
  return key;
}
