import { useState } from 'react';
import { Clock } from 'lucide-react';
import type { HourlyForecastItem } from '../types/weather';
import { WeatherIcon } from './WeatherIcon';

interface HourlyForecastStripProps {
  hourly: HourlyForecastItem[];
}

export function HourlyForecastStrip({ hourly }: HourlyForecastStripProps) {
  const [mode, setMode] = useState<'feels' | 'air'>('feels');

  return (
    <section className="glass-card card-span-full" aria-labelledby="hourly-heading">
      <div className="card-header">
        <h2 id="hourly-heading" className="card-kicker">
          <Clock size={15} aria-hidden="true" />
          Saatlik Tahmin (24 Saat)
        </h2>

        <div className="segment-toggle" role="tablist" aria-label="Saatlik sıcaklık görünümü">
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'feels'}
            className={`segment-btn ${mode === 'feels' ? 'is-active' : ''}`}
            onClick={() => setMode('feels')}
          >
            Hissedilen
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'air'}
            className={`segment-btn ${mode === 'air' ? 'is-active' : ''}`}
            onClick={() => setMode('air')}
          >
            Hava
          </button>
        </div>
      </div>

      <div className="hourly-strip tabular" role="list">
        {hourly.map((item) => {
          const primary = mode === 'feels' ? Math.round(item.feelsLikeC) : Math.round(item.airTempC);
          const secondary =
            mode === 'feels'
              ? `Hava ${Math.round(item.airTempC)}°`
              : `His ${Math.round(item.feelsLikeC)}°`;

          return (
            <div
              key={item.isoTime}
              role="listitem"
              className={`hourly-item ${item.isNow ? 'is-now' : ''}`}
            >
              <span className="hourly-time">{item.hourLabel}</span>
              <WeatherIcon kind={item.icon} size={26} />
              <span className="hourly-rain-prob">
                {item.precipProbPct >= 15 ? `%${item.precipProbPct}` : ''}
              </span>
              <span className="hourly-temp-main">{primary}°</span>
              <span className="hourly-temp-sub">{secondary}</span>
              <span className="hourly-wind">{item.windKmh} km/s</span>
            </div>
          );
        })}
      </div>
    </section>
  );
}
