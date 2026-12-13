import { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { Check, Copy, Download, Lock, Smartphone, X } from 'lucide-react';
import type { DevicePlatform } from '../hooks/usePwaInstall';
import type { SavedLocation } from '../types/weather';

interface InstallAndWidgetSheetProps {
  isOpen: boolean;
  initialTab: 'install' | 'widget';
  onClose: () => void;
  platform: DevicePlatform;
  isStandalone: boolean;
  canPromptNativeInstall: boolean;
  onTriggerNativeInstall: () => Promise<boolean>;
  activeLocation: SavedLocation;
}

function buildIosScriptableCode(loc: SavedLocation): string {
  const safeName = loc.name.replace(/["\\]/g, '');
  const lat = loc.lat.toFixed(4);
  const lon = loc.lon.toFixed(4);

  return `// Cevahir HavaDurumu — iPhone Kilit & Ana Ekran Widget'ı (Scriptable)
// Konum: ${safeName} (${lat}, ${lon})
const LAT = ${lat};
const LON = ${lon};
const CITY = "${safeName}";
const APP_URL = "https://tclteknoloji-art.github.io/HavaDurumu/";

const url = \`https://api.open-meteo.com/v1/forecast?latitude=\${LAT}&longitude=\${LON}&current=temperature_2m,relative_humidity_2m,wind_speed_10m,wind_gusts_10m,precipitation,direct_radiation,diffuse_radiation,is_day&hourly=precipitation_probability&forecast_days=1&timezone=auto\`;
const req = new Request(url);
const data = await req.loadJSON();
const c = data.current;

// Steadman Dışarıda Hissedilen Sıcaklık (Gölge/Güneş + Hamle)
const Ta = c.temperature_2m;
const RH = c.relative_humidity_2m;
const v10 = c.wind_speed_10m / 3.6;
const vG = Math.max(v10, (c.wind_gusts_10m || c.wind_speed_10m) / 3.6);
const vEff = v10 + Math.min(4, 0.25 * Math.max(0, vG - v10));
const e = (RH / 100) * 6.105 * Math.exp((17.27 * Ta) / (237.7 + Ta));
let shade = Ta + 0.33 * e - 0.70 * vEff - 4.0;
if (Ta <= 5 && vEff * 3.6 >= 4.8) {
  const V = vEff * 3.6;
  const wc = 13.12 + 0.6215 * Ta - 11.37 * Math.pow(V, 0.16) + 0.3965 * Ta * Math.pow(V, 0.16);
  const w = Math.min(1, (5 - Ta) / 5);
  shade = Math.min(shade, (1 - w) * shade + w * wc);
}
const dir = c.direct_radiation || 0;
const diff = c.diffuse_radiation || 0;
let feels = shade;
if (c.is_day === 1 && dir + diff > 5) {
  const Q = Math.min(140, 0.7 * (0.2 * dir + 0.25 * diff + 0.08 * (dir + diff)));
  const sun = Math.max(shade, Ta + 0.348 * e - 0.7 * vEff + (0.7 * Q) / (vEff + 10) - 4.25);
  feels = shade + Math.min(1, dir / 400) * (sun - shade);
}
const feelsR = Math.round(feels);
const airR = Math.round(Ta);
const isRaining = (c.precipitation || 0) >= 0.2;
const rainTxt = isRaining ? "Yağış Var" : "Kuru";

const w = new ListWidget();
w.url = APP_URL;

if (config.widgetFamily === "accessoryCircular") {
  const t = w.addText(\`\${feelsR}°\`);
  t.font = Font.boldSystemFont(22);
  t.centerAlignText();
  const s = w.addText(isRaining ? "🌧" : "☀");
  s.font = Font.systemFont(12);
  s.centerAlignText();
} else if (config.widgetFamily === "accessoryInline") {
  w.addText(\`◆ \${CITY} His \${feelsR}° · \${rainTxt}\`);
} else if (config.widgetFamily === "accessoryRectangular") {
  const h = w.addText(\`◆ CEVAHİR · \${CITY}\`);
  h.font = Font.boldSystemFont(10);
  h.textOpacity = 0.85;
  const m = w.addText(\`Hissedilen \${feelsR}° (Hava \${airR}°)\`);
  m.font = Font.boldSystemFont(13);
  const f = w.addText(\`\${rainTxt} · Rüzgar \${Math.round(c.wind_speed_10m)} km/s\`);
  f.font = Font.systemFont(11);
  f.textOpacity = 0.8;
} else {
  const g = new LinearGradient();
  g.colors = [new Color("#0F4C81"), new Color("#145374")];
  g.locations = [0, 1];
  w.backgroundGradient = g;
  w.setPadding(12, 12, 12, 12);
  const top = w.addText(\`◆ CEVAHİR · \${CITY}\`);
  top.font = Font.semiboldSystemFont(10);
  top.textColor = new Color("#7DD3FC");
  w.addSpacer(4);
  const big = w.addText(\`\${feelsR}°\`);
  big.font = Font.lightSystemFont(38);
  big.textColor = Color.white();
  const sub = w.addText(\`Dışarıda Hissedilen · Hava \${airR}°\`);
  sub.font = Font.mediumSystemFont(11);
  sub.textColor = new Color("#E2E8F0");
  w.addSpacer(4);
  const st = w.addText(\`\${rainTxt} · \${Math.round(c.wind_speed_10m)} km/sa\`);
  st.font = Font.semiboldSystemFont(11);
  st.textColor = isRaining ? new Color("#93C5FD") : new Color("#86EFAC");
}

Script.setWidget(w);
Script.complete();`;
}

export function InstallAndWidgetSheet({
  isOpen,
  initialTab,
  onClose,
  platform,
  isStandalone,
  canPromptNativeInstall,
  onTriggerNativeInstall,
  activeLocation,
}: InstallAndWidgetSheetProps) {
  const [tab, setTab] = useState<'install' | 'widget'>(initialTab);
  const [guideOs, setGuideOs] = useState<'ios' | 'android'>(
    platform === 'android' ? 'android' : 'ios'
  );
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setTab(initialTab);
      setGuideOs(platform === 'android' ? 'android' : 'ios');
      setCopied(false);
    }
  }, [isOpen, initialTab, platform]);

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  const widgetScript = useMemo(() => buildIosScriptableCode(activeLocation), [activeLocation]);

  if (!isOpen) return null;

  const handleCopyScript = async () => {
    try {
      await navigator.clipboard.writeText(widgetScript);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2600);
    } catch {
      // Fallback textarea copy
      const ta = document.createElement('textarea');
      ta.value = widgetScript;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2600);
    }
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
        aria-labelledby="install-widget-title"
      >
        <div className="sheet-header">
          <h2 id="install-widget-title" className="sheet-title">
            Kısayol & Kilit Ekranı Widget’ı
          </h2>
          <button
            type="button"
            className="icon-btn"
            onClick={onClose}
            aria-label="Kısayol penceresini kapat"
          >
            <X size={20} aria-hidden="true" />
          </button>
        </div>

        <div className="sheet-body" style={{ fontSize: '0.86rem', lineHeight: 1.5 }}>
          {/* Primary Tab Switcher */}
          <div className="sheet-tabs" role="tablist">
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'install'}
              className={`sheet-tab-btn ${tab === 'install' ? 'is-active' : ''}`}
              onClick={() => setTab('install')}
            >
              <Smartphone size={15} aria-hidden="true" />
              <span>Ana Ekrana Ekle</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'widget'}
              className={`sheet-tab-btn ${tab === 'widget' ? 'is-active' : ''}`}
              onClick={() => setTab('widget')}
            >
              <Lock size={15} aria-hidden="true" />
              <span>Kilit Ekranı Widget’ı</span>
            </button>
          </div>

          {tab === 'install' ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              {isStandalone && (
                <div className="fp-guard-callout" style={{ marginBottom: 0 }}>
                  <Check size={17} color="#86EFAC" style={{ flexShrink: 0, marginTop: 1 }} />
                  <span>
                    <strong>Harika!</strong> Cevahir HavaDurumu şu an telefonunuzda tam ekran
                    uygulama (PWA) modunda çalışıyor.
                  </span>
                </div>
              )}

              {/* Direct Native Android/Chrome Install Button when available */}
              {canPromptNativeInstall && (
                <button
                  type="button"
                  className="gps-btn"
                  onClick={() => {
                    void onTriggerNativeInstall().then((ok) => {
                      if (ok) onClose();
                    });
                  }}
                >
                  <Download size={18} aria-hidden="true" />
                  <span>Şimdi Tek Dokunuşla Ana Ekrana Kur</span>
                </button>
              )}

              {/* Platform Guide Toggle (auto-selected for current OS) */}
              <div className="segment-toggle" style={{ alignSelf: 'flex-start' }}>
                <button
                  type="button"
                  className={`segment-btn ${guideOs === 'ios' ? 'is-active' : ''}`}
                  onClick={() => setGuideOs('ios')}
                >
                  iPhone (Safari)
                </button>
                <button
                  type="button"
                  className={`segment-btn ${guideOs === 'android' ? 'is-active' : ''}`}
                  onClick={() => setGuideOs('android')}
                >
                  Android (Chrome)
                </button>
              </div>

              {guideOs === 'ios' ? (
                <ol className="guide-steps">
                  <li>
                    Bu sayfayı iPhone’da <strong>Safari</strong> ile açın.
                  </li>
                  <li>
                    Alt çubuktaki <strong>Paylaş</strong> simgesine (yukarı oklu kare) dokunun.
                  </li>
                  <li>
                    Listeyi hafifçe yukarı kaydırıp <strong>“Ana Ekrana Ekle”</strong> seçeneğine
                    dokunun ve sağ üstten <strong>Ekle</strong> deyin.
                  </li>
                </ol>
              ) : (
                <ol className="guide-steps">
                  <li>
                    Bu sayfayı Android telefonunuzda <strong>Chrome</strong> ile açın.
                  </li>
                  <li>
                    Sağ üstteki <strong>⋮ (Üç Nokta)</strong> menüsüne dokunun.
                  </li>
                  <li>
                    <strong>“Uygulamayı yükle”</strong> veya <strong>“Ana ekrana ekle”</strong>{' '}
                    seçeneğine dokunarak Cevahir HavaDurumu simgesini ekleyin.
                  </li>
                </ol>
              )}
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <p style={{ margin: 0, color: 'var(--text-secondary)', fontSize: '0.82rem' }}>
                Apple ve Google tarayıcı güvenliği gereği Web PWA’ların doğrudan Kilit Ekranı
                widget’ı eklemesine izin vermez. Ancak <strong>iPhone Kilit Ekranı</strong> ve{' '}
                <strong>Ana Ekran</strong> için <strong>{activeLocation.name}</strong> konumuna özel
                hazırladığımız canlı <strong>Scriptable Widget</strong> eklentisini tek dokunuşla
                kurabilirsiniz:
              </p>

              <div className="widget-box">
                <div className="widget-box-top">
                  <span style={{ fontWeight: 650, color: 'var(--accent-rain)' }}>
                    iPhone Kilit Ekranı Eklentisi ({activeLocation.name})
                  </span>
                  <button
                    type="button"
                    id="copy-widget-code-btn"
                    className={`mini-action-btn ${copied ? 'is-active' : ''}`}
                    onClick={() => void handleCopyScript()}
                    style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}
                  >
                    {copied ? (
                      <>
                        <Check size={14} aria-hidden="true" /> Kopyalandı
                      </>
                    ) : (
                      <>
                        <Copy size={14} aria-hidden="true" /> Kodu Kopyala
                      </>
                    )}
                  </button>
                </div>

                <ol className="guide-steps" style={{ marginTop: 8 }}>
                  <li>
                    App Store’dan ücretsiz <strong>Scriptable</strong> uygulamasını indirin.
                  </li>
                  <li>
                    Scriptable’da <strong>+</strong> butonuna basıp yukarıdan kopyaladığınız kodu
                    yapıştırın ve adını <strong>CevahirHava</strong> yapın.
                  </li>
                  <li>
                    iPhone Kilit Ekranına basılı tutup <strong>Özelleştir → Widget Ekle →
                    Scriptable</strong> seçin; widget’a dokunup <strong>CevahirHava</strong>’yı
                    atayın. Kilit ekranında <em>Dışarıda Hissedilen + Yağış</em> canlı görünür,
                    dokununca uygulamamız açılır!
                  </li>
                </ol>
              </div>

              <div
                style={{
                  padding: '10px 12px',
                  borderRadius: 12,
                  background: 'rgba(255,255,255,0.05)',
                  border: '1px solid rgba(255,255,255,0.1)',
                  fontSize: '0.8rem',
                  color: 'var(--text-muted)',
                }}
              >
                <strong style={{ color: 'var(--text-primary)' }}>
                  Alternatif (Ek Uygulamasız Kilit Ekranı Kısayolu):
                </strong>{' '}
                iPhone’da <strong>Kestirmeler</strong> uygulamasında “URL Aç →
                https://tclteknoloji-art.github.io/HavaDurumu/” kestirmesi oluşturup Kilit Ekranına
                Kestirmeler widget’ı olarak ekleyebilirsiniz. Android’de ise Ana Ekrana Ekle sonrası
                Kilit Ekranı kısayollarından doğrudan <em>HavaDurumu</em> seçilebilir.
              </div>
            </div>
          )}
        </div>
      </div>
    </div>,
    document.body
  );
}
