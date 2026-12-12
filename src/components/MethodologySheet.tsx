import { useEffect } from 'react';
import { createPortal } from 'react-dom';
import {
  CloudRain,
  ShieldCheck,
  Snowflake,
  Sparkles,
  Thermometer,
  Wind,
  X,
} from 'lucide-react';
import type { WeatherViewModel } from '../types/weather';
import type { EffectPreviewOverride } from './AtmosphericEffects';

interface MethodologySheetProps {
  isOpen: boolean;
  onClose: () => void;
  weather: WeatherViewModel | null;
  effectPreview: EffectPreviewOverride;
  onChangeEffectPreview: (mode: EffectPreviewOverride) => void;
}

export function MethodologySheet({
  isOpen,
  onClose,
  weather,
  effectPreview,
  onChangeEffectPreview,
}: MethodologySheetProps) {
  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const choosePreview = (mode: EffectPreviewOverride) => {
    onChangeEffectPreview(mode);
    onClose();
  };

  return createPortal(
    <div
      className="sheet-backdrop"
      role="presentation"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className="sheet-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="methodology-sheet-title"
      >
        <div className="sheet-header">
          <h2 id="methodology-sheet-title" className="sheet-title">
            Kaynak, Efektler & Doğrulama
          </h2>
          <button
            type="button"
            className="icon-btn"
            onClick={onClose}
            aria-label="Yöntem penceresini kapat"
          >
            <X size={20} aria-hidden="true" />
          </button>
        </div>

        <div className="sheet-body" style={{ fontSize: '0.86rem', lineHeight: 1.55 }}>
          <div>
            <h3 className="card-kicker" style={{ marginBottom: 8, color: 'var(--accent-rain)' }}>
              <Sparkles size={14} aria-hidden="true" /> Atmosfer Efektleri (Canlı Önizleme)
            </h3>
            <p style={{ margin: '0 0 8px', color: 'var(--text-secondary)', fontSize: '0.8rem' }}>
              Efektler normalde gerçek hava durumuna göre otomatik çalışır. Aşağıdan yağmur, kar ve
              rüzgar animasyonlarını anında test edebilirsiniz:
            </p>
            <div className="effect-chip-group">
              <button
                type="button"
                className={`effect-chip-btn ${effectPreview === 'auto' ? 'is-active' : ''}`}
                onClick={() => choosePreview('auto')}
              >
                <Sparkles size={16} aria-hidden="true" />
                <span>Gerçek</span>
              </button>
              <button
                type="button"
                id="preview-effect-rain"
                className={`effect-chip-btn ${effectPreview === 'rain' ? 'is-active' : ''}`}
                onClick={() => choosePreview('rain')}
              >
                <CloudRain size={16} aria-hidden="true" />
                <span>Yağmur</span>
              </button>
              <button
                type="button"
                id="preview-effect-snow"
                className={`effect-chip-btn ${effectPreview === 'snow' ? 'is-active' : ''}`}
                onClick={() => choosePreview('snow')}
              >
                <Snowflake size={16} aria-hidden="true" />
                <span>Kar</span>
              </button>
              <button
                type="button"
                id="preview-effect-wind"
                className={`effect-chip-btn ${effectPreview === 'wind' ? 'is-active' : ''}`}
                onClick={() => choosePreview('wind')}
              >
                <Wind size={16} aria-hidden="true" />
                <span>Rüzgar</span>
              </button>
            </div>
          </div>
          <div>
            <h3
              className="card-kicker"
              style={{ marginBottom: 6, color: 'var(--badge-dry-text)' }}
            >
              <ShieldCheck size={14} aria-hidden="true" /> Apple Hava Durumu Neden Avcılar’da Yanılır?
            </h3>
            <p style={{ margin: 0, color: 'var(--text-secondary)' }}>
              Apple’ın dakika bazlı radar tahmini Türkiye’de desteklenmez ve MGM istasyonları
              sisteminde yer almaz. Karadeniz kıyısındaki yerel yağışlar kaba ızgara yayılmasıyla
              Marmara kıyısındaki <strong>Avcılar</strong>’a “yağmurlu” olarak yansır.
            </p>
            <p style={{ margin: '8px 0 0', color: 'var(--text-secondary)' }}>
              <strong>HavaDurumu</strong> bunu 2 katmanla çözer: (1) <strong>RainViewer canlı radar</strong>{' '}
              üzerinde tam konumunuzun (~1 km/px) yankısını ölçer, (2) <strong>DWD ICON-EU (7 km)</strong>,{' '}
              <strong>ECMWF IFS</strong>, <strong>NOAA GFS</strong> ve <strong>ARPEGE (10 km)</strong>{' '}
              modellerini oylayarak <code>&lt;0,2 mm/sa</code> eser nem ve kuru alt atmosfer (virga)
              yanlış alarmlarını eler.
            </p>
          </div>

          <div>
            <h3 className="card-kicker" style={{ marginBottom: 6, color: 'var(--accent-sun)' }}>
              <Thermometer size={14} aria-hidden="true" /> Dışarıda Hissedilen Sıcaklık (Güneşte & Gölgede)
            </h3>
            <p style={{ margin: 0, color: 'var(--text-secondary)' }}>
              MGM çoğu zaman termometre sıcaklığını aynen gösterir, Apple ise 10–26°C aralığında
              rüzgar ve güneşi zayıf yansıtır. Uygulamamız <strong>Steadman (1984/1994)</strong> ve{' '}
              <strong>ECMWF thermofeel</strong> fizik denklemleriyle anlık rüzgar + hamle, bağıl nem
              ve doğrudan/yayınık güneş ışınımını hesaplayarak <strong>Güneşte</strong> ve{' '}
              <strong>Gölgede</strong> gerçek dış mekan hissini ayrı ayrı sunar.
            </p>
          </div>

          <div>
            <h3 className="card-kicker" style={{ marginBottom: 6, color: 'var(--accent-rain)' }}>
              <Sparkles size={14} aria-hidden="true" /> İncelenen 7 Uygulamanın Güçlü Yönleri
            </h3>
            <ul style={{ margin: 0, paddingLeft: 18, color: 'var(--text-secondary)' }}>
              <li>
                <strong>Apple Weather:</strong> Temiz iOS hiyerarşisi ve atmosferik görsel sakinlik.
              </li>
              <li>
                <strong>AccuWeather:</strong> Güneşte &amp; Gölgede hissedilen sıcaklık ayrımı (reklamsız!).
              </li>
              <li>
                <strong>Windy:</strong> Şeffaf çoklu model (ICON-EU / ECMWF / GFS / ARPEGE) karşılaştırması.
              </li>
              <li>
                <strong>Yr.no &amp; Foreca:</strong> Yağış olasılığı (%) ile beklenen miktarı (mm) ayıran dürüst grafikler.
              </li>
              <li>
                <strong>MGM:</strong> Yerel Türk rüzgar adları (Poyraz, Lodos, Karayel) ve yüksek riskte resmi radar bağlantısı.
              </li>
            </ul>
          </div>

          <div
            style={{
              padding: '10px 12px',
              borderRadius: 12,
              background: 'rgba(255,255,255,0.06)',
              border: '1px solid rgba(255,255,255,0.1)',
              fontSize: '0.78rem',
              color: 'var(--text-muted)',
            }}
          >
            <div>
              <strong>Gizlilik:</strong> GPS koordinatlarınız yalnızca anlık hava/radar sorgusu için
              tarayıcınızdan doğrudan iletilir; sunucuda saklanmaz veya reklam amaçlı paylaşılmaz.
            </div>
            <div style={{ marginTop: 6 }}>
              <strong>Veri Atıfları (CC BY 4.0):</strong> Hava modelleri{' '}
              <a
                href="https://open-meteo.com/"
                target="_blank"
                rel="noopener noreferrer"
                style={{ color: 'var(--accent-rain)' }}
              >
                Open-Meteo.com
              </a>{' '}
              (DWD ICON-EU, ECMWF IFS, NOAA GFS, Météo-France ARPEGE), canlı yağış radarı{' '}
              <a
                href="https://www.rainviewer.com/"
                target="_blank"
                rel="noopener noreferrer"
                style={{ color: 'var(--accent-rain)' }}
              >
                RainViewer
              </a>
              , konum çözümleme OpenStreetMap Nominatim.
            </div>
            {weather && (
              <div style={{ marginTop: 6 }} className="tabular">
                <strong>Son veri zamanı:</strong>{' '}
                {new Date(weather.fetchedAtIso).toLocaleTimeString('tr-TR', {
                  hour: '2-digit',
                  minute: '2-digit',
                })}{' '}
                · Saat dilimi: {weather.timezone}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
}
