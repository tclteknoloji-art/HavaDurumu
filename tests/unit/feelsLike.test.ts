import { describe, expect, it } from 'vitest';
import { computeOutdoorFeelsLike } from '../../src/engine/feelsLike';

describe('Outdoor Feels-Like Temperature Engine (Steadman Sun/Shade + Gusts)', () => {
  it('reproduces Avcılar overcast windy winter scenario (~8.8°C vs 11.2°C air)', () => {
    const res = computeOutdoorFeelsLike({
      airTempC: 11.2,
      humidityPct: 85,
      windKmh: 5.9,
      gustKmh: 25.6,
      windDirDeg: 45, // Poyraz
      directRadiationWm2: 2,
      diffuseRadiationWm2: 53,
      isDay: true,
    });
    expect(res.outdoorC).toBeCloseTo(8.8, 0);
    expect(res.shadeC).toBeCloseTo(8.8, 0);
    expect(res.showSunShadeSplit).toBe(false);
    expect(res.factors[0].label).toContain('Poyraz');
  });

  it('captures wide Sun vs Shade gap on a sunny windy Avcılar spring day', () => {
    const res = computeOutdoorFeelsLike({
      airTempC: 16.0,
      humidityPct: 55,
      windKmh: 22,
      gustKmh: 36,
      windDirDeg: 35,
      directRadiationWm2: 550,
      diffuseRadiationWm2: 150,
      isDay: true,
    });
    expect(res.showSunShadeSplit).toBe(true);
    expect(res.shadeC).toBeLessThan(11.5);
    expect(res.sunC).toBeGreaterThan(15.0);
    expect(res.sunShadeGapC).toBeGreaterThanOrEqual(4.5);
  });

  it('activates cold wind-chill safeguard during cold Poyraz storm (2°C, 30/50 km/h)', () => {
    const res = computeOutdoorFeelsLike({
      airTempC: 2.0,
      humidityPct: 80,
      windKmh: 30,
      gustKmh: 50,
      windDirDeg: 45,
      directRadiationWm2: 5,
      diffuseRadiationWm2: 35,
      isDay: true,
    });
    expect(res.outdoorC).toBeLessThan(-4);
    expect(res.comfortLabel).toBe('Dondurucu');
    expect(res.clothingAdvice).toContain('Kalın mont');
  });

  it('caps absorbed solar load safely on hot humid August afternoon', () => {
    const res = computeOutdoorFeelsLike({
      airTempC: 32.0,
      humidityPct: 68,
      windKmh: 10,
      gustKmh: 18,
      windDirDeg: 220, // Lodos
      directRadiationWm2: 680,
      diffuseRadiationWm2: 170,
      isDay: true,
    });
    expect(res.absorbedSolarWm2).toBeLessThanOrEqual(140);
    expect(res.sunC).toBeGreaterThan(res.shadeC);
    expect(res.outdoorC).toBeGreaterThan(36);
    expect(res.comfortLabel).toBe('Bunaltıcı');
  });

  it('collapses Sun and Shade cleanly at night', () => {
    const res = computeOutdoorFeelsLike({
      airTempC: 8.0,
      humidityPct: 78,
      windKmh: 14,
      gustKmh: 22,
      windDirDeg: 315,
      directRadiationWm2: 0,
      diffuseRadiationWm2: 0,
      isDay: false,
    });
    expect(res.showSunShadeSplit).toBe(false);
    expect(res.sunC).toBe(res.shadeC);
    expect(res.outdoorC).toBeCloseTo(3.6, 0);
  });
});
