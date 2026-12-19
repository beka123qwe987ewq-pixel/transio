import { Search, MapPin } from 'lucide-react';
import { useTranslation } from '@/locales';

interface SearchBarProps {
  value: string;
  placeholderKey: string;
  onChange: (value: string) => void;
  onSubmit?: (value: string) => void;
  onLocate?: () => void;
}

export function SearchBar({
  value,
  placeholderKey,
  onChange,
  onSubmit,
  onLocate,
}: SearchBarProps) {
  const { t } = useTranslation();

  return (
    <div className="search-bar">
      <div className="search-input-wrapper">
        <Search className="search-icon" />
        <input
          type="text"
          className="search-input"
          placeholder={t(placeholderKey)}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onKeyPress={(e) => {
            if (e.key === 'Enter' && onSubmit) {
              onSubmit(value);
            }
          }}
          autoComplete="off"
          spellCheck={false}
        />
        {onLocate && (
          <button type="button" className="locate-btn" onClick={onLocate} aria-label={t('common.locate')}>
            <MapPin />
          </button>
        )}
      </div>
    </div>
  );
}
