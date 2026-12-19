import { LanguageSelect, ThemeToggle } from '@/components';
import { useTransitDataset } from '@/hooks';
import { useTranslation } from '@/locales';
import type { Theme } from '@/types';

interface ProfilePageProps {
  theme: Theme;
  toggleTheme: () => void;
}

export function ProfilePage({ theme, toggleTheme }: ProfilePageProps) {
  const { t, locale, changeLanguage } = useTranslation();
  const { status } = useTransitDataset();

  const transitLabel =
    status === 'available'
      ? t('transit.available')
      : status === 'empty'
        ? t('transit.empty')
        : status === 'error'
          ? t('transit.error')
          : t('transit.loading');

  return (
    <div className="page-content">
      <div className="header">
        <div className="header-text">
          <h1 className="title">{t('profile.title')}</h1>
        </div>
      </div>

      <div className="card settings-list">
        <div className="settings-header">{t('profile.settings')}</div>

        <LanguageSelect
          language={locale}
          onChange={(language) =>
            changeLanguage(language as 'ru' | 'ky' | 'en')
          }
          options={[
            { code: 'ru', label: 'Русский' },
            { code: 'ky', label: 'Кыргызча' },
            { code: 'en', label: 'English' },
          ]}
        />

        <ThemeToggle theme={theme} onToggle={toggleTheme} />

        <div className="settings-divider" />

        <div className="about-row">
          <span className="settings-title">{t('transit.title')}</span>
          <span className={`settings-value transit-status-text transit-status-text-${status}`}>
            {transitLabel}
          </span>
        </div>

        <div className="settings-divider" />

        <div className="settings-header">{t('profile.dataSources')}</div>

        <div className="about-row">
          <span className="settings-title">{t('profile.osm')}</span>
          <span className="settings-value">© contributors</span>
        </div>
        <div className="about-row">
          <span className="settings-title">{t('profile.photon')}</span>
          <span className="settings-value">komoot</span>
        </div>
        <div className="about-row">
          <span className="settings-title">{t('profile.brouter')}</span>
          <span className="settings-value">brouter.de</span>
        </div>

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