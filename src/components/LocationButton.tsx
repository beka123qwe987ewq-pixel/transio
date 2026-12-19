import { Target } from 'lucide-react';
import { useGeolocation } from '@/hooks';
import { useTranslation } from '@/locales';

interface LocationButtonProps {
  onLocate?: () => void;
  className?: string;
}

export function LocationButton({ onLocate, className }: LocationButtonProps) {
  const { t } = useTranslation();
  const { getCurrentPosition, loading } = useGeolocation();

  const handleClick = async () => {
    if (loading) return;
    await getCurrentPosition();
    onLocate?.();
  };

  return (
    <button
      type="button"
      className={`location-btn ${className ?? ''}`}
      onClick={handleClick}
      disabled={loading}
      aria-label={t('common.locate')}
    >
      <Target className="locate-icon" />
      <span className="locate-label">{t('common.locate')}</span>
    </button>
  );
}
