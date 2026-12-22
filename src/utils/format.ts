export type AppLocale = 'ru' | 'ky' | 'en';

const NUMBER_LOCALE: Record<AppLocale, string> = {
  ru: 'ru-RU',
  ky: 'ru-RU',
  en: 'en-US',
};

const DURATION_UNITS: Record<AppLocale, Record<'day' | 'hour' | 'minute' | 'second', string>> = {
  ru: { day: 'дн', hour: 'ч', minute: 'мин', second: 'сек' },
  ky: { day: 'күн', hour: 'саң', minute: 'мү', second: 'сек' },
  en: { day: 'day', hour: 'h', minute: 'min', second: 's' },
};

function resolveLocale(locale: string): AppLocale {
  if (locale === 'ky' || locale === 'en') return locale;
  return 'ru';
}

export function formatDistance(meters: number, locale: string): string {
  const value = resolveLocale(locale);
  const formatter = new Intl.NumberFormat(NUMBER_LOCALE[value], {
    maximumFractionDigits: 0,
  });

  if (meters >= 1000) {
    const kilometers = meters / 1000;
    const formatted = new Intl.NumberFormat(NUMBER_LOCALE[value], {
      maximumFractionDigits: kilometers >= 10 ? 0 : 1,
    }).format(kilometers);
    return `${formatted} ${value === 'en' ? 'km' : 'км'}`;
  }

  return `${formatter.format(meters)} ${value === 'en' ? 'm' : 'м'}`;
}

export function formatDuration(seconds: number, locale: string): string {
  const value = resolveLocale(locale);
  const units = DURATION_UNITS[value];
  const total = Math.max(0, Math.round(seconds));
  const days = Math.floor(total / 86400);
  const hours = Math.floor((total % 86400) / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  const remainder = total % 60;

  const parts: string[] = [];
  if (days > 0) parts.push(`${days} ${units.day}`);
  if (hours > 0) parts.push(`${hours} ${units.hour}`);
  if (minutes > 0) parts.push(`${minutes} ${units.minute}`);
  if (parts.length === 0) parts.push(`${remainder} ${units.second}`);

  return parts.join(' ');
}

export function formatDateTime(timestamp: number, locale: string): string {
  const value = resolveLocale(locale);
  return new Intl.DateTimeFormat(NUMBER_LOCALE[value], {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(timestamp));
}

export function calculateDistanceMeters(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const R = 6371000;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}