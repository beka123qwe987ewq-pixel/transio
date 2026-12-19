import { useTranslation } from '@/locales';

interface MapPlaceholderProps {
  titleKey: string;
  subtitleKey: string;
  className?: string;
}

export function MapPlaceholder({ titleKey, subtitleKey, className }: MapPlaceholderProps) {
  const { t } = useTranslation();

  return (
    <div className={`map-placeholder ${className ?? ''}`} role="region" aria-label={t(titleKey)}>
      <div className="map-placeholder-content">
        <svg className="map-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
          <polyline points="22 12 18 12 15 21 9 3 6 12 2 12" />
          <path d="M2 12s5 6 7 6 7-6 7-6" />
        </svg>
        <p className="map-label">{t(titleKey)}</p>
        <p className="map-sub">{t(subtitleKey)}</p>
      </div>
    </div>
  );
}
