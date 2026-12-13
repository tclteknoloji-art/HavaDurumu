import { useCallback, useState } from 'react';
import {
  ArrowDown,
  ChevronDown,
  Download,
  Info,
  LocateFixed,
  Lock,
  MapPin,
  RefreshCw,
  Smartphone,
  WifiOff,
} from 'lucide-react';
import { AirQualityCard } from './components/AirQualityCard';
import {
  AtmosphericEffects,
  type EffectPreviewOverride,
} from './components/AtmosphericEffects';
import { DailyForecastList } from './components/DailyForecastList';
import { HeroWeatherCard } from './components/HeroWeatherCard';
import { HourlyForecastStrip } from './components/HourlyForecastStrip';
import { InstallAndWidgetSheet } from './components/InstallAndWidgetSheet';
import { LocationSheet } from './components/LocationSheet';
import { MethodologySheet } from './components/MethodologySheet';
import { OutdoorFeelsLikeCard } from './components/OutdoorFeelsLikeCard';
import { PwaInstallBanner } from './components/PwaInstallBanner';
import { RainTruthCard } from './components/RainTruthCard';
import { SmartActivitiesCard } from './components/SmartActivitiesCard';
import { useGeolocation } from './hooks/useGeolocation';
import { usePwaInstall } from './hooks/usePwaInstall';
import { useTouchGestures } from './hooks/useTouchGestures';
import { useWeather } from './hooks/useWeather';
import {
  loadActiveLocation,
  loadFavoriteLocations,
  saveActiveLocation,
  saveFavoriteLocations,
} from './services/storage';
import type { SavedLocation } from './types/weather';

interface AppProps {
  swUpdateReady?: boolean;
  onApplySwUpdate?: () => void;
}

const PREVIEW_LABELS: Record<Exclude<EffectPreviewOverride, 'auto'>, string> = {
  rain: 'Yağmur Damlacıkları',
  snow: 'Kar Yağışı',
  wind: 'Rüzgar Esintisi',
};

function formatUpdatedTime(iso: string, timeZone?: string): string {
  try {
    return new Date(iso).toLocaleTimeString('tr-TR', {
      hour: '2-digit',
      minute: '2-digit',
      ...(timeZone ? { timeZone } : {}),
    });
  } catch {
    return '--:--';
  }
}

export function App({ swUpdateReady = false, onApplySwUpdate }: AppProps) {
  const [activeLocation, setActiveLocation] = useState<SavedLocation>(() => loadActiveLocation());
  const [favorites, setFavorites] = useState<SavedLocation[]>(() => loadFavoriteLocations());
  const [locationSheetOpen, setLocationSheetOpen] = useState(false);
  const [methodologyOpen, setMethodologyOpen] = useState(false);
  const [installSheetState, setInstallSheetState] = useState<{
    open: boolean;
    tab: 'install' | 'widget';
  }>({ open: false, tab: 'install' });
  const [effectPreview, setEffectPreview] = useState<EffectPreviewOverride>('auto');

  const { weather, isLoading, isRefreshing, isOffline, error, refresh } =
    useWeather(activeLocation);
  const { status: geoStatus, errorMessage: geoError, locateUser } = useGeolocation();
  const { platform, isStandalone, canPromptNativeInstall, triggerNativeInstall } = usePwaInstall();

  const handleSelectLocation = useCallback((loc: SavedLocation) => {
    setActiveLocation(loc);
    saveActiveLocation(loc);
  }, []);

  const handleToggleFavorite = useCallback((loc: SavedLocation) => {
    setFavorites((prev) => {
      const exists = prev.some((f) => f.id === loc.id);
      const next = exists
        ? prev.length > 1
          ? prev.filter((f) => f.id !== loc.id)
          : prev
        : [loc, ...prev];
      saveFavoriteLocations(next);
      return next;
    });
  }, []);

  const handleGpsLocate = useCallback(async () => {
    const resolved = await locateUser();
    if (resolved) {
      handleSelectLocation(resolved);
      setLocationSheetOpen(false);
    }
  }, [locateUser, handleSelectLocation]);

  const handleJumpToRain = useCallback(() => {
    document.getElementById('rain-truth-section')?.scrollIntoView({ behavior: 'smooth' });
  }, []);

  // Swipe between saved favorite locations
  const activeFavIndex = favorites.findIndex((f) => f.id === activeLocation.id);
  const handleSwipeCity = useCallback(
    (delta: 1 | -1) => {
      if (favorites.length <= 1) return;
      const curIdx = favorites.findIndex((f) => f.id === activeLocation.id);
      const startIdx = curIdx >= 0 ? curIdx : 0;
      const nextIdx = (startIdx + delta + favorites.length) % favorites.length;
      handleSelectLocation(favorites[nextIdx]);
    },
    [favorites, activeLocation.id, handleSelectLocation]
  );

  const anyModalOpen = locationSheetOpen || methodologyOpen || installSheetState.open;
  const { pullDistance, isPullReady } = useTouchGestures({
    enabled: !anyModalOpen,
    canSwipeCities: favorites.length > 1,
    onPullRefresh: () => void refresh(true),
    onSwipeNextCity: () => handleSwipeCity(1),
    onSwipePrevCity: () => handleSwipeCity(-1),
  });

  const handleFooterInstallClick = useCallback(async () => {
    if (canPromptNativeInstall) {
      const accepted = await triggerNativeInstall();
      if (accepted) return;
    }
    setInstallSheetState({ open: true, tab: 'install' });
  }, [canPromptNativeInstall, triggerNativeInstall]);

  const installLinkLabel = isStandalone
    ? 'Ana Ekrana Eklendi'
    : platform === 'ios'
      ? 'Kısayol Ekle (iPhone)'
      : platform === 'android'
        ? 'Kısayol Ekle (Android)'
        : 'Ana Ekrana Ekle';

  const themeClass = `theme-${weather?.theme ?? 'day_clear'}`;

  return (
    <div className={`app-shell ${themeClass}`}>
      {/* Real-time Atmospheric Canvas (Rain droplets, Snowflakes, Wind breeze, Night stars) */}
      {weather && (
        <AtmosphericEffects
          icon={weather.current.icon}
          rainStatus={weather.rain.status}
          theme={weather.theme}
          windKmh={weather.current.windKmh}
          gustKmh={weather.current.gustKmh}
          previewMode={effectPreview}
        />
      )}

      {/* Sticky Safe-Area Top Utility Bar */}
      <header className="top-bar">
        <div className="top-bar-inner">
          <div className="top-bar-left">
            <button
              type="button"
              id="open-location-sheet-btn"
              className="location-trigger"
              onClick={() => setLocationSheetOpen(true)}
              aria-label={`Konum değiştir: ${activeLocation.name}, ${activeLocation.province}`}
            >
              {activeLocation.isCurrentGps ? (
                <LocateFixed size={17} color="#7DD3FC" style={{ flexShrink: 0 }} aria-hidden="true" />
              ) : (
                <MapPin size={17} color="#7DD3FC" style={{ flexShrink: 0 }} aria-hidden="true" />
              )}
              <span className="location-trigger-text">
                <span className="location-title">
                  {activeLocation.name}, {activeLocation.province}
                </span>
                {activeLocation.neighborhood && (
                  <span className="location-sub">{activeLocation.neighborhood}</span>
                )}
              </span>
              <ChevronDown size={17} style={{ flexShrink: 0, opacity: 0.8 }} aria-hidden="true" />
            </button>

            <span className="top-brand-signature" aria-label="Cevahir">
              <svg
                width="11"
                height="11"
                viewBox="0 0 16 16"
                fill="none"
                aria-hidden="true"
                className="top-brand-gem"
              >
                <path
                  d="M8 1.2L14 6.2L8 14.8L2 6.2L8 1.2Z"
                  stroke="#7DD3FC"
                  strokeWidth="1.5"
                  fill="rgba(125, 211, 252, 0.22)"
                />
                <path d="M2.6 6.2H13.4" stroke="#7DD3FC" strokeWidth="1.1" />
              </svg>
              <span>CEVAHİR</span>
            </span>
          </div>

          <div className="top-actions">
            <button
              type="button"
              id="refresh-weather-btn"
              className="icon-btn"
              onClick={() => void refresh(true)}
              aria-label="Hava durumunu yenile"
              disabled={isRefreshing || isLoading}
            >
              <RefreshCw
                size={18}
                className={isRefreshing || isLoading ? 'spin' : undefined}
                aria-hidden="true"
              />
            </button>
            <button
              type="button"
              id="open-methodology-btn"
              className="icon-btn"
              onClick={() => setMethodologyOpen(true)}
              aria-label="Kaynaklar, efektler ve doğrulama yöntemi"
            >
              <Info size={18} aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Compact Freshness & Offline Microline */}
        <div className="status-microline tabular" aria-live="polite">
          <span>
            {weather
              ? `Güncelleme: ${formatUpdatedTime(weather.fetchedAtIso, weather.timezone)}${
                  weather.isFromCache ? ' · Önbellek' : ' · Canlı'
                }`
              : 'Çoklu model & canlı radar yükleniyor...'}
          </span>
          {isOffline ? (
            <span className="status-badge-offline">
              <WifiOff size={13} aria-hidden="true" /> Çevrimdışı
            </span>
          ) : (
            <span>4 Model + Canlı Radar</span>
          )}
        </div>
      </header>

      {/* Pull-to-Refresh Indicator for iPhone Standalone PWA */}
      {pullDistance > 6 && (
        <div
          className="ptr-indicator"
          style={{ height: `${Math.min(54, pullDistance)}px`, opacity: Math.min(1, pullDistance / 45) }}
          aria-live="polite"
        >
          <ArrowDown
            size={15}
            style={{
              transform: isPullReady ? 'rotate(180deg)' : 'rotate(0deg)',
              transition: 'transform 160ms ease',
            }}
            aria-hidden="true"
          />
          <span>{isPullReady ? 'Yenilemek için bırakın' : 'Yenilemek için aşağı çekin'}</span>
        </div>
      )}

      <main className="main-content">
        {/* Active Effect Preview Indicator (only shown when testing an effect) */}
        {effectPreview !== 'auto' && (
          <div className="effect-preview-banner" role="status">
            <span>
              Efekt önizleme: <strong>{PREVIEW_LABELS[effectPreview]}</strong>
            </span>
            <button
              type="button"
              className="mini-action-btn"
              onClick={() => setEffectPreview('auto')}
            >
              Gerçeğe Dön
            </button>
          </div>
        )}

        {/* Non-intrusive SW Update Toast */}
        {swUpdateReady && onApplySwUpdate && (
          <div className="a2hs-banner" role="status">
            <span className="a2hs-text">
              <strong>Yeni sürüm hazır.</strong> Güncel sürümü yüklemek için dokunun.
            </span>
            <button type="button" className="primary-pill-btn" onClick={onApplySwUpdate}>
              Güncelle
            </button>
          </div>
        )}

        {/* Non-blocking warning when showing stale cache after network hiccup */}
        {error && weather && (
          <div className="geo-error-box" role="status" aria-live="polite">
            {error}
          </div>
        )}

        {/* Loading Skeleton on Cold Empty Start */}
        {isLoading && !weather && (
          <div className="skeleton-stack" aria-label="Hava durumu yükleniyor">
            <div className="skeleton-box" style={{ height: 260 }} />
            <div className="skeleton-box" style={{ height: 220 }} />
            <div className="skeleton-box" style={{ height: 140 }} />
          </div>
        )}

        {/* Hard Error State (only when neither network nor cache has data) */}
        {!isLoading && !weather && error && (
          <section className="glass-card error-card" role="alert">
            <WifiOff size={32} color="#FDE68A" aria-hidden="true" />
            <h1 style={{ margin: 0, fontSize: '1.15rem' }}>Hava Durumu Alınamadı</h1>
            <p style={{ margin: 0, fontSize: '0.9rem', color: 'var(--text-secondary)' }}>{error}</p>
            <button
              type="button"
              className="primary-pill-btn"
              onClick={() => void refresh(true)}
            >
              Tekrar Dene
            </button>
          </section>
        )}

        {/* Primary Weather Content */}
        {weather && (
          <>
            <HeroWeatherCard weather={weather} onJumpToRain={handleJumpToRain} />

            {/* Favorite Cities Swipe Indicator Dots */}
            {favorites.length > 1 && (
              <nav className="city-dots-bar" aria-label="Favori konumlar arası hızlı geçiş">
                {favorites.map((fav, idx) => (
                  <button
                    key={fav.id}
                    type="button"
                    className={`city-dot-btn ${idx === activeFavIndex ? 'is-active' : ''}`}
                    onClick={() => handleSelectLocation(fav)}
                    aria-label={`${fav.name}, ${fav.province} konumuna geç`}
                    aria-current={idx === activeFavIndex ? 'true' : undefined}
                  >
                    <span className="city-dot" />
                  </button>
                ))}
              </nav>
            )}

            <div className="cards-grid">
              <RainTruthCard weather={weather} />
              <OutdoorFeelsLikeCard weather={weather} />
              <HourlyForecastStrip hourly={weather.hourly} />
              <SmartActivitiesCard activities={weather.activities ?? []} />
              <AirQualityCard airQuality={weather.airQuality ?? null} />
              <DailyForecastList
                daily={weather.daily}
                currentTempC={weather.current.airTempC}
              />
            </div>

            <PwaInstallBanner />
          </>
        )}

        <footer className="app-footer">
          {/* Compact Platform-Aware Bottom Shortcut & Lock Screen Widget Links */}
          <div className="footer-shortcuts">
            <button
              type="button"
              id="footer-install-shortcut-btn"
              className="footer-shortcut-btn"
              onClick={() => void handleFooterInstallClick()}
            >
              {canPromptNativeInstall ? (
                <Download size={13} aria-hidden="true" />
              ) : (
                <Smartphone size={13} aria-hidden="true" />
              )}
              <span>{installLinkLabel}</span>
            </button>

            <button
              type="button"
              id="footer-widget-guide-btn"
              className="footer-shortcut-btn"
              onClick={() => setInstallSheetState({ open: true, tab: 'widget' })}
            >
              <Lock size={13} aria-hidden="true" />
              <span>Kilit Ekranı Widget’ı</span>
            </button>
          </div>

          <div>
            Hava &amp; AQI verileri{' '}
            <a href="https://open-meteo.com/" target="_blank" rel="noopener noreferrer">
              Open-Meteo (CC BY 4.0)
            </a>{' '}
            · Canlı radar{' '}
            <a href="https://www.rainviewer.com/" target="_blank" rel="noopener noreferrer">
              RainViewer
            </a>
          </div>
          <div>
            <button
              type="button"
              onClick={() => setMethodologyOpen(true)}
              style={{
                background: 'none',
                border: 'none',
                color: 'var(--accent-rain)',
                textDecoration: 'underline',
                cursor: 'pointer',
                fontSize: 'inherit',
                minHeight: 32,
                padding: '4px 8px',
              }}
            >
              Kaynak, Efektler &amp; Yöntem (7 Uygulama İncelemesi)
            </button>
          </div>
        </footer>
      </main>

      {/* Portal-mounted Sheets (outside any backdrop-filter container!) */}
      <LocationSheet
        isOpen={locationSheetOpen}
        onClose={() => setLocationSheetOpen(false)}
        activeLocation={activeLocation}
        favorites={favorites}
        onSelectLocation={handleSelectLocation}
        onToggleFavorite={handleToggleFavorite}
        onRequestGps={handleGpsLocate}
        geoStatus={geoStatus}
        geoError={geoError}
      />

      <MethodologySheet
        isOpen={methodologyOpen}
        onClose={() => setMethodologyOpen(false)}
        weather={weather}
        effectPreview={effectPreview}
        onChangeEffectPreview={setEffectPreview}
      />

      <InstallAndWidgetSheet
        isOpen={installSheetState.open}
        initialTab={installSheetState.tab}
        onClose={() => setInstallSheetState((s) => ({ ...s, open: false }))}
        platform={platform}
        isStandalone={isStandalone}
        canPromptNativeInstall={canPromptNativeInstall}
        onTriggerNativeInstall={triggerNativeInstall}
        activeLocation={activeLocation}
      />
    </div>
  );
}

export default App;
