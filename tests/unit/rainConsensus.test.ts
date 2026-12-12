import { describe, expect, it } from 'vitest';
import { evaluateRainConsensus, type ModelHourlySeries } from '../../src/engine/rainConsensus';
import { describeWmoCode } from '../../src/engine/wmoCodes';
import type { RadarVerification } from '../../src/types/weather';

const HOURS = Array.from({ length: 24 }, (_, i) => `2026-12-12T${String(i).padStart(2, '0')}:00`);

function makeRadar(overrides: Partial<RadarVerification> = {}): RadarVerification {
  return {
    status: 'RADAR_DRY',
    localDbz: 0,
    nearbyDbz: 10,
    nearbyWetCoverage: 0,
    frameTimeUnix: 1797073800,
    host: 'https://tilecache.rainviewer.com',
    frames: [],
    tileCoords: { z: 7, tx: 74, ty: 48, px: 54, py: 0 },
    summaryTr: 'Kuru',
    ...overrides,
  };
}

function makeModel(
  id: ModelHourlySeries['id'],
  precip0: number,
  prob0: number | null = 20,
  wmo0 = 2
): ModelHourlySeries {
  const arr = (v: number | null) => Array.from({ length: 24 }, () => v);
  return {
    id,
    label: id,
    shortLabel: id,
    resolution: '10 km',
    precipMm: arr(precip0),
    rainPlusShowersMm: arr(precip0),
    precipProbPct: arr(prob0),
    tempC: arr(12),
    windKmh: arr(15),
    wmoCode: arr(wmo0),
  };
}

describe('Zero-False-Positive Rain Consensus Engine', () => {
  it('suppresses trace <0.2 mm/h Avcılar smear as DRY with falsePositiveFiltered=true', () => {
    const res = evaluateRainConsensus({
      currentHourIndex: 14,
      hourlyIsoTimes: HOURS,
      airTempC: 11.2,
      dewPointC: 9.0,
      humidityPct: 85,
      cloudCoverPct: 80,
      gustKmh: 20,
      radar: makeRadar({ status: 'RADAR_DRY', localDbz: 0, nearbyDbz: 13 }),
      models: [
        makeModel('icon_eu', 0.0, 20, 3),
        makeModel('ecmwf_ifs025', 0.05, 35, 51),
        makeModel('gfs_seamless', 0.12, 25, 51),
        makeModel('meteofrance_arpege_europe', 0.0, null, 3),
      ],
    });

    expect(res.status).toBe('dry');
    expect(res.falsePositiveFiltered).toBe(true);
    expect(res.horizons[0].probabilityPct).toBeLessThanOrEqual(45);

    // WMO rain code 51 must be overridden to cloudy/partly cloudy when verdict is dry
    const iconOverride = describeWmoCode(51, true, 85, res.status);
    expect(iconOverride.icon).toBe('cloudy');
    expect(iconOverride.labelTr).toBe('Çok Bulutlu');
  });

  it('prevents false confirmed rain when all NWP models smear rain but live radar is dry', () => {
    const res = evaluateRainConsensus({
      currentHourIndex: 14,
      hourlyIsoTimes: HOURS,
      airTempC: 11.2,
      dewPointC: 9.5,
      humidityPct: 85,
      cloudCoverPct: 90,
      gustKmh: 25,
      radar: makeRadar({ status: 'RADAR_DRY', localDbz: 0, nearbyDbz: 14 }),
      models: [
        makeModel('icon_eu', 0.9, 83, 80),
        makeModel('ecmwf_ifs025', 0.47, 89, 51),
        makeModel('gfs_seamless', 0.7, 81, 53),
        makeModel('meteofrance_arpege_europe', 1.0, null, 55),
      ],
    });

    // Must NOT declare confirmed raining when live radar sees 0 dBZ overhead!
    expect(res.status).toBe('uncertain');
    expect(res.falsePositiveFiltered).toBe(true);
    expect(res.horizons[0].probabilityPct).toBeLessThanOrEqual(45);
  });

  it('confirms active rain immediately when live radar detects >=20 dBZ overhead', () => {
    const res = evaluateRainConsensus({
      currentHourIndex: 14,
      hourlyIsoTimes: HOURS,
      airTempC: 10.5,
      dewPointC: 9.8,
      humidityPct: 93,
      cloudCoverPct: 100,
      gustKmh: 35,
      radar: makeRadar({ status: 'RADAR_CONFIRMED_RAIN', localDbz: 27, nearbyDbz: 32 }),
      models: [
        makeModel('icon_eu', 1.8, 90, 61),
        makeModel('ecmwf_ifs025', 1.2, 85, 61),
        makeModel('gfs_seamless', 0.8, 75, 61),
        makeModel('meteofrance_arpege_europe', 1.4, null, 61),
      ],
    });

    expect(res.status).toBe('raining');
    expect(res.horizons[0].probabilityPct).toBeGreaterThanOrEqual(85);
    expect(res.shouldShowMgmLink).toBe(true);
  });

  it('flags virga/dry-layer downgrade when dew-point depression > 6°C', () => {
    const res = evaluateRainConsensus({
      currentHourIndex: 14,
      hourlyIsoTimes: HOURS,
      airTempC: 22.0,
      dewPointC: 10.0, // ΔTd = 12°C -> dry lower atmosphere
      humidityPct: 45,
      cloudCoverPct: 40,
      gustKmh: 15,
      radar: makeRadar({ status: 'RADAR_UNAVAILABLE' }),
      models: [
        makeModel('icon_eu', 0.35, 30, 51),
        makeModel('ecmwf_ifs025', 0.3, 25, 51),
        makeModel('gfs_seamless', 0.0, 10, 2),
        makeModel('meteofrance_arpege_europe', 0.0, null, 2),
      ],
    });

    expect(res.status).toBe('dry');
    expect(res.models.some((m) => m.virgaDowngraded)).toBe(true);
  });
});
