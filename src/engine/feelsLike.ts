import type { FeelsLikeResult, ThermalFactorChip } from '../types/weather';
import { getTurkishWindInfo } from './wmoCodes';

export interface FeelsLikeInput {
  airTempC: number;
  humidityPct: number;
  windKmh: number;
  gustKmh: number;
  windDirDeg?: number;
  directRadiationWm2: number;
  diffuseRadiationWm2: number;
  isDay: boolean;
}

function round1(val: number): number {
  return Math.round(val * 10) / 10;
}

/**
 * Computes true Outdoor Feels-Like Temperature using Steadman (1984/1994) / ECMWF thermofeel
 * with gust-weighted 10m wind, upright-human absorbed solar radiation (Sun vs Shade),
 * and an extreme-cold NWS Wind Chill safeguard (Ta <= 5°C).
 */
export function computeOutdoorFeelsLike(input: FeelsLikeInput): FeelsLikeResult {
  const {
    airTempC,
    humidityPct,
    windKmh,
    gustKmh,
    windDirDeg = 0,
    directRadiationWm2,
    diffuseRadiationWm2,
    isDay,
  } = input;

  const rh = Math.max(0, Math.min(100, humidityPct));
  const v10 = Math.max(0, windKmh) / 3.6; // m/s
  const vGust = Math.max(v10, Math.max(0, gustKmh) / 3.6); // m/s

  // 1. Water vapor pressure (hPa) — Steadman / BoM / ECMWF thermofeel
  const vaporPressureHpa =
    (rh / 100) * 6.105 * Math.exp((17.27 * airTempC) / (237.7 + airTempC));

  // 2. Gust-adjusted effective 10m wind speed (m/s)
  const vEff = v10 + Math.min(4.0, 0.25 * Math.max(0, vGust - v10));
  const effectiveWindKmh = vEff * 3.6;

  // 3. Shade Outdoor Feels-Like (Steadman 1984 / BoM)
  let shadeC = airTempC + 0.33 * vaporPressureHpa - 0.7 * vEff - 4.0;

  // Extreme-cold NWS Wind Chill safeguard for Ta <= 5°C and effective wind >= 4.8 km/h
  if (airTempC <= 5 && effectiveWindKmh >= 4.8) {
    const vPow = Math.pow(effectiveWindKmh, 0.16);
    const windChill = 13.12 + 0.6215 * airTempC - 11.37 * vPow + 0.3965 * airTempC * vPow;
    const blendWeight = Math.min(1, (5 - airTempC) / 5);
    const blendedCold = (1 - blendWeight) * shadeC + blendWeight * windChill;
    shadeC = Math.min(shadeC, blendedCold);
  }

  // 4. Sun Outdoor Feels-Like (Steadman 1994 / ECMWF thermofeel)
  const direct = Math.max(0, directRadiationWm2);
  const diffuse = Math.max(0, diffuseRadiationWm2);
  const globalRad = direct + diffuse;

  let absorbedSolarWm2 = 0;
  let sunC = shadeC;

  if (isDay && globalRad > 5) {
    absorbedSolarWm2 = Math.min(
      140.0,
      0.7 * (0.2 * direct + 0.25 * diffuse + 0.08 * globalRad)
    );
    const rawSun =
      airTempC +
      0.348 * vaporPressureHpa -
      0.7 * vEff +
      (0.7 * absorbedSolarWm2) / (vEff + 10) -
      4.25;
    sunC = Math.max(shadeC, rawSun);
  }

  // 5. Primary Outdoor Feels-Like headline blended by direct sun availability
  const sunFraction = isDay ? Math.min(1, direct / 400) : 0;
  const outdoorC = shadeC + sunFraction * (sunC - shadeC);
  const sunShadeGapC = Math.max(0, sunC - shadeC);
  const showSunShadeSplit = isDay && sunShadeGapC >= 1.5;

  // Factor breakdown deltas for transparent Turkish micro-chips
  const windDelta = round1(-0.7 * vEff);
  const sunDelta = round1(isDay ? sunFraction * sunShadeGapC : 0);
  // Compare vapor pressure effect against a comfortable baseline (e ≈ 12 hPa -> ~0.33*12 - 4 ≈ 0)
  const humidityDelta = round1(0.33 * (vaporPressureHpa - 12));

  const windInfo = getTurkishWindInfo(windDirDeg);
  const windSpeedRounded = Math.round(windKmh);
  const gustRounded = Math.round(gustKmh);

  const factors: ThermalFactorChip[] = [
    {
      key: 'wind',
      label: `Rüzgar (${windInfo.nameTr})`,
      detail:
        gustRounded > windSpeedRounded + 5
          ? `${windSpeedRounded} km/sa · hamle ${gustRounded}`
          : `${windSpeedRounded} km/sa`,
      deltaC: windDelta,
      tone: windDelta <= -1.5 ? 'cool' : 'neutral',
    },
    {
      key: 'sun',
      label: isDay ? 'Güneş Işınımı' : 'Gece Koşulu',
      detail: isDay ? `${Math.round(globalRad)} W/m²` : 'Güneş yok',
      deltaC: sunDelta,
      tone: sunDelta >= 1.5 ? 'warm' : 'neutral',
    },
    {
      key: 'humidity',
      label: `Bağıl Nem (%${Math.round(rh)})`,
      detail: rh >= 75 ? 'Nemli hava' : rh <= 40 ? 'Kuru hava' : 'Dengeli nem',
      deltaC: humidityDelta,
      tone: humidityDelta >= 1.5 ? 'warm' : humidityDelta <= -1.5 ? 'cool' : 'neutral',
    },
  ];

  const comfortLabel = getComfortLabelTr(outdoorC);
  const headlineSummary = buildHeadlineSummaryTr({
    airTempC,
    outdoorC,
    shadeC,
    sunC,
    showSunShadeSplit,
    windKmh: windSpeedRounded,
    gustKmh: gustRounded,
    windNameTr: windInfo.nameTr,
    rh,
    isDay,
  });
  const clothingAdvice = buildClothingAdviceTr({
    outdoorC,
    shadeC,
    gustKmh: gustRounded,
    showSunShadeSplit,
  });

  return {
    outdoorC: round1(outdoorC),
    shadeC: round1(shadeC),
    sunC: round1(sunC),
    airTempC: round1(airTempC),
    sunShadeGapC: round1(sunShadeGapC),
    showSunShadeSplit,
    effectiveWindKmh: round1(effectiveWindKmh),
    absorbedSolarWm2: round1(absorbedSolarWm2),
    comfortLabel,
    headlineSummary,
    clothingAdvice,
    factors,
  };
}

function getComfortLabelTr(outdoorC: number): string {
  if (outdoorC <= 0) return 'Dondurucu';
  if (outdoorC <= 6) return 'Çok Soğuk';
  if (outdoorC <= 11) return 'Soğuk';
  if (outdoorC <= 16) return 'Serin';
  if (outdoorC <= 21) return 'Ferah';
  if (outdoorC <= 26) return 'Ilık';
  if (outdoorC <= 31) return 'Sıcak';
  return 'Bunaltıcı';
}

function buildHeadlineSummaryTr(p: {
  airTempC: number;
  outdoorC: number;
  shadeC: number;
  sunC: number;
  showSunShadeSplit: boolean;
  windKmh: number;
  gustKmh: number;
  windNameTr: string;
  rh: number;
  isDay: boolean;
}): string {
  const diff = Math.round(p.outdoorC - p.airTempC);

  if (p.showSunShadeSplit && p.sunC - p.shadeC >= 3.5) {
    return `Güneşte ${Math.round(p.sunC)}° hissedilirken, gölgede ${p.windNameTr} etkisiyle ${Math.round(p.shadeC)}° serin.`;
  }
  if (diff <= -2) {
    const gustPart = p.gustKmh >= 28 ? ` (hamle ${p.gustKmh} km/sa)` : ` (${p.windKmh} km/sa)`;
    return `${p.windNameTr} rüzgarı${gustPart} nedeniyle havadan ${Math.abs(diff)}° daha serin hissediliyor.`;
  }
  if (diff >= 2 && p.airTempC >= 24 && p.rh >= 65) {
    return `Yüksek nem (%${Math.round(p.rh)}) ve güneş nedeniyle havadan ${diff}° daha bunaltıcı hissediliyor.`;
  }
  if (diff >= 2 && p.isDay) {
    return `Doğrudan güneş etkisiyle dışarıda havadan ${diff}° daha sıcak hissediliyor.`;
  }
  if (!p.isDay && p.windKmh >= 18) {
    return `Gece ${p.windNameTr} esintisi açık alanlarda serinlik hissi veriyor.`;
  }
  return `Dışarıda hissedilen sıcaklık termometre değeriyle (${Math.round(p.airTempC)}°) oldukça uyumlu.`;
}

function buildClothingAdviceTr(p: {
  outdoorC: number;
  shadeC: number;
  gustKmh: number;
  showSunShadeSplit: boolean;
}): string {
  const windyAddOn = p.gustKmh >= 30 ? ' Rüzgar kesen dış katman tercih edin.' : '';
  const shadeAddOn =
    p.showSunShadeSplit && p.outdoorC - p.shadeC >= 3
      ? ' Gölgede belirgin serinleme olabilir, katmanlı giyinin.'
      : '';

  if (p.outdoorC < 5) {
    return `Kalın mont, atkı ve bere önerilir.${windyAddOn}`;
  }
  if (p.outdoorC < 12) {
    return `Kışlık mont veya kalın ceket ile katmanlı giyinin.${windyAddOn}`;
  }
  if (p.outdoorC < 18) {
    return `Ceket, trençkot veya rüzgarlık ideal.${shadeAddOn || windyAddOn}`;
  }
  if (p.outdoorC < 24) {
    return `Hafif uzun kollu veya ince üst yeterli.${shadeAddOn || windyAddOn}`;
  }
  if (p.outdoorC < 30) {
    return `Tişört ve nefes alan hafif kıyafetler rahat ettirir.`;
  }
  return `İnce ve açık renkli kıyafetler giyin; öğle saatlerinde gölgede kalın ve su tüketin.`;
}
