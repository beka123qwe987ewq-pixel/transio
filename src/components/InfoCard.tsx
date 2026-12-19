import { Info } from 'lucide-react';
import { useTranslation } from '@/locales';

interface InfoCardProps {
  titleKey: string;
  textKey: string;
}

export function InfoCard({ titleKey, textKey }: InfoCardProps) {
  const { t } = useTranslation();

  return (
    <div className="info-card">
      <div className="info-header">
        <Info className="info-icon" />
        <span className="info-title">{t(titleKey)}</span>
      </div>
      <p className="info-text">{t(textKey)}</p>
      <div className="info-divider" />
    </div>
  );
}
