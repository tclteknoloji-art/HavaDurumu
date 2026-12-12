import type { AtmosphericTheme, RainVerdictStatus, WeatherIconKind } from '../types/weather';

export interface WmoDescription {
  labelTr: string;
  iconDay: WeatherIconKind;
  iconNight: WeatherIconKind;
  isPrecipCode: boolean;
}

const WMO_TABLE: Record<number, WmoDescription> = {
  0: { labelTr: 'Açık', iconDay: 'sun', iconNight: 'moon', isPrecipCode: false },
  1: { labelTr: 'Az Bulutlu', iconDay: 'partly_cloudy_day', iconNight: 'partly_cloudy_night', isPrecipCode: false },
  2: { labelTr: 'Parçalı Bulutlu', iconDay: 'partly_cloudy_day', iconNight: 'partly_cloudy_night', isPrecipCode: false },
  3: { labelTr: 'Çok Bulutlu', iconDay: 'cloudy', iconNight: 'cloudy', isPrecipCode: false },
  45: { labelTr: 'Sisli', iconDay: 'fog', iconNight: 'fog', isPrecipCode: false },
  48: { labelTr: 'Kırağılı Sis', iconDay: 'fog', iconNight: 'fog', isPrecipCode: false },
  51: { labelTr: 'Hafif Çisenti', iconDay: 'drizzle', iconNight: 'drizzle', isPrecipCode: true },
  53: { labelTr: 'Çisenti', iconDay: 'drizzle', iconNight: 'drizzle', isPrecipCode: true },
  55: { labelTr: 'Yoğun Çisenti', iconDay: 'rain', iconNight: 'rain', isPrecipCode: true },
  56: { labelTr: 'Dondurucu Çisenti', iconDay: 'drizzle', iconNight: 'drizzle', isPrecipCode: true },
  57: { labelTr: 'Yoğun Dondurucu Çisenti', iconDay: 'rain', iconNight: 'rain', isPrecipCode: true },
  61: { labelTr: 'Hafif Yağmurlu', iconDay: 'rain', iconNight: 'rain', isPrecipCode: true },
  63: { labelTr: 'Yağmurlu', iconDay: 'rain', iconNight: 'rain', isPrecipCode: true },
  65: { labelTr: 'Kuvvetli Yağmurlu', iconDay: 'heavy_rain', iconNight: 'heavy_rain', isPrecipCode: true },
  66: { labelTr: 'Dondurucu Yağmur', iconDay: 'rain', iconNight: 'rain', isPrecipCode: true },
  67: { labelTr: 'Kuvvetli Dondurucu Yağmur', iconDay: 'heavy_rain', iconNight: 'heavy_rain', isPrecipCode: true },
  71: { labelTr: 'Hafif Kar Yağışlı', iconDay: 'snow', iconNight: 'snow', isPrecipCode: true },
  73: { labelTr: 'Kar Yağışlı', iconDay: 'snow', iconNight: 'snow', isPrecipCode: true },
  75: { labelTr: 'Yoğun Kar Yağışlı', iconDay: 'snow', iconNight: 'snow', isPrecipCode: true },
  77: { labelTr: 'Kar Taneleri', iconDay: 'snow', iconNight: 'snow', isPrecipCode: true },
  80: { labelTr: 'Hafif Sağanak', iconDay: 'rain', iconNight: 'rain', isPrecipCode: true },
  81: { labelTr: 'Sağanak Yağışlı', iconDay: 'rain', iconNight: 'rain', isPrecipCode: true },
  82: { labelTr: 'Kuvvetli Sağanak', iconDay: 'heavy_rain', iconNight: 'heavy_rain', isPrecipCode: true },
  85: { labelTr: 'Hafif Kar Sağanağı', iconDay: 'snow', iconNight: 'snow', isPrecipCode: true },
  86: { labelTr: 'Yoğun Kar Sağanağı', iconDay: 'snow', iconNight: 'snow', isPrecipCode: true },
  95: { labelTr: 'Gök Gürültülü Sağanak', iconDay: 'thunder', iconNight: 'thunder', isPrecipCode: true },
  96: { labelTr: 'Dolu & Gök Gürültülü', iconDay: 'thunder', iconNight: 'thunder', isPrecipCode: true },
  99: { labelTr: 'Şiddetli Fırtına & Dolu', iconDay: 'thunder', iconNight: 'thunder', isPrecipCode: true },
};

export function describeWmoCode(
  code: number | null | undefined,
  isDay: boolean,
  cloudCoverPct = 50,
  rainVerdictOverride?: RainVerdictStatus
): { labelTr: string; icon: WeatherIconKind } {
  const entry = (code !== null && code !== undefined ? WMO_TABLE[code] : undefined) ?? WMO_TABLE[2];

  // Zero-False-Positive Guard: if our Rain Truth Engine verified the sky is DRY,
  // never paint a misleading rain/drizzle icon from an overeager NWP WMO code.
  if (rainVerdictOverride === 'dry' && entry.isPrecipCode) {
    if (cloudCoverPct >= 80) {
      return { labelTr: 'Çok Bulutlu', icon: 'cloudy' };
    }
    if (cloudCoverPct >= 35) {
      return {
        labelTr: 'Parçalı Bulutlu',
        icon: isDay ? 'partly_cloudy_day' : 'partly_cloudy_night',
      };
    }
    return {
      labelTr: isDay ? 'Az Bulutlu' : 'Açık',
      icon: isDay ? 'partly_cloudy_day' : 'moon',
    };
  }

  if (rainVerdictOverride === 'uncertain' && entry.isPrecipCode && code !== 95 && code !== 96 && code !== 99) {
    return {
      labelTr: cloudCoverPct >= 75 ? 'Çok Bulutlu · Çisenti Riski' : 'Parçalı Bulutlu · Hafif Risk',
      icon: 'cloudy',
    };
  }

  return {
    labelTr: entry.labelTr,
    icon: isDay ? entry.iconDay : entry.iconNight,
  };
}

/**
 * Returns traditional Turkish wind name (Poyraz, Lodos, Karayel, etc.) & cardinal abbreviation.
 */
export function getTurkishWindInfo(deg: number): { nameTr: string; cardinalTr: string } {
  const norm = ((deg % 360) + 360) % 360;
  if (norm >= 337.5 || norm < 22.5) return { nameTr: 'Yıldız', cardinalTr: 'K' };
  if (norm < 67.5) return { nameTr: 'Poyraz', cardinalTr: 'KD' };
  if (norm < 112.5) return { nameTr: 'Gündoğusu', cardinalTr: 'D' };
  if (norm < 157.5) return { nameTr: 'Keşişleme', cardinalTr: 'GD' };
  if (norm < 202.5) return { nameTr: 'Kıble', cardinalTr: 'G' };
  if (norm < 247.5) return { nameTr: 'Lodos', cardinalTr: 'GB' };
  if (norm < 292.5) return { nameTr: 'Günbatısı', cardinalTr: 'B' };
  return { nameTr: 'Karayel', cardinalTr: 'KB' };
}

export function getDewPointComfortTr(dewPointC: number): string {
  if (dewPointC < 5) return 'Kuru & Serin';
  if (dewPointC < 12) return 'Ferah';
  if (dewPointC < 16) return 'Rahat';
  if (dewPointC < 20) return 'Hafif Nemli';
  if (dewPointC < 23) return 'Bunaltıcı';
  return 'Aşırı Bunaltıcı';
}

export function getUvLabelTr(uv: number): string {
  if (uv < 3) return 'Düşük';
  if (uv < 6) return 'Orta';
  if (uv < 8) return 'Yüksek';
  if (uv < 11) return 'Çok Yüksek';
  return 'Aşırı';
}

export function selectAtmosphericTheme(params: {
  isDay: boolean;
  cloudCoverPct: number;
  rainStatus: RainVerdictStatus;
  localHour: number;
  sunriseHour?: number;
  sunsetHour?: number;
}): AtmosphericTheme {
  const { isDay, cloudCoverPct, rainStatus, localHour, sunriseHour = 7, sunsetHour = 18 } = params;

  if (rainStatus === 'raining') {
    return 'rain_storm';
  }
  if (!isDay) {
    return 'night_clear';
  }
  // Golden-hour / dusk transition (~1 hour around sunrise or sunset)
  if (Math.abs(localHour - sunsetHour) <= 0.85 || Math.abs(localHour - sunriseHour) <= 0.6) {
    return 'sunset_dusk';
  }
  if (cloudCoverPct >= 68) {
    return 'day_cloudy';
  }
  return 'day_clear';
}

export const THEME_TOP_COLORS: Record<AtmosphericTheme, string> = {
  day_clear: '#0F4C81',
  day_cloudy: '#334155',
  sunset_dusk: '#3B1D5E',
  night_clear: '#0B1120',
  rain_storm: '#1E293B',
};
