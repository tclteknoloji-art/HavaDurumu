import type { WeatherIconKind } from '../types/weather';

interface WeatherIconProps {
  kind: WeatherIconKind;
  size?: number;
}

export function WeatherIcon({ kind, size = 28 }: WeatherIconProps) {
  const s = size;
  switch (kind) {
    case 'sun':
      return (
        <svg width={s} height={s} viewBox="0 0 36 36" aria-hidden="true">
          <circle cx="18" cy="18" r="8" fill="#FDE047" />
          <g stroke="#FDE047" strokeWidth="2.4" strokeLinecap="round">
            <line x1="18" y1="3" x2="18" y2="6.5" />
            <line x1="18" y1="29.5" x2="18" y2="33" />
            <line x1="3" y1="18" x2="6.5" y2="18" />
            <line x1="29.5" y1="18" x2="33" y2="18" />
            <line x1="7.4" y1="7.4" x2="9.9" y2="9.9" />
            <line x1="26.1" y1="26.1" x2="28.6" y2="28.6" />
            <line x1="28.6" y1="7.4" x2="26.1" y2="9.9" />
            <line x1="9.9" y1="26.1" x2="7.4" y2="28.6" />
          </g>
        </svg>
      );
    case 'moon':
      return (
        <svg width={s} height={s} viewBox="0 0 36 36" aria-hidden="true">
          <path
            d="M24.8 22.8A10.5 10.5 0 0 1 13.2 11.2a10.5 10.5 0 1 0 11.6 11.6Z"
            fill="#FDE68A"
          />
          <circle cx="25.5" cy="9.5" r="1.4" fill="#FEF9C3" />
          <circle cx="29" cy="14" r="1" fill="#FEF9C3" />
        </svg>
      );
    case 'partly_cloudy_day':
      return (
        <svg width={s} height={s} viewBox="0 0 36 36" aria-hidden="true">
          <circle cx="23" cy="13" r="6" fill="#FDE047" />
          <path
            d="M11 27h14.5a5.5 5.5 0 0 0 .7-10.9A7.5 7.5 0 0 0 11.6 18a4.8 4.8 0 0 0-.6 9Z"
            fill="#F1F5F9"
          />
        </svg>
      );
    case 'partly_cloudy_night':
      return (
        <svg width={s} height={s} viewBox="0 0 36 36" aria-hidden="true">
          <path
            d="M27.5 15.6a5.8 5.8 0 0 1-6.5-6.5 5.8 5.8 0 1 0 6.5 6.5Z"
            fill="#FDE68A"
          />
          <path
            d="M10.5 27.5h15a5.5 5.5 0 0 0 .7-10.9 7.5 7.5 0 0 0-14.6 1.9 4.8 4.8 0 0 0-1.1 9Z"
            fill="#CBD5E1"
          />
        </svg>
      );
    case 'cloudy':
      return (
        <svg width={s} height={s} viewBox="0 0 36 36" aria-hidden="true">
          <path
            d="M10.5 26.5h15.5a5.8 5.8 0 0 0 .7-11.5 8 8 0 0 0-15.4 2A5 5 0 0 0 10.5 26.5Z"
            fill="#E2E8F0"
          />
        </svg>
      );
    case 'fog':
      return (
        <svg width={s} height={s} viewBox="0 0 36 36" aria-hidden="true">
          <path
            d="M10 20h16a4.5 4.5 0 0 0 .5-9A6.5 6.5 0 0 0 14 12.2 4.2 4.2 0 0 0 10 20Z"
            fill="#CBD5E1"
          />
          <g stroke="#CBD5E1" strokeWidth="2.2" strokeLinecap="round">
            <line x1="8" y1="24" x2="28" y2="24" />
            <line x1="11" y1="28.5" x2="25" y2="28.5" />
          </g>
        </svg>
      );
    case 'drizzle':
      return (
        <svg width={s} height={s} viewBox="0 0 36 36" aria-hidden="true">
          <path
            d="M10 22h16a5 5 0 0 0 .6-10A7 7 0 0 0 13 13.4 4.5 4.5 0 0 0 10 22Z"
            fill="#E2E8F0"
          />
          <g stroke="#7DD3FC" strokeWidth="2.2" strokeLinecap="round">
            <line x1="13" y1="25.5" x2="12" y2="29" />
            <line x1="20" y1="25.5" x2="19" y2="29" />
          </g>
        </svg>
      );
    case 'rain':
    case 'heavy_rain':
      return (
        <svg width={s} height={s} viewBox="0 0 36 36" aria-hidden="true">
          <path
            d="M10 21.5h16a5 5 0 0 0 .6-10A7 7 0 0 0 13 12.9 4.5 4.5 0 0 0 10 21.5Z"
            fill="#CBD5E1"
          />
          <g stroke="#7DD3FC" strokeWidth="2.4" strokeLinecap="round">
            <line x1="12" y1="24.5" x2="10.2" y2="30" />
            <line x1="18" y1="24.5" x2="16.2" y2="31" />
            <line x1="24" y1="24.5" x2="22.2" y2="30" />
          </g>
        </svg>
      );
    case 'snow':
      return (
        <svg width={s} height={s} viewBox="0 0 36 36" aria-hidden="true">
          <path
            d="M10 21.5h16a5 5 0 0 0 .6-10A7 7 0 0 0 13 12.9 4.5 4.5 0 0 0 10 21.5Z"
            fill="#E2E8F0"
          />
          <circle cx="12.5" cy="27" r="1.8" fill="#E0F2FE" />
          <circle cx="18.5" cy="29" r="1.8" fill="#E0F2FE" />
          <circle cx="24" cy="26.5" r="1.8" fill="#E0F2FE" />
        </svg>
      );
    case 'thunder':
      return (
        <svg width={s} height={s} viewBox="0 0 36 36" aria-hidden="true">
          <path
            d="M10 21h16a5 5 0 0 0 .6-10A7 7 0 0 0 13 12.4 4.5 4.5 0 0 0 10 21Z"
            fill="#CBD5E1"
          />
          <polygon points="18.5,21 14,27.5 18,27.5 16.5,33 23,25.5 19,25.5" fill="#FDE047" />
        </svg>
      );
  }
}
