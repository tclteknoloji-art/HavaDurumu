export type AtmosphericTheme =
  | 'day_clear'
  | 'day_cloudy'
  | 'sunset_dusk'
  | 'night_clear'
  | 'rain_storm';

export type WeatherIconKind =
  | 'sun'
  | 'moon'
  | 'partly_cloudy_day'
  | 'partly_cloudy_night'
  | 'cloudy'
  | 'fog'
  | 'drizzle'
  | 'rain'
  | 'heavy_rain'
  | 'snow'
  | 'thunder';

export interface SavedLocation {
  id: string;
  name: string; // e.g., "Avcılar"
  province: string; // e.g., "İstanbul"
  neighborhood?: string; // e.g., "Merkez Mahallesi"
  country?: string;
  lat: number;
  lon: number;
  isCurrentGps?: boolean;
}

export interface ThermalFactorChip {
  key: 'wind' | 'sun' | 'humidity';
  label: string;
  detail: string;
  deltaC: number;
  tone: 'cool' | 'warm' | 'neutral';
}

export interface FeelsLikeResult {
  outdoorC: number;
  shadeC: number;
  sunC: number;
  airTempC: number;
  sunShadeGapC: number;
  showSunShadeSplit: boolean;
  effectiveWindKmh: number;
  absorbedSolarWm2: number;
  comfortLabel: string;
  headlineSummary: string;
  clothingAdvice: string;
  factors: ThermalFactorChip[];
}

export type RadarStatus =
  | 'RADAR_CONFIRMED_RAIN'
  | 'RADAR_LIGHT_DRIZZLE'
  | 'RADAR_APPROACHING'
  | 'RADAR_DRY'
  | 'RADAR_UNAVAILABLE';

export interface RadarFrame {
  time: number; // unix seconds
  path: string;
}

export interface RadarVerification {
  status: RadarStatus;
  localDbz: number;
  nearbyDbz: number;
  nearbyWetCoverage: number; // 0..1
  frameTimeUnix: number | null;
  host: string | null;
  frames: RadarFrame[];
  tileCoords: { z: number; tx: number; ty: number; px: number; py: number } | null;
  summaryTr: string;
}

export type ModelId = 'icon_eu' | 'ecmwf_ifs025' | 'gfs_seamless' | 'meteofrance_arpege_europe';

export interface ModelCurrentVote {
  id: ModelId;
  label: string;
  shortLabel: string;
  resolution: string;
  available: boolean;
  currentPrecipMm: number | null;
  next6hPrecipMm: number | null;
  next6hProbPct: number | null;
  tempC: number | null;
  windKmh: number | null;
  wmoCode: number | null;
  vote: 'wet' | 'trace' | 'dry' | 'unavailable';
  virgaDowngraded: boolean;
}

export type RainVerdictStatus = 'dry' | 'uncertain' | 'raining';

export interface RainHorizonRisk {
  key: '1h' | '3h' | '6h' | 'today';
  label: string;
  probabilityPct: number;
  minMm: number;
  maxMm: number;
  medianMm: number;
}

export interface RainConsensusResult {
  status: RainVerdictStatus;
  headlineTr: string;
  sublineTr: string;
  umbrellaVerdictTr: string;
  consensusBadgeTr: string;
  wetModelCount: number;
  availableModelCount: number;
  medianCurrentPrecipMm: number;
  falsePositiveFiltered: boolean;
  falsePositiveNoteTr: string | null;
  radar: RadarVerification;
  models: ModelCurrentVote[];
  horizons: RainHorizonRisk[];
  peakWindowTr: string;
  shouldShowMgmLink: boolean;
}

export interface HourlyForecastItem {
  isoTime: string;
  hourLabel: string;
  isNow: boolean;
  isDay: boolean;
  airTempC: number;
  feelsLikeC: number;
  shadeFeelsLikeC: number;
  sunFeelsLikeC: number;
  precipProbPct: number;
  precipMm: number;
  precipMinMm: number;
  precipMaxMm: number;
  windKmh: number;
  gustKmh: number;
  windDirDeg: number;
  icon: WeatherIconKind;
  conditionTr: string;
}

export interface DayPartSummary {
  key: 'morning' | 'noon' | 'evening' | 'night';
  labelTr: string;
  feelsLikeC: number;
  airTempC: number;
  precipProbPct: number;
  icon: WeatherIconKind;
}

export interface DailyForecastItem {
  isoDate: string;
  dayLabel: string;
  isToday: boolean;
  minTempC: number;
  maxTempC: number;
  feelsLikeMinC: number;
  feelsLikeMaxC: number;
  precipProbPct: number;
  precipSumMm: number;
  windMaxKmh: number;
  gustMaxKmh: number;
  windDirDeg: number;
  uvMax: number;
  sunriseIso: string;
  sunsetIso: string;
  icon: WeatherIconKind;
  conditionTr: string;
  overnightNoteTr: string | null;
  planSummaryTr?: string;
  dayParts?: DayPartSummary[];
}

export interface CurrentConditions {
  airTempC: number;
  humidityPct: number;
  dewPointC: number;
  dewPointComfortTr: string;
  windKmh: number;
  gustKmh: number;
  windDirDeg: number;
  windNameTr: string;
  windCardinalTr: string;
  cloudCoverPct: number;
  pressureHpa: number;
  uvIndex: number;
  uvLabelTr: string;
  directRadiationWm2: number;
  diffuseRadiationWm2: number;
  isDay: boolean;
  wmoCode: number;
  conditionTr: string;
  icon: WeatherIconKind;
  todayHighC: number;
  todayLowC: number;
  sunriseLabel: string;
  sunsetLabel: string;
}

export interface PollenItem {
  key: string;
  labelTr: string;
  value: number; // grains/m³
  levelTr: 'Yok' | 'Düşük' | 'Orta' | 'Yüksek';
}

export interface AirQualityData {
  europeanAqi: number;
  categoryTr: string;
  tone: 'good' | 'fair' | 'moderate' | 'poor' | 'very_poor';
  adviceTr: string;
  pm25: number;
  pm10: number;
  no2: number;
  ozone: number;
  pollenLevelTr: 'Yok' | 'Düşük' | 'Orta' | 'Yüksek';
  pollenSummaryTr: string;
  pollens: PollenItem[];
}

export interface ActivityRecommendation {
  id: 'run_walk' | 'car_wash' | 'laundry' | 'commute';
  titleTr: string;
  verdictTr: string;
  detailTr: string;
  tone: 'great' | 'caution' | 'avoid';
}

export interface WeatherViewModel {
  location: SavedLocation;
  fetchedAtIso: string;
  timezone: string;
  theme: AtmosphericTheme;
  current: CurrentConditions;
  feelsLike: FeelsLikeResult;
  rain: RainConsensusResult;
  airQuality: AirQualityData | null;
  activities: ActivityRecommendation[];
  hourly: HourlyForecastItem[];
  hourlyByDay?: Record<string, HourlyForecastItem[]>;
  daily: DailyForecastItem[];
  isFromCache?: boolean;
}

export interface RealityCheckRecord {
  id: string;
  timestampIso: string;
  locationName: string;
  userObserved: 'dry' | 'rain';
  appVerdict: RainVerdictStatus;
  modelVotes: Record<string, 'wet' | 'trace' | 'dry' | 'unavailable'>;
}
