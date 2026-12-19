import { useTranslation } from '@/locales';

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
  onToggle: () => void;
}

export function ThemeToggle({ onToggle }: ThemeToggleProps) {
  const { t } = useTranslation();

  return (
    <button type="button" className="settings-row" onClick={onToggle}>
      <span className="settings-title">{t('profile.theme')}</span>
      <span className="settings-value">{t('profile.themeLight')}</span>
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
        onChange={(e) => onChange(e.target.value)}
      >
        {options.map((opt) => (
          <option key={opt.code} value={opt.code}>
            {opt.label}
          </option>
        ))}
      </select>
    </div>
  );
}
