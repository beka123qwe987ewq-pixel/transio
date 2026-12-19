import { LanguageSelect, ThemeToggle } from '@/components';
import { useTranslation } from '@/locales';

export function ProfilePage({
  toggleTheme,
}: {
  toggleTheme: () => void;
}) {
  const { t, locale, changeLanguage } = useTranslation();

  return (
    <div className="page-content">
      <div className="header">
        <div className="header-text">
          <h1 className="title">{t('profile.title')}</h1>
        </div>
      </div>

      <div className="card settings-list">
        <div className="settings-header">
          <span className="settings-title">{t('profile.settings')}</span>
        </div>

        <LanguageSelect
          language={locale}
          onChange={(lang) => changeLanguage(lang as 'ru' | 'ky' | 'en')}
          options={[
            { code: 'ru', label: 'Русский' },
            { code: 'ky', label: 'Кыргызча' },
            { code: 'en', label: 'English' },
          ]}
        />

        <ThemeToggle onToggle={toggleTheme} />

        <div className="settings-divider" />

        <div className="about-row">
          <span className="settings-title">{t('profile.about')}</span>
          <span className="settings-value">
            {t('profile.version')}: {t('profile.appVersion')}
          </span>
        </div>
      </div>
    </div>
  );
}
