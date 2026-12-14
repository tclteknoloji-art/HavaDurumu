import type {
  AirQualityData,
  CurrentConditions,
  DailyForecastItem,
  DayPartSummary,
  HourlyForecastItem,
  RadarVerification,
  SavedLocation,
  WeatherViewModel,
} from '../types/weather';
import { fetchAirQuality } from '../services/airQuality';
import {
  CONSENSUS_MODELS,
  fetchOpenMeteoMultiModel,
  getExactModelSeriesNumbers,
  getSeriesNumbers,
  type OpenMeteoMultiModelResponse,
} from '../services/openMeteo';
import { createUnavailableRadar, verifyLiveRadarAtLocation } from '../services/rainViewer';
import { computeSmartActivities } from './activities';
import { computeOutdoorFeelsLike } from './feelsLike';
import {
  computeCalibratedHourPrecip,
  evaluateRainConsensus,
  type ModelHourlySeries,
} from './rainConsensus';
import {
  describeWmoCode,
  getDewPointComfortTr,
  getTurkishWindInfo,
  getUvLabelTr,
  selectAtmosphericTheme,
} from './wmoCodes';

function numOr(val: unknown, fallback: number): number {
  return typeof val === 'number' && !Number.isNaN(val) ? val : fallback;
}

function round1(n: number): number {
  return Math.round(n * 10) / 10;
}

function findCurrentHourIndex(hourlyTimes: string[], currentIso?: unknown): number {
  if (typeof currentIso === 'string' && currentIso.length >= 13) {
    const hourPrefix = currentIso.slice(0, 13); // YYYY-MM-DDTHH
    const idx = hourlyTimes.findIndex((t) => t.startsWith(hourPrefix));
    if (idx >= 0) return idx;
  }
  return 0;
}

function extractTimeHHMM(iso: unknown): string {
  if (typeof iso !== 'string') return '--:--';
  const idx = iso.indexOf('T');
  return idx >= 0 ? iso.slice(idx + 1, idx + 6) : iso.slice(0, 5);
}

function parseHourFloat(iso: unknown, fallback: number): number {
  const hhmm = extractTimeHHMM(iso);
  const [hStr, mStr] = hhmm.split(':');
  const h = Number(hStr);
  const m = Number(mStr);
  if (Number.isNaN(h) || Number.isNaN(m)) return fallback;
  return h + m / 60;
}

const TR_SHORT_DAYS = ['Paz', 'Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt'];

function formatTurkishDayLabel(isoDate: string, idx: number): string {
  if (idx === 0) return 'Bugün';
  if (idx === 1) return 'Yarın';
  const [y, m, d] = isoDate.split('-').map(Number);
  if (!y || !m || !d) return isoDate;
  const date = new Date(Date.UTC(y, m - 1, d, 12, 0, 0));
  return TR_SHORT_DAYS[date.getUTCDay()] ?? isoDate;
}

export function buildWeatherViewModel(
  location: SavedLocation,
  raw: OpenMeteoMultiModelResponse,
  radar: RadarVerification,
  airQuality: AirQualityData | null = null
): WeatherViewModel {
  const hourly = raw.hourly;
  const daily = raw.daily;
  const cur = raw.current ?? {};
  const hourlyTimes = hourly.time ?? [];
  const dailyTimes = daily.time ?? [];

  const currentHourIndex = findCurrentHourIndex(hourlyTimes, cur.time);

  // Extract best_match / primary hourly series
  const hTemp = getSeriesNumbers(hourly, 'temperature_2m', 'best_match');
  const hRh = getSeriesNumbers(hourly, 'relative_humidity_2m', 'best_match');
  const hDew = getSeriesNumbers(hourly, 'dew_point_2m', 'best_match');
  const hWind = getSeriesNumbers(hourly, 'wind_speed_10m', 'best_match');
  const hGust = getSeriesNumbers(hourly, 'wind_gusts_10m', 'best_match');
  const hWindDir = getSeriesNumbers(hourly, 'wind_direction_10m', 'best_match');
  const hCloud = getSeriesNumbers(hourly, 'cloud_cover', 'best_match');
  const hUv = getSeriesNumbers(hourly, 'uv_index', 'best_match');
  const hDirect = getSeriesNumbers(hourly, 'direct_radiation', 'best_match');
  const hDiffuse = getSeriesNumbers(hourly, 'diffuse_radiation', 'best_match');
  const hIsDay = getSeriesNumbers(hourly, 'is_day', 'best_match');
  const hWmo = getSeriesNumbers(hourly, 'weather_code', 'best_match');

  // Extract per-model series for our 4 independent consensus models
  const modelSeries: ModelHourlySeries[] = CONSENSUS_MODELS.map((meta) => {
    const precipMm = getExactModelSeriesNumbers(hourly, 'precipitation', meta.id);
    const rainMm = getExactModelSeriesNumbers(hourly, 'rain', meta.id);
    const showersMm = getExactModelSeriesNumbers(hourly, 'showers', meta.id);
    const rainPlusShowersMm = precipMm.map((p, i) => {
      const r = rainMm[i];
      const s = showersMm[i];
      if (r === null && s === null) return p;
      return (r ?? 0) + (s ?? 0);
    });

    return {
      id: meta.id,
      label: meta.label,
      shortLabel: meta.shortLabel,
      resolution: meta.resolution,
      precipMm,
      rainPlusShowersMm,
      precipProbPct: getExactModelSeriesNumbers(hourly, 'precipitation_probability', meta.id),
      tempC: getExactModelSeriesNumbers(hourly, 'temperature_2m', meta.id),
      windKmh: getExactModelSeriesNumbers(hourly, 'wind_speed_10m', meta.id),
      wmoCode: getExactModelSeriesNumbers(hourly, 'weather_code', meta.id),
    };
  });

  // Current physical observations
  const airTempC = numOr(cur.temperature_2m, hTemp[currentHourIndex] ?? 15);
  const humidityPct = numOr(cur.relative_humidity_2m, hRh[currentHourIndex] ?? 65);
  const dewPointC = numOr(cur.dew_point_2m, hDew[currentHourIndex] ?? airTempC - 4);
  const windKmh = numOr(cur.wind_speed_10m, hWind[currentHourIndex] ?? 10);
  const gustKmh = numOr(cur.wind_gusts_10m, hGust[currentHourIndex] ?? windKmh);
  const windDirDeg = numOr(cur.wind_direction_10m, hWindDir[currentHourIndex] ?? 0);
  const cloudCoverPct = numOr(cur.cloud_cover, hCloud[currentHourIndex] ?? 50);
  const pressureHpa = Math.round(numOr(cur.pressure_msl, 1015));
  const uvIndex = round1(hUv[currentHourIndex] ?? 0);
  const directRadiationWm2 = numOr(cur.direct_radiation, hDirect[currentHourIndex] ?? 0);
  const diffuseRadiationWm2 = numOr(cur.diffuse_radiation, hDiffuse[currentHourIndex] ?? 0);
  const isDay = numOr(cur.is_day, hIsDay[currentHourIndex] ?? 1) === 1;
  const rawWmoCode = numOr(cur.weather_code, hWmo[currentHourIndex] ?? 2);

  // 1. Evaluate Zero-False-Positive Rain Consensus Engine
  const rain = evaluateRainConsensus({
    currentHourIndex,
    hourlyIsoTimes: hourlyTimes,
    airTempC,
    dewPointC,
    humidityPct,
    cloudCoverPct,
    gustKmh,
    radar,
    models: modelSeries,
  });

  // 2. Evaluate Outdoor Feels-Like Engine (Sun vs Shade + Gusts + Clothing)
  const feelsLike = computeOutdoorFeelsLike({
    airTempC,
    humidityPct,
    windKmh,
    gustKmh,
    windDirDeg,
    directRadiationWm2,
    diffuseRadiationWm2,
    isDay,
  });

  // 3. Build Current Conditions (overriding false-positive WMO rain icons!)
  const dTempMax = getSeriesNumbers(daily, 'temperature_2m_max', 'best_match');
  const dTempMin = getSeriesNumbers(daily, 'temperature_2m_min', 'best_match');
  const dAppMax = getSeriesNumbers(daily, 'apparent_temperature_max', 'best_match');
  const dAppMin = getSeriesNumbers(daily, 'apparent_temperature_min', 'best_match');
  const dPrecipSum = getSeriesNumbers(daily, 'precipitation_sum', 'best_match');
  const dPrecipProb = getSeriesNumbers(daily, 'precipitation_probability_max', 'best_match');
  const dWindMax = getSeriesNumbers(daily, 'wind_speed_10m_max', 'best_match');
  const dGustMax = getSeriesNumbers(daily, 'wind_gusts_10m_max', 'best_match');
  const dWindDir = getSeriesNumbers(daily, 'wind_direction_10m_dominant', 'best_match');
  const dUvMax = getSeriesNumbers(daily, 'uv_index_max', 'best_match');
  const dWmo = getSeriesNumbers(daily, 'weather_code', 'best_match');
  const dSunrise = (daily.sunrise_best_match ?? daily.sunrise ?? []) as Array<string | null>;
  const dSunset = (daily.sunset_best_match ?? daily.sunset ?? []) as Array<string | null>;

  const describedCurrent = describeWmoCode(rawWmoCode, isDay, cloudCoverPct, rain.status);
  const windInfo = getTurkishWindInfo(windDirDeg);

  const todayHighC = round1(dTempMax[0] ?? Math.max(airTempC, airTempC + 2));
  const todayLowC = round1(dTempMin[0] ?? Math.min(airTempC, airTempC - 3));
  const sunriseLabel = extractTimeHHMM(dSunrise[0]);
  const sunsetLabel = extractTimeHHMM(dSunset[0]);

  const current: CurrentConditions = {
    airTempC: round1(airTempC),
    humidityPct: Math.round(humidityPct),
    dewPointC: round1(dewPointC),
    dewPointComfortTr: getDewPointComfortTr(dewPointC),
    windKmh: Math.round(windKmh),
    gustKmh: Math.round(gustKmh),
    windDirDeg: Math.round(windDirDeg),
    windNameTr: windInfo.nameTr,
    windCardinalTr: windInfo.cardinalTr,
    cloudCoverPct: Math.round(cloudCoverPct),
    pressureHpa,
    uvIndex,
    uvLabelTr: getUvLabelTr(uvIndex),
    directRadiationWm2: Math.round(directRadiationWm2),
    diffuseRadiationWm2: Math.round(diffuseRadiationWm2),
    isDay,
    wmoCode: rawWmoCode,
    conditionTr: describedCurrent.labelTr,
    icon: describedCurrent.icon,
    todayHighC,
    todayLowC,
    sunriseLabel,
    sunsetLabel,
  };

  // 4. Build Full 7-Day Hourly Items (single pass over already-fetched 168h array — zero extra API calls!)
  const allHourlyItems: HourlyForecastItem[] = hourlyTimes.map((isoTime, i) => {
    const isNow = i === currentHourIndex;
    const hT = hTemp[i] ?? airTempC;
    const hR = hRh[i] ?? humidityPct;
    const hW = hWind[i] ?? windKmh;
    const hG = hGust[i] ?? hW;
    const hDir = hWindDir[i] ?? windDirDeg;
    const hC = hCloud[i] ?? cloudCoverPct;
    const hD = hDirect[i] ?? 0;
    const hDf = hDiffuse[i] ?? 0;
    const hDay = (hIsDay[i] ?? (isDay ? 1 : 0)) === 1;
    const hCode = hWmo[i] ?? rawWmoCode;

    const fl = computeOutdoorFeelsLike({
      airTempC: hT,
      humidityPct: hR,
      windKmh: hW,
      gustKmh: hG,
      windDirDeg: hDir,
      directRadiationWm2: hD,
      diffuseRadiationWm2: hDf,
      isDay: hDay,
    });

    const calPrecip = computeCalibratedHourPrecip(i, modelSeries);
    const hourRainStatus = isNow
      ? rain.status
      : calPrecip.medianMm >= 0.25 && calPrecip.probPct >= 35
        ? 'raining'
        : calPrecip.medianMm >= 0.15 && calPrecip.probPct >= 30
          ? 'uncertain'
          : 'dry';

    const desc = describeWmoCode(hCode, hDay, hC, hourRainStatus);

    return {
      isoTime,
      hourLabel: isNow ? 'Şimdi' : extractTimeHHMM(isoTime),
      isNow,
      isDay: hDay,
      airTempC: round1(hT),
      feelsLikeC: fl.outdoorC,
      shadeFeelsLikeC: fl.shadeC,
      sunFeelsLikeC: fl.sunC,
      precipProbPct: isNow ? rain.horizons[0].probabilityPct : calPrecip.probPct,
      precipMm: calPrecip.medianMm,
      precipMinMm: calPrecip.minMm,
      precipMaxMm: calPrecip.maxMm,
      windKmh: Math.round(hW),
      gustKmh: Math.round(hG),
      windDirDeg: Math.round(hDir),
      icon: desc.icon,
      conditionTr: desc.labelTr,
    };
  });

  // Next 24 hours rolling strip (for RainTruthCard 12h chart & backward compatibility)
  const hourlyForecast: HourlyForecastItem[] = allHourlyItems.slice(
    currentHourIndex,
    Math.min(allHourlyItems.length, currentHourIndex + 24)
  );

  // Per-day hourly slices for Bugün / Yarın / 3. Gün..7. Gün tabs
  const hourlyByDay: Record<string, HourlyForecastItem[]> = {};

  // 5. Build 7-Day Forecast with honest daytime icons, Sabah/Öğle/Akşam/Gece parts & day plan summary
  const dailyForecast: DailyForecastItem[] = dailyTimes.slice(0, 7).map((isoDate, dayIdx) => {
    const dayIndices: number[] = [];
    const daytimeIndices: number[] = [];
    const nightIndices: number[] = [];

    for (let i = 0; i < hourlyTimes.length; i++) {
      if (hourlyTimes[i].startsWith(isoDate)) {
        dayIndices.push(i);
        const hr = Number(hourlyTimes[i].slice(11, 13));
        if (hr >= 7 && hr <= 21) {
          daytimeIndices.push(i);
        } else {
          nightIndices.push(i);
        }
      }
    }

    const fullDayHours = dayIndices.map((idx) => allHourlyItems[idx]);
    if (dayIdx === 0) {
      const remainingToday = dayIndices
        .filter((idx) => idx >= currentHourIndex)
        .map((idx) => allHourlyItems[idx]);
      hourlyByDay[isoDate] = remainingToday.length >= 4 ? remainingToday : hourlyForecast.slice(0, 12);
    } else {
      hourlyByDay[isoDate] = fullDayHours;
    }

    let daytimePrecipSum = 0;
    let daytimeMaxProb = 0;
    let daytimeAvgCloud = 45;
    if (daytimeIndices.length > 0) {
      let cloudAcc = 0;
      for (const idx of daytimeIndices) {
        const item = allHourlyItems[idx];
        daytimePrecipSum += item.precipMm;
        if (item.precipProbPct > daytimeMaxProb) daytimeMaxProb = item.precipProbPct;
        cloudAcc += hCloud[idx] ?? 50;
      }
      daytimeAvgCloud = cloudAcc / daytimeIndices.length;
    }

    let nightPrecipSum = 0;
    let nightMaxProb = 0;
    for (const idx of nightIndices) {
      const item = allHourlyItems[idx];
      nightPrecipSum += item.precipMm;
      if (item.precipProbPct > nightMaxProb) nightMaxProb = item.precipProbPct;
    }

    const totalPrecip = round1(dPrecipSum[dayIdx] ?? daytimePrecipSum + nightPrecipSum);
    const totalProb = Math.round(
      Math.max(dPrecipProb[dayIdx] ?? 0, daytimeMaxProb, nightMaxProb)
    );

    const daytimeIsDry = daytimeIndices.length > 0 && daytimePrecipSum < 0.4 && daytimeMaxProb < 35;
    const rawDayWmo = dWmo[dayIdx] ?? 2;
    const describedDay = describeWmoCode(
      rawDayWmo,
      true,
      daytimeAvgCloud,
      daytimeIsDry ? 'dry' : undefined
    );

    const overnightNoteTr =
      daytimeIsDry && (nightMaxProb >= 25 || nightPrecipSum >= 0.3)
        ? `Gündüz kuru · gece kısa süreli yağış riski (%${Math.round(nightMaxProb)})`
        : null;

    let flMin = round1(dAppMin[dayIdx] ?? (dTempMin[dayIdx] ?? airTempC) - 2);
    let flMax = round1(dAppMax[dayIdx] ?? dTempMax[dayIdx] ?? airTempC);
    if (fullDayHours.length > 0) {
      const flValues = fullDayHours.map((h) => h.feelsLikeC);
      flMin = round1(Math.min(...flValues));
      flMax = round1(Math.max(...flValues));
    }

    // Build 4 crisp day parts (Sabah 08:00, Öğle 13:00, Akşam 19:00, Gece 23:00)
    const pickHour = (targetHr: number): HourlyForecastItem | undefined =>
      fullDayHours.find((h) => Number(h.isoTime.slice(11, 13)) === targetHr) ??
      fullDayHours[Math.min(fullDayHours.length - 1, Math.max(0, targetHr))];

    const partDefs: Array<{ key: DayPartSummary['key']; labelTr: string; hr: number }> = [
      { key: 'morning', labelTr: 'Sabah', hr: 8 },
      { key: 'noon', labelTr: 'Öğle', hr: 13 },
      { key: 'evening', labelTr: 'Akşam', hr: 19 },
      { key: 'night', labelTr: 'Gece', hr: 23 },
    ];
    const dayParts: DayPartSummary[] = partDefs
      .map((def) => {
        const item = pickHour(def.hr);
        if (!item) return null;
        return {
          key: def.key,
          labelTr: def.labelTr,
          feelsLikeC: item.feelsLikeC,
          airTempC: item.airTempC,
          precipProbPct: item.precipProbPct,
          icon: item.icon,
        };
      })
      .filter((x): x is DayPartSummary => Boolean(x));

    // Build natural 1-sentence Turkish plan summary for Bugün / Yarın / future days
    const dayLabel = formatTurkishDayLabel(isoDate, dayIdx);
    const planSummaryTr = buildDayPlanSummaryTr({
      dayLabel,
      isToday: dayIdx === 0,
      hours: hourlyByDay[isoDate],
      dayParts,
      flMin,
      flMax,
      daytimeIsDry,
      daytimeMaxProb,
      windMaxKmh: Math.round(dWindMax[dayIdx] ?? windKmh),
    });

    return {
      isoDate,
      dayLabel,
      isToday: dayIdx === 0,
      minTempC: round1(dTempMin[dayIdx] ?? todayLowC),
      maxTempC: round1(dTempMax[dayIdx] ?? todayHighC),
      feelsLikeMinC: flMin,
      feelsLikeMaxC: flMax,
      precipProbPct: daytimeIsDry && nightMaxProb < 20 ? Math.min(totalProb, 15) : totalProb,
      precipSumMm: totalPrecip,
      windMaxKmh: Math.round(dWindMax[dayIdx] ?? windKmh),
      gustMaxKmh: Math.round(dGustMax[dayIdx] ?? gustKmh),
      windDirDeg: Math.round(dWindDir[dayIdx] ?? windDirDeg),
      uvMax: round1(dUvMax[dayIdx] ?? uvIndex),
      sunriseIso: dSunrise[dayIdx] ?? '',
      sunsetIso: dSunset[dayIdx] ?? '',
      icon: describedDay.icon,
      conditionTr: describedDay.labelTr,
      overnightNoteTr,
      planSummaryTr,
      dayParts,
    };
  });

  const localHour = parseHourFloat(cur.time ?? hourlyTimes[currentHourIndex], 12);
  const sunriseHour = parseHourFloat(dSunrise[0], 7);
  const sunsetHour = parseHourFloat(dSunset[0], 18);

  const theme = selectAtmosphericTheme({
    isDay,
    cloudCoverPct,
    rainStatus: rain.status,
    localHour,
    sunriseHour,
    sunsetHour,
  });

  const activities = computeSmartActivities({
    current,
    feelsLike,
    rain,
    airQuality,
    daily: dailyForecast,
  });

  return {
    location,
    fetchedAtIso: new Date().toISOString(),
    timezone: raw.timezone ?? 'Europe/Istanbul',
    theme,
    current,
    feelsLike,
    rain,
    airQuality,
    activities,
    hourly: hourlyForecast,
    hourlyByDay,
    daily: dailyForecast,
  };
}

function buildDayPlanSummaryTr(p: {
  dayLabel: string;
  isToday: boolean;
  hours: HourlyForecastItem[];
  dayParts: DayPartSummary[];
  flMin: number;
  flMax: number;
  daytimeIsDry: boolean;
  daytimeMaxProb: number;
  windMaxKmh: number;
}): string {
  const morning = p.dayParts.find((d) => d.key === 'morning');
  const noon = p.dayParts.find((d) => d.key === 'noon');
  const peakRainHour = p.hours.reduce<HourlyForecastItem | null>((best, h) => {
    if (h.precipProbPct < 35 && h.precipMm < 0.25) return best;
    if (!best || h.precipProbPct > best.precipProbPct) return h;
    return best;
  }, null);

  const prefix = p.isToday
    ? `Kalan saatlerde His ${Math.round(p.flMin)}°–${Math.round(p.flMax)}°`
    : morning && noon
      ? `Sabah çıkışta His ${Math.round(morning.feelsLikeC)}°, öğlen ${Math.round(noon.feelsLikeC)}°`
      : `Gün boyu His ${Math.round(p.flMin)}°–${Math.round(p.flMax)}°`;

  if (peakRainHour && !p.daytimeIsDry) {
    const startHr = peakRainHour.isNow ? 'şu an' : `${peakRainHour.hourLabel} civarı`;
    return `${prefix} · ${startHr} %${peakRainHour.precipProbPct} yağış riski — şemsiye planlayın.`;
  }

  if (p.windMaxKmh >= 32) {
    return `${prefix} · Gün boyu kuru ama rüzgarlı (${p.windMaxKmh} km/sa) — rüzgarlık önerilir.`;
  }

  if (p.flMin <= 5) {
    return `${prefix} · Yağışsız ama soğuk — kalın montla çıkmanız iyi olur.`;
  }

  return `${prefix} · Gün boyu kuru ve rahat — dışarı planları için uygun.`;
}

/**
 * Fetches Open-Meteo multi-model NWP data, RainViewer live z=7 radar, and
 * Open-Meteo Air Quality & Pollen in parallel, assembling the complete WeatherViewModel.
 */
export async function fetchCompleteWeather(
  location: SavedLocation,
  signal?: AbortSignal
): Promise<WeatherViewModel> {
  const [openMeteoRes, radarRes, airQualityRes] = await Promise.all([
    fetchOpenMeteoMultiModel(location.lat, location.lon, signal),
    verifyLiveRadarAtLocation(location.lat, location.lon, signal).catch(() =>
      createUnavailableRadar()
    ),
    fetchAirQuality(location.lat, location.lon, signal).catch(() => null),
  ]);

  return buildWeatherViewModel(location, openMeteoRes, radarRes, airQualityRes);
}
