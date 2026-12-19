import { Map, Route, Star, User } from 'lucide-react';
import type { Screen } from '@/types';
import { useTranslation } from '@/locales';

interface BottomNavProps {
  active: Screen;
  onChange: (screen: Screen) => void;
}

const NAV_ITEMS: {
  id: Screen;
  labelKey: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: 'map', labelKey: 'common.map', icon: Map },
  { id: 'routes', labelKey: 'common.routes', icon: Route },
  { id: 'favorites', labelKey: 'common.favorites', icon: Star },
  { id: 'profile', labelKey: 'common.profile', icon: User },
];

export function BottomNav({ active, onChange }: BottomNavProps) {
  const { t } = useTranslation();

  return (
    <nav className="bottom-nav">
      {NAV_ITEMS.map((item) => {
        const isActive = active === item.id;
        const Icon = item.icon;
        return (
          <button
            key={item.id}
            type="button"
            className={`nav-item ${isActive ? 'active' : ''}`}
            onClick={() => onChange(item.id)}
            aria-label={t(item.labelKey)}
            aria-current={isActive ? 'page' : undefined}
          >
            <Icon className={isActive ? 'nav-icon active' : 'nav-icon'} />
            <span className={`nav-label ${isActive ? 'active' : ''}`}>{t(item.labelKey)}</span>
          </button>
        );
      })}
    </nav>
  );
}