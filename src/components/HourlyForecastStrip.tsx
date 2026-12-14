import { useEffect, useMemo, useRef, useState } from 'react';
import { Clock, Compass } from 'lucide-react';
import type { DailyForecastItem, HourlyForecastItem } from '../types/weather';
import { WeatherIcon } from './WeatherIcon';

interface HourlyForecastStripProps {
  hourly: HourlyForecastItem[];
  hourlyByDay?: Record<string, HourlyForecastItem[]>;
  daily: DailyForecastItem[];
  selectedDate: string;
  onSelectDate: (isoDate: string) => void;
}

export function HourlyForecastStrip({
  hourly,
  hourlyByDay,
  daily,
  selectedDate,
  onSelectDate,
}: HourlyForecastStripProps) {
  const [mode, setMode] = useState<'feels' | 'air'>('feels');
  const stripRef = useRef<HTMLDivElement | null>(null);

  // Build 3 visible tabs: Bugün, Yarın, and 3rd Day (or whichever later day was picked from 7-day list)
  const dayTabs = useMemo(() => {
    const firstThree = daily.slice(0, 3);
    if (firstThree.length < 3) return firstThree;
    const isInFirstThree = firstThree.some((d) => d.isoDate === selectedDate);
    if (isInFirstThree) return firstThree;
    const picked = daily.find((d) => d.isoDate === selectedDate);
    return picked ? [firstThree[0], firstThree[1], picked] : firstThree;
  }, [daily, selectedDate]);

  const activeDay = useMemo(
    () => daily.find((d) => d.isoDate === selectedDate) ?? daily[0],
    [daily, selectedDate]
  );

  const visibleHours = useMemo(() => {
    if (activeDay && hourlyByDay?.[activeDay.isoDate]?.length) {
      return hourlyByDay[activeDay.isoDate];
    }
    return hourly;
  }, [activeDay, hourlyByDay, hourly]);

  // Auto-focus 07:00 (morning departure) when switching to Yarın or a future day,
  // and scroll back to "Şimdi" when switching to Bugün.
  useEffect(() => {
    const el = stripRef.current;
    if (!el) return;
    if (!activeDay || activeDay.isToday) {
      el.scrollTo({ left: 0, behavior: 'smooth' });
      return;
    }
    const morningIdx = visibleHours.findIndex((h) => h.hourLabel.startsWith('07:'));
    if (morningIdx > 0) {
      const targetLeft = Math.max(0, morningIdx * 76 - 6);
      el.scrollTo({ left: targetLeft, behavior: 'smooth' });
    } else {
      el.scrollTo({ left: 0, behavior: 'smooth' });
    }
  }, [activeDay?.isoDate, activeDay?.isToday, visibleHours]);

  return (
    <section
      id="hourly-forecast-section"
      className="glass-card card-span-full hud-card"
      aria-labelledby="hourly-heading"
    >
      <div className="card-header hourly-header-wrap">
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <h2 id="hourly-heading" className="card-kicker">
            <Clock size={15} aria-hidden="true" />
            Saatlik Plan
          </h2>
          {activeDay && !activeDay.isToday && (
            <span className="hud-tag tabular">
              Y:{Math.round(activeDay.maxTempC)}° D:{Math.round(activeDay.minTempC)}°
            </span>
          )}
        </div>

        <div className="segment-toggle glass-3d-track" role="tablist" aria-label="Sıcaklık görünümü">
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'feels'}
            className={`segment-btn btn-3d-tab ${mode === 'feels' ? 'is-active' : ''}`}
            onClick={() => setMode('feels')}
          >
            His
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'air'}
            className={`segment-btn btn-3d-tab ${mode === 'air' ? 'is-active' : ''}`}
            onClick={() => setMode('air')}
          >
            Hava
          </button>
        </div>
      </div>

      {/* 3 Transparent 3D Glass Day Tabs: Bugün | Yarın | 3. Gün */}
      {dayTabs.length > 0 && (
        <div className="day-tabs-3d" role="tablist" aria-label="Gün seçimi">
          {dayTabs.map((day, idx) => {
            const isSelected = activeDay?.isoDate === day.isoDate;
            return (
              <button
                key={day.isoDate}
                type="button"
                id={`hourly-tab-${idx}`}
                role="tab"
                aria-selected={isSelected}
                className={`day-tab-btn btn-3d ${isSelected ? 'is-active' : ''}`}
                onClick={() => onSelectDate(day.isoDate)}
              >
                <span className="day-tab-label">{day.dayLabel}</span>
                <span className="day-tab-meta tabular">
                  {Math.round(day.feelsLikeMinC)}°–{Math.round(day.feelsLikeMaxC)}°
                </span>
              </button>
            );
          })}
        </div>
      )}

      {/* 1-Line Day Plan Summary Banner (especially clear for Yarın planning!) */}
      {activeDay?.planSummaryTr && (
        <div className="day-plan-banner" role="status" aria-live="polite">
          <Compass size={14} color="#7DD3FC" style={{ flexShrink: 0, marginTop: 2 }} aria-hidden="true" />
          <span>
            <strong>{activeDay.dayLabel} Planı:</strong> {activeDay.planSummaryTr}
          </span>
        </div>
      )}

      {/* Horizontally Scrollable 3D Glass Hour Capsules */}
      <div ref={stripRef} className="hourly-strip tabular" role="list">
        {visibleHours.map((item) => {
          const primary = mode === 'feels' ? Math.round(item.feelsLikeC) : Math.round(item.airTempC);
          const secondary =
            mode === 'feels'
              ? `Hava ${Math.round(item.airTempC)}°`
              : `His ${Math.round(item.feelsLikeC)}°`;
          const isMorningHighlight =
            !activeDay?.isToday && item.hourLabel.startsWith('07:');

          return (
            <div
              key={item.isoTime}
              role="listitem"
              className={`hourly-item ${item.isNow || isMorningHighlight ? 'is-now' : ''}`}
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
