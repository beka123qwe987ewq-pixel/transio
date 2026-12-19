import { Bus, Navigation, Landmark, Building } from 'lucide-react';
import { useTranslation } from '@/locales';

interface QuickAccessItem {
  id: string;
  labelKey: string;
  icon: React.ComponentType<{ className?: string }>;
}

const QUICK_ACCESS: QuickAccessItem[] = [
  { id: 'roads', labelKey: 'home.roads', icon: Navigation },
  { id: 'transport', labelKey: 'home.transport', icon: Bus },
  { id: 'stops', labelKey: 'common.favorites', icon: Landmark },
  { id: 'places', labelKey: 'home.infoTitle', icon: Building },
];

interface QuickAccessGridProps {
  onItemPress: (id: string) => void;
  sectionTitleKey: string;
}

export function QuickAccessGrid({ onItemPress, sectionTitleKey }: QuickAccessGridProps) {
  const { t } = useTranslation();

  return (
    <div className="quick-access-grid">
      <p className="section-title">{t(sectionTitleKey)}</p>
      <div className="grid">
        {QUICK_ACCESS.map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.id}
              type="button"
              className="quick-item"
              onClick={() => onItemPress(item.id)}
              aria-label={t(item.labelKey)}
            >
              <Icon className="quick-icon" />
              <span className="quick-label">{t(item.labelKey)}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
