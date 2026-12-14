import type { ModelId } from '../types/weather';

export interface OpenMeteoMultiModelResponse {
  latitude: number;
  longitude: number;
  timezone: string;
  utc_offset_seconds: number;
  current: Record<string, number | string | null>;
  hourly: {
    time: string[];
    [key: string]: Array<number | string | null>;
  };
  daily: {
    time: string[];
    [key: string]: Array<number | string | null>;
  };
}

export const CONSENSUS_MODELS: ReadonlyArray<{
  id: ModelId;
  label: string;
  shortLabel: string;
  resolution: string;
}> = [
  { id: 'icon_eu', label: 'DWD ICON-EU', shortLabel: 'ICON-EU', resolution: '7 km' },
  { id: 'ecmwf_ifs025', label: 'ECMWF IFS', shortLabel: 'ECMWF', resolution: '9–25 km' },
  { id: 'gfs_seamless', label: 'NOAA GFS', shortLabel: 'GFS', resolution: '13 km' },
  {
    id: 'meteofrance_arpege_europe',
    label: 'Météo-France ARPEGE',
    shortLabel: 'ARPEGE',
    resolution: '10 km',
  },
];

const MODEL_QUERY_LIST = [
  'best_match',
  'icon_eu',
  'ecmwf_ifs025',
  'gfs_seamless',
  'meteofrance_arpege_europe',
].join(',');

const CURRENT_VARS = [
  'temperature_2m',
  'relative_humidity_2m',
  'dew_point_2m',
  'apparent_temperature',
  'is_day',
  'precipitation',
  'rain',
  'showers',
  'weather_code',
  'cloud_cover',
  'pressure_msl',
  'wind_speed_10m',
  'wind_direction_10m',
  'wind_gusts_10m',
  'direct_radiation',
  'diffuse_radiation',
  'shortwave_radiation',
].join(',');

const HOURLY_VARS = [
  'temperature_2m',
  'relative_humidity_2m',
  'dew_point_2m',
  'precipitation_probability',
  'precipitation',
  'rain',
  'showers',
  'weather_code',
  'cloud_cover',
  'wind_speed_10m',
  'wind_direction_10m',
  'wind_gusts_10m',
  'uv_index',
  'direct_radiation',
  'diffuse_radiation',
  'is_day',
].join(',');

const DAILY_VARS = [
  'weather_code',
  'temperature_2m_max',
  'temperature_2m_min',
  'apparent_temperature_max',
  'apparent_temperature_min',
  'sunrise',
  'sunset',
  'uv_index_max',
  'precipitation_sum',
  'precipitation_probability_max',
  'wind_speed_10m_max',
  'wind_gusts_10m_max',
  'wind_direction_10m_dominant',
].join(',');

export async function fetchOpenMeteoMultiModel(
  lat: number,
  lon: number,
  signal?: AbortSignal
): Promise<OpenMeteoMultiModelResponse> {
  const buildUrl = (models: string) => {
    const url = new URL('https://api.open-meteo.com/v1/forecast');
    url.searchParams.set('latitude', lat.toFixed(4));
    url.searchParams.set('longitude', lon.toFixed(4));
    url.searchParams.set('models', models);
    url.searchParams.set('current', CURRENT_VARS);
    url.searchParams.set('hourly', HOURLY_VARS);
    url.searchParams.set('daily', DAILY_VARS);
    url.searchParams.set('timezone', 'auto');
    url.searchParams.set('forecast_days', '7');
    return url.toString();
  };

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 9000);
  const onAbort = () => controller.abort();
  signal?.addEventListener('abort', onAbort, { once: true });

  try {
    let res = await fetch(buildUrl(MODEL_QUERY_LIST), { signal: controller.signal });
    if (res.status === 429) {
      // Lightweight single-model fallback on shared NAT / rate-limited IPs
      res = await fetch(buildUrl('best_match'), { signal: controller.signal });
    }
    if (!res.ok) {
      throw new Error(`Open-Meteo HTTP ${res.status}`);
    }
    const data = (await res.json()) as OpenMeteoMultiModelResponse;
    if (!data?.hourly?.time || !data?.daily?.time) {
      throw new Error('Open-Meteo eksik yanıt döndü');
    }
    return data;
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener('abort', onAbort);
  }
}

export function getSeriesNumbers(
  container: Record<string, Array<number | string | null>>,
  baseKey: string,
  modelSuffix?: string
): Array<number | null> {
  const key = modelSuffix ? `${baseKey}_${modelSuffix}` : baseKey;
  const arr = container[key] ?? container[`${baseKey}_best_match`] ?? container[baseKey];
  if (!Array.isArray(arr)) return [];
  return arr.map((v) => (typeof v === 'number' && !Number.isNaN(v) ? v : null));
}

export function getExactModelSeriesNumbers(
  container: Record<string, Array<number | string | null>>,
  baseKey: string,
  modelId: ModelId
): Array<number | null> {
  const arr = container[`${baseKey}_${modelId}`];
  if (!Array.isArray(arr)) return [];
  return arr.map((v) => (typeof v === 'number' && !Number.isNaN(v) ? v : null));
}
