import { Compass, Droplets, Gauge, Shirt, Sun, Thermometer } from 'lucide-react';
import type { WeatherViewModel } from '../types/weather';

interface OutdoorFeelsLikeCardProps {
  weather: WeatherViewModel;
}

function formatSignedDelta(delta: number): string {
  const rounded = Math.round(delta * 10) / 10;
  if (Math.abs(rounded) < 0.3) return '0°';
  const sign = rounded > 0 ? '+' : '−';
  return `${sign}${Math.abs(rounded).toLocaleString('tr-TR', { maximumFractionDigits: 1 })}°`;
}

export function OutdoorFeelsLikeCard({ weather }: OutdoorFeelsLikeCardProps) {
  const { current, feelsLike } = weather;

  return (
    <section className="glass-card" aria-labelledby="feels-like-heading">
      <div className="card-header">
        <h2 id="feels-like-heading" className="card-kicker">
          <Thermometer size={15} aria-hidden="true" />
          Dışarıda Hissedilen Analizi
        </h2>
        <span className="consensus-pill">{feelsLike.comfortLabel}</span>
      </div>

      {/* Sun vs Shade vs Thermometer Comparison */}
      <div className="sunshade-compare tabular">
        <div className="sunshade-tile is-highlight">
          <span className="sunshade-tile-label">
            {current.isDay ? 'Güneşte' : 'Dışarıda'}
          </span>
          <span className="sunshade-tile-val" style={{ color: '#FDE047' }}>
            {Math.round(feelsLike.sunC)}°
          </span>
        </div>
        <div className="sunshade-tile">
          <span className="sunshade-tile-label">Gölgede</span>
          <span className="sunshade-tile-val" style={{ color: '#7DD3FC' }}>
            {Math.round(feelsLike.shadeC)}°
          </span>
        </div>
        <div className="sunshade-tile">
          <span className="sunshade-tile-label">Hava (Term.)</span>
          <span className="sunshade-tile-val">{Math.round(current.airTempC)}°</span>
        </div>
      </div>

      {/* Transparent Thermal Factor Breakdown */}
      <div className="factor-chips-row tabular">
        {feelsLike.factors.map((f) => (
          <div key={f.key} className="factor-row">
            <div>
              <div style={{ fontWeight: 600 }}>{f.label}</div>
              <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>{f.detail}</div>
            </div>
            <span className={`factor-delta tone-${f.tone}`}>{formatSignedDelta(f.deltaC)}</span>
          </div>
        ))}
      </div>

      {/* 2x2 Microclimate Detail Grid */}
      <div className="micro-grid tabular">
        <div className="micro-tile">
          <span className="micro-label" style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
            <Compass size={12} aria-hidden="true" /> Rüzgar & Hamle
          </span>
          <span className="micro-value">
            {current.windKmh} km/sa {current.windCardinalTr}
          </span>
          <span className="micro-sub">
            {current.windNameTr} · Hamle {current.gustKmh} km/sa
          </span>
        </div>

        <div className="micro-tile">
          <span className="micro-label" style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
            <Droplets size={12} aria-hidden="true" /> Nem & Çiğ Noktası
          </span>
          <span className="micro-value">%{current.humidityPct}</span>
          <span className="micro-sub">
            Çiğ {Math.round(current.dewPointC)}° · {current.dewPointComfortTr}
          </span>
        </div>

        <div className="micro-tile">
          <span className="micro-label" style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
            <Sun size={12} aria-hidden="true" /> Güneş & UV
          </span>
          <span className="micro-value">
            UV {current.uvIndex.toLocaleString('tr-TR', { maximumFractionDigits: 1 })} ({current.uvLabelTr})
          </span>
          <span className="micro-sub">
            Işınım {current.directRadiationWm2 + current.diffuseRadiationWm2} W/m²
          </span>
        </div>

        <div className="micro-tile">
          <span className="micro-label" style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
            <Gauge size={12} aria-hidden="true" /> Basınç & Güneş
          </span>
          <span className="micro-value">{current.pressureHpa} hPa</span>
          <span className="micro-sub">
            Doğuş {current.sunriseLabel} · Batış {current.sunsetLabel}
          </span>
        </div>
      </div>

      {/* Actionable Turkish Clothing Advice */}
      <div className="clothing-strip">
        <Shirt size={18} color="#FDE047" style={{ flexShrink: 0, marginTop: 2 }} aria-hidden="true" />
        <div>
          <strong>Giyim Önerisi:</strong> {feelsLike.clothingAdvice}
        </div>
      </div>
    </section>
  );
}
