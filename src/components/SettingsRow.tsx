import { Moon, Sun } from 'lucide-react';
import { useTranslation } from '@/locales';
import type { Theme } from '@/types';

interface SettingsRowProps {
  titleKey: string;
  valueKey: string;
  onPress: () => void;
}

export function SettingsRow({ titleKey, valueKey, onPress }: SettingsRowProps) {
  const { t } = useTranslation();

  return (
    <button type="button" className="settings-row" onClick={onPress}>
      <span className="settings-title">{t(titleKey)}</span>
      <span className="settings-value">{t(valueKey)}</span>
    </button>
  );
}

interface ThemeToggleProps {
  theme: Theme;
  onToggle: () => void;
}

export function ThemeToggle({ theme, onToggle }: ThemeToggleProps) {
  const { t } = useTranslation();

  return (
    <button type="button" className="settings-row" onClick={onToggle}>
      <span className="settings-title">{t('profile.theme')}</span>
      <span className="settings-value">
        <span className={`theme-pill ${theme === 'dark' ? 'dark' : ''}`}>
          {theme === 'dark' ? (
            <Moon className="theme-icon" aria-hidden="true" />
          ) : (
            <Sun className="theme-icon" aria-hidden="true" />
          )}
          {theme === 'dark' ? t('profile.themeDark') : t('profile.themeLight')}
        </span>
      </span>
    </button>
  );
}

interface LanguageSelectProps {
  language: string;
  onChange: (lang: string) => void;
  options: { code: string; label: string }[];
}

export function LanguageSelect({ language, onChange, options }: LanguageSelectProps) {
  const { t } = useTranslation();

  return (
    <div className="settings-row language-select">
      <span className="settings-title">{t('profile.language')}</span>
      <select
        className="language-select-input"
        value={language}
        onChange={(event) => onChange(event.target.value)}
        aria-label={t('profile.language')}
      >
        {options.map((option) => (
          <option key={option.code} value={option.code}>
            {option.label}
          </option>
        ))}
      </select>
    </div>
  );
}