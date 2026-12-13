import { describe, expect, it } from 'vitest';
import { computeSmartActivities } from '../../src/engine/activities';
import { computeOutdoorFeelsLike } from '../../src/engine/feelsLike';
import { classifyEuropeanAqi, parseAirQualityResponse } from '../../src/services/airQuality';
import type { CurrentConditions, DailyForecastItem, RainConsensusResult } from '../../src/types/weather';

function makeCurrent(overrides: Partial<CurrentConditions> = {}): CurrentConditions {
  return {
    airTempC: 19,
    humidityPct: 58,
    dewPointC: 10.5,
    dewPointComfortTr: 'Ferah',
    windKmh: 12,
    gustKmh: 18,
    windDirDeg: 45,
    windNameTr: 'Poyraz',
    windCardinalTr: 'KD',
    cloudCoverPct: 25,
    pressureHpa: 1018,
    uvIndex: 4,
    uvLabelTr: 'Orta',
    directRadiationWm2: 450,
    diffuseRadiationWm2: 110,
    isDay: true,
    wmoCode: 1,
    conditionTr: 'Az Bulutlu',
    icon: 'partly_cloudy_day',
    todayHighC: 21,
    todayLowC: 12,
    sunriseLabel: '07:10',
    sunsetLabel: '18:30',
    ...overrides,
  };
}

function makeRain(status: RainConsensusResult['status'], probToday = 10, prob6h = 10, prob3h = 5): RainConsensusResult {
  return {
    status,
    headlineTr: status === 'dry' ? 'Şu An Yağış Yok' : 'Yağmur Yağıyor',
    sublineTr: '',
    umbrellaVerdictTr: '',
    consensusBadgeTr: '',
    wetModelCount: status === 'dry' ? 0 : 3,
    availableModelCount: 4,
    medianCurrentPrecipMm: status === 'dry' ? 0 : 2.1,
    falsePositiveFiltered: false,
    falsePositiveNoteTr: null,
    radar: {
      status: status === 'dry' ? 'RADAR_DRY' : 'RADAR_CONFIRMED_RAIN',
      localDbz: status === 'dry' ? 0 : 28,
      nearbyDbz: 0,
      nearbyWetCoverage: 0,
      frameTimeUnix: null,
      host: null,
      frames: [],
      tileCoords: null,
      summaryTr: '',
    },
    models: [],
    horizons: [
      { key: '1h', label: '1 Saat', probabilityPct: prob3h, minMm: 0, maxMm: 0, medianMm: 0 },
      { key: '3h', label: '3 Saat', probabilityPct: prob3h, minMm: 0, maxMm: 0, medianMm: 0 },
      { key: '6h', label: '6 Saat', probabilityPct: prob6h, minMm: 0, maxMm: 0, medianMm: 0 },
      { key: 'today', label: 'Bugün', probabilityPct: probToday, minMm: 0, maxMm: 0, medianMm: 0 },
    ],
    peakWindowTr: '',
    shouldShowMgmLink: false,
  };
}

function makeDaily(tomorrowProb = 10, tomorrowMm = 0): DailyForecastItem[] {
  const base: DailyForecastItem = {
    isoDate: '2026-12-13',
    dayLabel: 'Bugün',
    isToday: true,
    minTempC: 12,
    maxTempC: 21,
    feelsLikeMinC: 11,
    feelsLikeMaxC: 21,
    precipProbPct: 10,
    precipSumMm: 0,
    windMaxKmh: 15,
    gustMaxKmh: 22,
    windDirDeg: 45,
    uvMax: 4,
    sunriseIso: '',
    sunsetIso: '',
    icon: 'sun',
    conditionTr: 'Açık',
    overnightNoteTr: null,
  };
  return [
    base,
    {
      ...base,
      isoDate: '2026-12-14',
      dayLabel: 'Yarın',
      isToday: false,
      precipProbPct: tomorrowProb,
      precipSumMm: tomorrowMm,
    },
  ];
}

describe('Air Quality & Pollen Parser', () => {
  it('classifies European AQI bands properly in Turkish', () => {
    expect(classifyEuropeanAqi(15).categoryTr).toBe('İyi');
    expect(classifyEuropeanAqi(35).categoryTr).toBe('Makul');
    expect(classifyEuropeanAqi(55).categoryTr).toBe('Orta');
    expect(classifyEuropeanAqi(63).categoryTr).toBe('Kötü');
    expect(classifyEuropeanAqi(92).categoryTr).toBe('Çok Kötü');
  });

  it('parses live Open-Meteo AQI & detects dominant pollen', () => {
    const parsed = parseAirQualityResponse({
      current: {
        european_aqi: 63,
        pm2_5: 55.4,
        pm10: 74.9,
        nitrogen_dioxide: 29.4,
        ozone: 32.0,
        grass_pollen: 42.5,
        olive_pollen: 5.0,
      },
    });
    expect(parsed).not.toBeNull();
    expect(parsed?.europeanAqi).toBe(63);
    expect(parsed?.categoryTr).toBe('Kötü');
    expect(parsed?.pollenLevelTr).toBe('Orta');
    expect(parsed?.pollenSummaryTr).toContain('Çimen');
  });
});

describe('Smart Daily Activities Engine', () => {
  it('recommends ideal conditions on dry comfortable low-AQI day', () => {
    const cur = makeCurrent();
    const fl = computeOutdoorFeelsLike({
      airTempC: cur.airTempC,
      humidityPct: cur.humidityPct,
      windKmh: cur.windKmh,
      gustKmh: cur.gustKmh,
      directRadiationWm2: cur.directRadiationWm2,
      diffuseRadiationWm2: cur.diffuseRadiationWm2,
      isDay: true,
    });
    const acts = computeSmartActivities({
      current: cur,
      feelsLike: fl,
      rain: makeRain('dry', 10, 10, 5),
      airQuality: parseAirQualityResponse({ current: { european_aqi: 22, pm2_5: 8, pm10: 14 } }),
      daily: makeDaily(10, 0),
    });

    expect(acts.find((a) => a.id === 'run_walk')?.tone).toBe('great');
    expect(acts.find((a) => a.id === 'car_wash')?.tone).toBe('great');
    expect(acts.find((a) => a.id === 'laundry')?.tone).toBe('great');
    expect(acts.find((a) => a.id === 'commute')?.tone).toBe('great');
  });

  it('warns against car wash when tomorrow has high rain chance', () => {
    const cur = makeCurrent();
    const fl = computeOutdoorFeelsLike({
      airTempC: cur.airTempC,
      humidityPct: cur.humidityPct,
      windKmh: cur.windKmh,
      gustKmh: cur.gustKmh,
      directRadiationWm2: 200,
      diffuseRadiationWm2: 80,
      isDay: true,
    });
    const acts = computeSmartActivities({
      current: cur,
      feelsLike: fl,
      rain: makeRain('dry', 15, 10, 5),
      airQuality: parseAirQualityResponse({ current: { european_aqi: 82, pm2_5: 62, pm10: 90 } }),
      daily: makeDaily(75, 8.5),
    });

    expect(acts.find((a) => a.id === 'car_wash')?.verdictTr).toBe('Yarın Yağabilir');
    expect(acts.find((a) => a.id === 'run_walk')?.tone).toBe('avoid');
  });
});
