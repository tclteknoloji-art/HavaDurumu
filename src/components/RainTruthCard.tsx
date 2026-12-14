import { useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  CloudRain,
  ExternalLink,
  Radar,
  ShieldCheck,
} from 'lucide-react';
import { appendRealityCheck, loadRealityChecks } from '../services/storage';
import type { RealityCheckRecord, WeatherViewModel } from '../types/weather';
import { LiveRadarMiniMap } from './LiveRadarMiniMap';

interface RainTruthCardProps {
  weather: WeatherViewModel;
}

function formatTrMm(mm: number): string {
  return mm.toLocaleString('tr-TR', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
}

function formatRangeMm(minMm: number, maxMm: number): string {
  if (maxMm < 0.1) return '0,0 mm';
  if (Math.abs(maxMm - minMm) < 0.1) return `${formatTrMm(maxMm)} mm`;
  return `${formatTrMm(minMm)}–${formatTrMm(maxMm)} mm`;
}

function voteLabelTr(vote: 'wet' | 'trace' | 'dry' | 'unavailable'): string {
  switch (vote) {
    case 'dry':
      return 'Kuru';
    case 'trace':
      return 'Eser/Hafif';
    case 'wet':
      return 'Yağışlı';
    case 'unavailable':
      return 'Yok';
  }
}

export function RainTruthCard({ weather }: RainTruthCardProps) {
  const { rain, hourly, location } = weather;
  const [showRadarMap, setShowRadarMap] = useState(false);
  const [checks, setChecks] = useState<RealityCheckRecord[]>(() => loadRealityChecks());
  const [justSubmitted, setJustSubmitted] = useState<'dry' | 'rain' | null>(null);

  const next12 = hourly.slice(0, 12);
  const maxBarMm = Math.max(2.0, ...next12.map((h) => h.precipMaxMm));
  const anyUpcoming12hRain = next12.some((h) => h.precipProbPct >= 15 || h.precipMm >= 0.1);

  const handleRealityCheck = (observed: 'dry' | 'rain') => {
    const modelVotes: Record<string, 'wet' | 'trace' | 'dry' | 'unavailable'> = {};
    for (const m of rain.models) {
      modelVotes[m.shortLabel] = m.vote;
    }
    const updated = appendRealityCheck({
      id: `${Date.now()}`,
      timestampIso: new Date().toISOString(),
      locationName: location.name,
      userObserved: observed,
      appVerdict: rain.status,
      modelVotes,
    });
    setChecks(updated);
    setJustSubmitted(observed);
  };

  // Compute personal hit rate across user-submitted reality checks
  const totalChecks = checks.length;
  const appHits = checks.filter(
    (c) =>
      (c.userObserved === 'dry' && c.appVerdict === 'dry') ||
      (c.userObserved === 'rain' && c.appVerdict === 'raining')
  ).length;

  return (
    <section id="rain-truth-section" className="glass-card" aria-labelledby="rain-truth-heading">
      <div className="card-header">
        <h2 id="rain-truth-heading" className="card-kicker">
          <CloudRain size={15} aria-hidden="true" />
          Yağış Gerçeği & Model Uzlaşısı
        </h2>
        <span className="consensus-pill">{rain.consensusBadgeTr}</span>
      </div>

      {/* False-Positive Guard Callout (when noisy NWP rain was overruled!) */}
      {rain.falsePositiveNoteTr && (
        <div
          className={`fp-guard-callout ${rain.status === 'uncertain' ? 'is-uncertain' : ''}`}
          role="status"
        >
          <ShieldCheck
            size={18}
            color={rain.status === 'uncertain' ? '#FDE68A' : '#86EFAC'}
            style={{ flexShrink: 0, marginTop: 1 }}
            aria-hidden="true"
          />
          <div>
            <strong>Yanlış Yağmur Koruması:</strong> {rain.falsePositiveNoteTr}
          </div>
        </div>
      )}

      {/* Horizon Risk Cards ("Yağar mı? Olasılığı nedir?") */}
      <div className="horizon-grid tabular" aria-label="Yağış olasılık pencereleri">
        {rain.horizons.map((h) => (
          <div key={h.key} className="horizon-tile">
            <span className="horizon-label">{h.label}</span>
            <span className={`horizon-prob ${h.probabilityPct < 25 ? 'prob-low' : ''}`}>
              %{h.probabilityPct}
            </span>
            <span className="horizon-mm">{formatRangeMm(h.minMm, h.maxMm)}</span>
          </div>
        ))}
      </div>

      <p className="peak-window-note">{rain.peakWindowTr}</p>

      {/* Yr.no-style Hourly Precip (mm + %) Bar Chart */}
      <div className="precip-chart-wrap" aria-label="Önümüzdeki 12 saat yağış miktarı ve olasılığı">
        <div className="precip-chart-header">
          <span>Önümüzdeki 12 Saat (Olasılık % & Beklenen mm)</span>
          <span className="tabular">
            {anyUpcoming12hRain ? `Tepe: ${formatTrMm(Math.max(...next12.map((h) => h.precipMm)))} mm/sa` : 'Kuru'}
          </span>
        </div>

        {anyUpcoming12hRain ? (
          <div className="precip-bars-grid tabular">
            {next12.map((h) => {
              const barPct =
                h.precipMm > 0 ? Math.max(10, Math.min(100, (h.precipMm / maxBarMm) * 100)) : 0;
              return (
                <div
                  key={h.isoTime}
                  className="precip-bar-col"
                  title={`${h.hourLabel}: %${h.precipProbPct}, ${formatTrMm(h.precipMm)} mm`}
                >
                  <span className="precip-bar-prob">
                    {h.precipProbPct >= 10 ? `%${h.precipProbPct}` : ''}
                  </span>
                  <div className="precip-bar-track">
                    <div
                      className={`precip-bar-fill ${h.precipMm >= 2.5 ? 'is-heavy' : ''}`}
                      style={{ height: `${barPct}%` }}
                    />
                  </div>
                  <span className="precip-bar-hour">
                    {h.isNow ? 'Şim' : h.hourLabel.slice(0, 2)}
                  </span>
                </div>
              );
            })}
          </div>
        ) : (
          <div
            style={{
              textAlign: 'center',
              padding: '14px 8px',
              fontSize: '0.84rem',
              color: 'var(--text-secondary)',
            }}
          >
            Önümüzdeki 12 saatte anlamlı yağış beklenmiyor (%0–10).
          </div>
        )}
      </div>

      {/* Windy-style Multi-Model + Live Radar Comparison Table */}
      <div className="model-table-wrap">
        <table className="model-table tabular">
          <thead>
            <tr>
              <th>Kaynak / Model</th>
              <th>Şu An</th>
              <th className="num">6s mm</th>
              <th className="num">Sıcaklık</th>
            </tr>
          </thead>
          <tbody>
            {/* Live Radar Row */}
            <tr>
              <td>
                <div className="model-name-cell">
                  <span className="model-name-main">Canlı Radar</span>
                  <span className="model-name-res">RainViewer · ~1 km/px</span>
                </div>
              </td>
              <td>
                <span
                  className={`vote-pill ${
                    rain.radar.status === 'RADAR_CONFIRMED_RAIN'
                      ? 'vote-wet'
                      : rain.radar.status === 'RADAR_DRY'
                        ? 'vote-dry'
                        : rain.radar.status === 'RADAR_UNAVAILABLE'
                          ? 'vote-unavailable'
                          : 'vote-trace'
                  }`}
                >
                  {rain.radar.status === 'RADAR_CONFIRMED_RAIN'
                    ? `Yağış (${rain.radar.localDbz} dBZ)`
                    : rain.radar.status === 'RADAR_DRY'
                      ? 'Kuru (0 dBZ)'
                      : rain.radar.status === 'RADAR_APPROACHING'
                        ? `Çevrede (${rain.radar.nearbyDbz} dBZ)`
                        : rain.radar.status === 'RADAR_LIGHT_DRIZZLE'
                          ? `Hafif (${rain.radar.localDbz} dBZ)`
                          : 'Erişilemedi'}
                </span>
              </td>
              <td className="num" style={{ color: 'var(--text-muted)' }}>
                Anlık
              </td>
              <td className="num" style={{ color: 'var(--text-muted)' }}>
                —
              </td>
            </tr>

            {/* 4 Independent NWP Models */}
            {rain.models.map((m) => (
              <tr key={m.id}>
                <td>
                  <div className="model-name-cell">
                    <span className="model-name-main">{m.shortLabel}</span>
                    <span className="model-name-res">{m.resolution}</span>
                  </div>
                </td>
                <td>
                  <span className={`vote-pill vote-${m.vote}`}>
                    {voteLabelTr(m.vote)}
                    {m.available && m.currentPrecipMm !== null && m.currentPrecipMm >= 0.05
                      ? ` (${formatTrMm(m.currentPrecipMm)})`
                      : ''}
                  </span>
                </td>
                <td className="num">
                  {m.next6hPrecipMm !== null ? `${formatTrMm(m.next6hPrecipMm)} mm` : '—'}
                </td>
                <td className="num">{m.tempC !== null ? `${Math.round(m.tempC)}°` : '—'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Expandable Live Radar Mini-Map */}
      {rain.radar.host && rain.radar.frames.length > 0 && (
        <div>
          <button
            type="button"
            id="toggle-radar-map-btn"
            className="radar-toggle-btn"
            onClick={() => setShowRadarMap((v) => !v)}
            aria-expanded={showRadarMap}
          >
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
              <Radar size={16} color="#7DD3FC" aria-hidden="true" />
              <span>Canlı Yağış Radarı (Son 2 Saat · {location.name})</span>
            </span>
            {showRadarMap ? (
              <ChevronUp size={18} aria-hidden="true" />
            ) : (
              <ChevronDown size={18} aria-hidden="true" />
            )}
          </button>

          {showRadarMap && (
            <LiveRadarMiniMap
              radar={rain.radar}
              locationName={location.name}
              timezone={weather.timezone}
            />
          )}
        </div>
      )}

      {/* Official MGM Radar & Warnings Quick-Link when risk is elevated inside Turkey */}
      {rain.shouldShowMgmLink &&
        location.lat >= 35.5 &&
        location.lat <= 42.5 &&
        location.lon >= 25.5 &&
        location.lon <= 45.0 && (
          <a
            href="https://www.mgm.gov.tr/sondurum/radar.aspx"
            target="_blank"
            rel="noopener noreferrer"
            className="mgm-link-card"
          >
            <span>MGM Resmi Doppler Radar & Meteorolojik Uyarıları Aç</span>
            <ExternalLink size={16} aria-hidden="true" />
          </a>
        )}

      {/* On-Device Reality Check Feedback Loop */}
      <div className="reality-check-bar">
        <div className="reality-check-row">
          <span className="reality-check-q">
            Şu an {location.name} konumunda gerçekte durum nasıl?
          </span>
          <div className="reality-btn-group">
            <button
              type="button"
              className={`mini-action-btn ${justSubmitted === 'dry' ? 'is-active' : ''}`}
              onClick={() => handleRealityCheck('dry')}
            >
              Yağış Yok
            </button>
            <button
              type="button"
              className={`mini-action-btn ${justSubmitted === 'rain' ? 'is-active' : ''}`}
              onClick={() => handleRealityCheck('rain')}
            >
              Yağıyor
            </button>
          </div>
        </div>
        {totalChecks > 0 && (
          <div style={{ fontSize: '0.73rem', color: 'var(--text-muted)' }} className="tabular">
            {justSubmitted
              ? 'Geri bildiriminiz bu cihaza kaydedildi. '
              : ''}
            Yerel isabet kaydınız: <strong>{appHits}/{totalChecks}</strong> gözlem uygulama kararıyla uyumlu.
          </div>
        )}
      </div>
    </section>
  );
}
