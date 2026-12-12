import { AlertTriangle, CheckCircle2, CloudRain, Sun, Trees } from 'lucide-react';
import type { WeatherViewModel } from '../types/weather';
import { WeatherIcon } from './WeatherIcon';

interface HeroWeatherCardProps {
  weather: WeatherViewModel;
  onJumpToRain: () => void;
}

export function HeroWeatherCard({ weather, onJumpToRain }: HeroWeatherCardProps) {
  const { current, feelsLike, rain } = weather;
  const primaryFeels = Math.round(feelsLike.outdoorC);
  const airTemp = Math.round(current.airTempC);
  const high = Math.round(current.todayHighC);
  const low = Math.round(current.todayLowC);

  return (
    <section className="hero-section" aria-label="Güncel hava durumu özeti">
      <div className="hero-condition-row">
        <WeatherIcon kind={current.icon} size={30} />
        <span>{current.conditionTr}</span>
      </div>

      <span className="hero-feels-kicker">DIŞARIDA HİSSEDİLEN</span>

      <div className="hero-temp-lockup">
        <h1 className="hero-temp-number tabular">{primaryFeels}°</h1>
        <span className="hero-comfort-tag">{feelsLike.comfortLabel}</span>
      </div>

      <div className="hero-companion-row tabular">
        <span>
          Hava: <strong>{airTemp}°</strong>
        </span>
        <span aria-hidden="true">·</span>
        <span>
          Y: <strong>{high}°</strong> &nbsp; D: <strong>{low}°</strong>
        </span>
      </div>

      {feelsLike.showSunShadeSplit ? (
        <div className="hero-sunshade-pill tabular">
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
            <Sun size={15} color="#FDE047" aria-hidden="true" />
            Güneşte <span className="sun-val">{Math.round(feelsLike.sunC)}°</span>
          </span>
          <span aria-hidden="true" style={{ opacity: 0.4 }}>
            •
          </span>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
            <Trees size={15} color="#7DD3FC" aria-hidden="true" />
            Gölgede <span className="shade-val">{Math.round(feelsLike.shadeC)}°</span>
          </span>
        </div>
      ) : (
        <div className="hero-sunshade-pill tabular">
          <span>
            {current.isDay ? 'Bulutlu gökyüzü' : 'Gece koşulu'} · {current.windNameTr}{' '}
            {current.windKmh} km/sa
            {current.gustKmh >= current.windKmh + 8 ? ` (hamle ${current.gustKmh})` : ''}
          </span>
        </div>
      )}

      <p className="hero-outdoor-tip">{feelsLike.headlineSummary}</p>

      <button
        type="button"
        id="hero-rain-verdict-btn"
        className={`hero-rain-banner status-${rain.status}`}
        onClick={onJumpToRain}
        aria-live="polite"
      >
        <div className="hero-rain-top">
          <span className="hero-rain-title">
            {rain.status === 'dry' && <CheckCircle2 size={18} aria-hidden="true" />}
            {rain.status === 'uncertain' && <AlertTriangle size={18} aria-hidden="true" />}
            {rain.status === 'raining' && <CloudRain size={18} aria-hidden="true" />}
            <span>{rain.headlineTr}</span>
          </span>
          <span className="consensus-pill">{rain.consensusBadgeTr}</span>
        </div>
        <p className="hero-rain-sub">{rain.umbrellaVerdictTr}</p>
      </button>
    </section>
  );
}
