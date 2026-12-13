import { Flower2, Wind } from 'lucide-react';
import type { AirQualityData } from '../types/weather';

interface AirQualityCardProps {
  airQuality: AirQualityData | null;
}

function fmt(val: number): string {
  return val.toLocaleString('tr-TR', { maximumFractionDigits: 1 });
}

export function AirQualityCard({ airQuality }: AirQualityCardProps) {
  if (!airQuality) return null;

  const markerPct = Math.max(2, Math.min(98, (airQuality.europeanAqi / 100) * 100));
  const activePollens = airQuality.pollens.filter((p) => p.value >= 1);

  return (
    <section className="glass-card" aria-labelledby="aqi-heading">
      <div className="card-header">
        <h2 id="aqi-heading" className="card-kicker">
          <Wind size={15} aria-hidden="true" />
          Hava Kalitesi & Polen
        </h2>
        <span className={`aqi-badge aqi-tone-${airQuality.tone} tabular`}>
          AQI {airQuality.europeanAqi} · {airQuality.categoryTr}
        </span>
      </div>

      {/* European AQI Gradient Scale */}
      <div className="aqi-scale-wrap">
        <div className="aqi-scale-bar" aria-hidden="true">
          <span className="aqi-scale-marker" style={{ left: `${markerPct}%` }} />
        </div>
        <div className="aqi-scale-labels tabular">
          <span>0 İyi</span>
          <span>40 Makul</span>
          <span>60 Orta</span>
          <span>80+ Kötü</span>
        </div>
      </div>

      <p className="aqi-advice">{airQuality.adviceTr}</p>

      {/* 4 Core Pollutant Tiles */}
      <div className="aqi-metrics-grid tabular">
        <div className="aqi-tile">
          <span className="aqi-tile-label">PM2.5</span>
          <span className="aqi-tile-val">{fmt(airQuality.pm25)}</span>
          <span className="aqi-tile-unit">μg/m³</span>
        </div>
        <div className="aqi-tile">
          <span className="aqi-tile-label">PM10</span>
          <span className="aqi-tile-val">{fmt(airQuality.pm10)}</span>
          <span className="aqi-tile-unit">μg/m³</span>
        </div>
        <div className="aqi-tile">
          <span className="aqi-tile-label">NO₂</span>
          <span className="aqi-tile-val">{fmt(airQuality.no2)}</span>
          <span className="aqi-tile-unit">μg/m³</span>
        </div>
        <div className="aqi-tile">
          <span className="aqi-tile-label">Ozon</span>
          <span className="aqi-tile-val">{fmt(airQuality.ozone)}</span>
          <span className="aqi-tile-unit">μg/m³</span>
        </div>
      </div>

      {/* Pollen Summary */}
      <div className="pollen-box">
        <div className="pollen-top">
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontWeight: 650 }}>
            <Flower2 size={15} color="#86EFAC" aria-hidden="true" />
            Polen Durumu
          </span>
          <span className="consensus-pill">{airQuality.pollenLevelTr}</span>
        </div>
        <p className="pollen-summary">{airQuality.pollenSummaryTr}</p>
        {activePollens.length > 0 && (
          <div className="pollen-chips tabular">
            {activePollens.map((p) => (
              <span key={p.key} className="pollen-chip">
                {p.labelTr}: <strong>{fmt(p.value)}</strong> ({p.levelTr})
              </span>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
