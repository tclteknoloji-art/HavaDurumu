import { useState } from 'react';
import { ArrowUpRight, CalendarDays } from 'lucide-react';
import type { DailyForecastItem } from '../types/weather';
import { WeatherIcon } from './WeatherIcon';

interface DailyForecastListProps {
  daily: DailyForecastItem[];
  currentTempC: number;
  selectedDate: string;
  onInspectDayHourly: (isoDate: string) => void;
}

export function DailyForecastList({
  daily,
  currentTempC,
  selectedDate,
  onInspectDayHourly,
}: DailyForecastListProps) {
  const [expandedDate, setExpandedDate] = useState<string | null>(null);

  if (daily.length === 0) return null;

  const globalMin = Math.min(...daily.map((d) => d.minTempC));
  const globalMax = Math.max(...daily.map((d) => d.maxTempC));
  const span = Math.max(1, globalMax - globalMin);

  return (
    <section className="glass-card card-span-full hud-card" aria-labelledby="daily-heading">
      <div className="card-header">
        <h2 id="daily-heading" className="card-kicker">
          <CalendarDays size={15} aria-hidden="true" />
          7 Günlük (Haftalık) Tahmin
        </h2>
        <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
          Saatlik detay için güne dokunun
        </span>
      </div>

      <div className="daily-list tabular">
        {daily.map((day) => {
          const leftPct = Math.max(0, Math.min(100, ((day.minTempC - globalMin) / span) * 100));
          const widthPct = Math.max(
            8,
            Math.min(100 - leftPct, ((day.maxTempC - day.minTempC) / span) * 100)
          );
          const nowDotPct = Math.max(
            0,
            Math.min(100, ((currentTempC - globalMin) / span) * 100)
          );
          const isOpen = expandedDate === day.isoDate;
          const isActiveHourly = selectedDate === day.isoDate;

          return (
            <div key={day.isoDate} className={`daily-row ${isActiveHourly ? 'is-selected-day' : ''}`}>
              <button
                type="button"
                className="daily-row-btn"
                onClick={() => setExpandedDate(isOpen ? null : day.isoDate)}
                aria-expanded={isOpen}
              >
                <span className="daily-day">{day.dayLabel}</span>

                <span className="daily-icon-prob">
                  <WeatherIcon kind={day.icon} size={24} />
                  {day.precipProbPct >= 20 && (
                    <span className="daily-prob">%{day.precipProbPct}</span>
                  )}
                </span>

                <span className="daily-low">{Math.round(day.minTempC)}°</span>

                <span className="range-track" aria-hidden="true">
                  <span
                    className="range-fill"
                    style={{ left: `${leftPct}%`, width: `${widthPct}%` }}
                  />
                  {day.isToday && (
                    <span className="range-now-dot" style={{ left: `${nowDotPct}%` }} />
                  )}
                </span>

                <span className="daily-high">{Math.round(day.maxTempC)}°</span>
              </button>

              {isOpen && (
                <div className="daily-expand">
                  {day.dayParts && day.dayParts.length > 0 && (
                    <div className="day-parts-grid">
                      {day.dayParts.map((part) => (
                        <div key={part.key} className="day-part-tile">
                          <span className="day-part-label">{part.labelTr}</span>
                          <WeatherIcon kind={part.icon} size={20} />
                          <span className="day-part-temp">{Math.round(part.feelsLikeC)}°</span>
                          <span className="day-part-sub">
                            {part.precipProbPct >= 20 ? `%${part.precipProbPct}` : `Hava ${Math.round(part.airTempC)}°`}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}

                  <div className="daily-expand-meta">
                    <span>
                      <strong>{day.conditionTr}</strong>
                    </span>
                    <span>
                      Hissedilen:{' '}
                      <strong>
                        {Math.round(day.feelsLikeMinC)}°–{Math.round(day.feelsLikeMaxC)}°
                      </strong>
                    </span>
                    <span>
                      Yağış:{' '}
                      <strong>
                        {day.precipSumMm.toLocaleString('tr-TR', {
                          minimumFractionDigits: 1,
                          maximumFractionDigits: 1,
                        })}{' '}
                        mm
                      </strong>
                    </span>
                    <span>
                      Rüzgar: <strong>{day.windMaxKmh} km/sa</strong>
                    </span>
                  </div>

                  {day.overnightNoteTr && (
                    <div style={{ color: 'var(--accent-rain)', width: '100%' }}>
                      {day.overnightNoteTr}
                    </div>
                  )}

                  <button
                    type="button"
                    className="daily-jump-hourly-btn btn-3d"
                    onClick={() => onInspectDayHourly(day.isoDate)}
                  >
                    <span>{day.dayLabel} Saatlik Tahminde Gör</span>
                    <ArrowUpRight size={15} aria-hidden="true" />
                  </button>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}
