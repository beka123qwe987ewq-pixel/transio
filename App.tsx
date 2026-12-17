import { useCallback, useEffect, useMemo, useState } from 'react';
import type { Map as MapLibreMap } from 'maplibre-gl';
import MapView from './components/MapView';
import { CITIES } from './data/cities';
import { t } from './data/i18n';
import { fetchStops } from './services/osm';
import type { CityId, Language, TabId, Theme, TransitStop } from './types';

const languageKey = 'transio-language';
const themeKey = 'transio-theme';
const savedKey = 'transio-saved-stops';

function readSaved(): string[] {
  try { return JSON.parse(localStorage.getItem(savedKey) || '[]') as string[]; }
  catch { return []; }
}

export default function App() {
  const [cityId, setCityId] = useState<CityId>('bishkek');
  const city = CITIES.find(item => item.id === cityId)!;
  const [language, setLanguage] = useState<Language>((localStorage.getItem(languageKey) as Language) || 'ru');
  const [theme, setTheme] = useState<Theme>((localStorage.getItem(themeKey) as Theme) || 'light');
  const [tab, setTab] = useState<TabId>('map');
  const [stops, setStops] = useState<TransitStop[]>([]);
  const [selectedStop, setSelectedStop] = useState<TransitStop | null>(null);
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [saved, setSaved] = useState<string[]>(readSaved);
  const [map, setMap] = useState<MapLibreMap | null>(null);
  const [locationMessage, setLocationMessage] = useState('');

  const tr = (key: Parameters<typeof t>[1]) => t(language, key);

  useEffect(() => {
    localStorage.setItem(languageKey, language);
  }, [language]);

  useEffect(() => {
    localStorage.setItem(themeKey, theme);
    document.documentElement.dataset.theme = theme;
  }, [theme]);

  useEffect(() => {
    localStorage.setItem(savedKey, JSON.stringify(saved));
  }, [saved]);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError('');
    setStops([]);
    setSelectedStop(null);
    fetchStops(city.bbox, controller.signal)
      .then(setStops)
      .catch(() => { if (!controller.signal.aborted) setError(tr('dataError')); })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [cityId]);

  const filteredStops = useMemo(() => {
    const normalized = query.trim().toLocaleLowerCase();
    if (!normalized) return stops;
    return stops.filter(stop => stop.name.toLocaleLowerCase().includes(normalized));
  }, [stops, query]);

  const savedStops = useMemo(() => stops.filter(stop => saved.includes(stop.id)), [stops, saved]);

  const locate = useCallback(() => {
    if (!navigator.geolocation) {
      setLocationMessage('Геолокация недоступна на этом устройстве.');
      return;
    }
    navigator.geolocation.getCurrentPosition(
      position => {
        const center: [number, number] = [position.coords.longitude, position.coords.latitude];
        map?.flyTo({ center, zoom: 16, duration: 900 });
        setLocationMessage('');
      },
      () => setLocationMessage(tr('permission')),
      { enableHighAccuracy: true, timeout: 12000, maximumAge: 30000 }
    );
  }, [map, language]);

  const toggleSaved = (stop: TransitStop) => {
    setSaved(current => current.includes(stop.id)
      ? current.filter(id => id !== stop.id)
      : [...current, stop.id]);
  };

  const navItems: { id: TabId; icon: string; label: string }[] = [
    { id: 'map', icon: '⌖', label: tr('map') },
    { id: 'routes', icon: '⇄', label: tr('routes') },
    { id: 'stops', icon: '◉', label: tr('stops') },
    { id: 'saved', icon: '♡', label: tr('saved') },
    { id: 'settings', icon: '⚙', label: tr('settings') }
  ];

  return (
    <main className="app-shell">
      <header className="topbar">
        <div className="brand"><span className="brand-mark">T</span><span>TRANSIO</span></div>
        <select aria-label={tr('city')} value={cityId} onChange={event => setCityId(event.target.value as CityId)}>
          {CITIES.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}
        </select>
      </header>

      <section className={`map-stage ${tab === 'map' ? '' : 'map-stage-hidden'}`}>
        <MapView
          center={city.center}
          zoom={city.zoom}
          stops={stops}
          selectedStop={selectedStop}
          onSelectStop={setSelectedStop}
          onMapReady={setMap}
        />
        <div className="map-search">
          <span>⌕</span>
          <input value={query} onChange={event => setQuery(event.target.value)} placeholder={tr('search')} />
          {query && <button className="clear-btn" onClick={() => setQuery('')}>×</button>}
        </div>
        <button className="locate-btn" aria-label={tr('locate')} onClick={locate}>◎</button>
        <div className="map-status">
          {loading ? tr('loading') : error || `${stops.length} ${tr('loaded')}`}
        </div>
        {locationMessage && <div className="toast">{locationMessage}</div>}
        {selectedStop && (
          <div className="stop-card">
            <button className="card-close" onClick={() => setSelectedStop(null)}>×</button>
            <div className="eyebrow">{tr('stop')}</div>
            <strong>{selectedStop.name}</strong>
            <small>{selectedStop.source} · {selectedStop.id}</small>
            <button className="primary-btn" onClick={() => toggleSaved(selectedStop)}>
              {saved.includes(selectedStop.id) ? tr('remove') : tr('save')}
            </button>
          </div>
        )}
      </section>

      <section className="content-panel">
        {tab === 'routes' && (
          <div className="panel-inner">
            <h1>{tr('routesTitle')}</h1>
            <div className="route-fields">
              <input placeholder={tr('from')} />
              <input placeholder={tr('to')} />
            </div>
            <div className="notice"><strong>TRANSIO</strong><p>{tr('routeInfo')}</p></div>
            <p className="muted">{tr('chooseStop')}</p>
          </div>
        )}
        {tab === 'stops' && (
          <div className="panel-inner">
            <h1>{tr('nearby')}</h1>
            <input className="wide-input" value={query} onChange={event => setQuery(event.target.value)} placeholder={tr('search')} />
            <div className="stop-list">
              {filteredStops.slice(0, 100).map(stop => (
                <button className="stop-row" key={stop.id} onClick={() => { setSelectedStop(stop); setTab('map'); }}>
                  <span className="stop-dot" />
                  <span><strong>{stop.name}</strong><small>{stop.kind} · {stop.source}</small></span>
                  <span>›</span>
                </button>
              ))}
              {!loading && filteredStops.length === 0 && <p className="muted">{tr('noStops')}</p>}
            </div>
          </div>
        )}
        {tab === 'saved' && (
          <div className="panel-inner">
            <h1>{tr('saved')}</h1>
            {savedStops.length === 0 ? <p className="muted">{tr('savedEmpty')}</p> : (
              <div className="stop-list">
                {savedStops.map(stop => (
                  <button className="stop-row" key={stop.id} onClick={() => { setSelectedStop(stop); setTab('map'); }}>
                    <span className="stop-dot" /><span><strong>{stop.name}</strong><small>{stop.source}</small></span><span>›</span>
                  </button>
                ))}
              </div>
            )}
          </div>
        )}
        {tab === 'settings' && (
          <div className="panel-inner">
            <h1>{tr('settings')}</h1>
            <label className="setting-row"><span>{tr('language')}</span>
              <select value={language} onChange={event => setLanguage(event.target.value as Language)}>
                <option value="ru">Русский</option><option value="ky">Кыргызча</option><option value="en">English</option>
              </select>
            </label>
            <label className="setting-row"><span>{tr('theme')}</span>
              <select value={theme} onChange={event => setTheme(event.target.value as Theme)}>
                <option value="light">{tr('light')}</option><option value="dark">{tr('dark')}</option>
              </select>
            </label>
            <p className="muted">{tr('source')}</p>
            <p className="muted">{tr('demo')}</p>
            <p className="version">TRANSIO 0.1.0 · Android</p>
          </div>
        )}
      </section>

      <nav className="bottom-nav">
        {navItems.map(item => (
          <button key={item.id} className={tab === item.id ? 'nav-item active' : 'nav-item'} onClick={() => setTab(item.id)}>
            <span className="nav-icon">{item.icon}</span><span>{item.label}</span>
          </button>
        ))}
      </nav>
    </main>
  );
}
