import { Navigation, Route, Star } from 'lucide-react';
import { LanguageSelect, ThemeToggle } from '@/components';
import { useApp } from '@/context/AppContext';
import { useFavorites, useTransitDataset } from '@/hooks';
import { useTranslation } from '@/locales';
import type { Theme } from '@/types';

interface ProfilePageProps {
  theme: Theme;
  toggleTheme: () => void;
}

export function ProfilePage({ theme, toggleTheme }: ProfilePageProps) {
  const { t, locale, changeLanguage } = useTranslation();
  const { status } = useTransitDataset();
  const { favorites } = useFavorites();
  const { recentRoutes } = useApp();

  const transitLabel =
    status === 'available'
      ? t('transit.available')
      : status === 'empty'
        ? t('transit.empty')
        : status === 'error'
          ? t('transit.error')
          : t('transit.loading');

  return (
    <div className="page-content profile-page">
      <div className="header">
        <div className="header-text">
          <h1 className="title">{t('profile.title')}</h1>
        </div>
      </div>

      <section className="profile-hero card">
        <div className="profile-avatar">
          <Navigation aria-hidden="true" />
        </div>
        <div className="profile-hero-copy">
          <span className="profile-eyebrow">{t('profile.about')}</span>
          <h2 className="profile-name">TRANSIO</h2>
          <p className="profile-tagline">{t('app.tagline')}</p>
        </div>
        <span className="profile-version">{t('profile.appVersion')}</span>
      </section>

      <section className="profile-stats" aria-label={t('profile.settings')}>
        <div className="profile-stat">
          <Star className="profile-stat-icon" aria-hidden="true" />
          <span className="profile-stat-value">{favorites.length}</span>
          <span className="profile-stat-label">{t('profile.favorites')}</span>
        </div>
        <div className="profile-stat">
          <Route className="profile-stat-icon" aria-hidden="true" />
          <span className="profile-stat-value">{recentRoutes.length}</span>
          <span className="profile-stat-label">{t('profile.recentRoutes')}</span>
        </div>
      </section>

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

        <div className="settings-header">{t('profile.dataSources')}</div>

        <div className="about-row">
          <span className="settings-title">{t('transit.title')}</span>
          <span className={`settings-value transit-status-text transit-status-text-${status}`}>
            {transitLabel}
          </span>
        </div>
        <div className="about-row">
          <span className="settings-title">{t('profile.osm')}</span>
          <span className="settings-value">© OpenStreetMap contributors</span>
        </div>
        <div className="about-row">
          <span className="settings-title">{t('profile.openFreeMap')}</span>
          <span className="settings-value">tiles.openfreemap.org</span>
        </div>
        <div className="about-row">
          <span className="settings-title">{t('profile.mapTiles')}</span>
          <span className="settings-value">OpenMapTiles</span>
        </div>
        <div className="about-row">
          <span className="settings-title">{t('profile.photon')}</span>
          <span className="settings-value">Photon</span>
        </div>
        <div className="about-row">
          <span className="settings-title">{t('profile.brouter')}</span>
          <span className="settings-value">BRouter</span>
        </div>

        <div className="settings-divider" />

        <div className="settings-header">{t('profile.about')}</div>
        <div className="about-row">
          <span className="settings-title">{t('profile.version')}</span>
          <span className="settings-value">{t('profile.appVersion')}</span>
        </div>
      </div>
    </div>
  );
}