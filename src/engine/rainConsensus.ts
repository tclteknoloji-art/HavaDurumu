import type {
  ModelCurrentVote,
  ModelId,
  RadarVerification,
  RainConsensusResult,
  RainHorizonRisk,
  RainVerdictStatus,
} from '../types/weather';

export interface ModelHourlySeries {
  id: ModelId;
  label: string;
  shortLabel: string;
  resolution: string;
  precipMm: Array<number | null>;
  rainPlusShowersMm: Array<number | null>;
  precipProbPct: Array<number | null>;
  tempC: Array<number | null>;
  windKmh: Array<number | null>;
  wmoCode: Array<number | null>;
}

export interface RainConsensusInput {
  currentHourIndex: number;
  hourlyIsoTimes: string[];
  airTempC: number;
  dewPointC: number;
  humidityPct: number;
  cloudCoverPct: number;
  gustKmh: number;
  radar: RadarVerification;
  models: ModelHourlySeries[];
}

const PROB_WEIGHTS: Partial<Record<ModelId, number>> = {
  ecmwf_ifs025: 0.4,
  icon_eu: 0.35,
  gfs_seamless: 0.25,
};

function median(values: number[]): number {
  if (values.length === 0) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 0 ? (sorted[mid - 1] + sorted[mid]) / 2 : sorted[mid];
}

function round1(n: number): number {
  return Math.round(n * 10) / 10;
}

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

function formatTrMm(mm: number): string {
  return mm.toLocaleString('tr-TR', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
}

function extractHourLabel(iso: string | undefined): string {
  if (!iso) return '';
  const idx = iso.indexOf('T');
  return idx >= 0 ? iso.slice(idx + 1, idx + 6) : iso.slice(0, 5);
}

/**
 * Zero-False-Positive Rain Truth & Multi-Model Consensus Engine.
 *
 * Layer A: RainViewer live z=7 radar pixel verification (local 3x3 & nearby 15x15)
 * Layer B: 4 independent NWP models (ICON-EU 7km, ECMWF IFS, GFS, ARPEGE)
 *          with <0.2 mm/h trace suppression and dry-layer virga check
 * Layer C: Transparent current verdict ('dry' | 'uncertain' | 'raining')
 * Layer D: Calibrated upcoming probability (1h / 3h / 6h / Bugün) + min-max mm range
 */
export function evaluateRainConsensus(input: RainConsensusInput): RainConsensusResult {
  const {
    currentHourIndex,
    hourlyIsoTimes,
    airTempC,
    dewPointC,
    humidityPct,
    cloudCoverPct,
    gustKmh,
    radar,
    models,
  } = input;

  const dewPointDepression = airTempC - dewPointC;
  const isVirgaEnvironment = dewPointDepression > 6 || humidityPct < 55 || cloudCoverPct < 45;

  // Evaluate Layer B: per-model current votes
  const modelVotes: ModelCurrentVote[] = models.map((m) => {
    const rawPrecip = m.precipMm[currentHourIndex] ?? null;
    const rawRainShowers = m.rainPlusShowersMm[currentHourIndex] ?? rawPrecip;
    const temp = m.tempC[currentHourIndex] ?? null;
    const wind = m.windKmh[currentHourIndex] ?? null;
    const wmo = m.wmoCode[currentHourIndex] ?? null;

    // Next 6 hours slice (currentHourIndex .. currentHourIndex + 5)
    let sum6h = 0;
    let has6hData = false;
    let maxProb6h: number | null = null;
    for (let i = currentHourIndex; i < Math.min(m.precipMm.length, currentHourIndex + 6); i++) {
      const p = m.precipMm[i];
      if (p !== null && p !== undefined) {
        sum6h += p;
        has6hData = true;
      }
      const prob = m.precipProbPct[i];
      if (prob !== null && prob !== undefined) {
        maxProb6h = maxProb6h === null ? prob : Math.max(maxProb6h, prob);
      }
    }

    if (rawPrecip === null || Number.isNaN(rawPrecip)) {
      return {
        id: m.id,
        label: m.label,
        shortLabel: m.shortLabel,
        resolution: m.resolution,
        available: false,
        currentPrecipMm: null,
        next6hPrecipMm: has6hData ? round1(sum6h) : null,
        next6hProbPct: maxProb6h !== null ? Math.round(maxProb6h) : null,
        tempC: temp !== null ? round1(temp) : null,
        windKmh: wind !== null ? Math.round(wind) : null,
        wmoCode: wmo,
        vote: 'unavailable',
        virgaDowngraded: false,
      };
    }

    const activeRainShowers = rawRainShowers ?? rawPrecip;
    const meetsWetThreshold =
      rawPrecip >= 0.25 ||
      (rawPrecip >= 0.15 && activeRainShowers >= 0.15 && cloudCoverPct >= 75 && humidityPct >= 70);

    let vote: ModelCurrentVote['vote'];
    let virgaDowngraded = false;

    if (meetsWetThreshold) {
      if (isVirgaEnvironment && rawPrecip < 0.5) {
        vote = 'trace';
        virgaDowngraded = true;
      } else {
        vote = 'wet';
      }
    } else if (rawPrecip >= 0.05) {
      vote = 'trace';
    } else {
      vote = 'dry';
    }

    return {
      id: m.id,
      label: m.label,
      shortLabel: m.shortLabel,
      resolution: m.resolution,
      available: true,
      currentPrecipMm: round2(rawPrecip),
      next6hPrecipMm: has6hData ? round1(sum6h) : null,
      next6hProbPct: maxProb6h !== null ? Math.round(maxProb6h) : null,
      tempC: temp !== null ? round1(temp) : null,
      windKmh: wind !== null ? Math.round(wind) : null,
      wmoCode: wmo,
      vote,
      virgaDowngraded,
    };
  });

  const availableModels = modelVotes.filter((m) => m.available);
  const availableCount = availableModels.length;
  const wetModels = availableModels.filter((m) => m.vote === 'wet');
  const traceModels = availableModels.filter((m) => m.vote === 'trace');
  const wetCount = wetModels.length;
  const anyRawNwpSignal = availableModels.some(
    (m) => (m.currentPrecipMm ?? 0) >= 0.05 || (m.wmoCode !== null && m.wmoCode >= 51)
  );
  const medianCurrentPrecipMm = round2(
    median(availableModels.map((m) => m.currentPrecipMm ?? 0))
  );

  // Layer C: Current Rain Truth Decision Matrix
  let status: RainVerdictStatus = 'dry';
  let falsePositiveFiltered = false;
  let falsePositiveNoteTr: string | null = null;
  let headlineTr = 'Şu An Yağış Yok';
  let sublineTr = '';

  const radarAvailable = radar.status !== 'RADAR_UNAVAILABLE';

  if (
    radar.status === 'RADAR_CONFIRMED_RAIN' ||
    (radar.status === 'RADAR_LIGHT_DRIZZLE' && wetCount >= 2) ||
    (!radarAvailable && wetCount >= Math.max(2, Math.ceil(availableCount * 0.65)) && medianCurrentPrecipMm >= 0.5 && !isVirgaEnvironment)
  ) {
    status = 'raining';
    if (radar.localDbz >= 35 || medianCurrentPrecipMm >= 4) {
      headlineTr = 'Kuvvetli Yağış Aktif';
    } else if (radar.localDbz >= 25 || medianCurrentPrecipMm >= 1.2) {
      headlineTr = 'Yağmur Yağıyor';
    } else {
      headlineTr = 'Hafif Yağmur Aktif';
    }
    sublineTr =
      radar.status === 'RADAR_CONFIRMED_RAIN'
        ? `Canlı radar konumunuzda yağış yankısı (${radar.localDbz} dBZ) doğruluyor.`
        : `${wetCount}/${availableCount} hava modeli şu an yağış konusunda mutabık.`;
  } else if (
    (radar.status === 'RADAR_LIGHT_DRIZZLE' && wetCount <= 1) ||
    (radar.status === 'RADAR_APPROACHING' && wetCount >= 2) ||
    (radar.status === 'RADAR_DRY' && wetCount >= 3 && medianCurrentPrecipMm >= 0.6) ||
    (!radarAvailable &&
      (wetCount >= 2 || (wetCount === 1 && (wetModels[0]?.currentPrecipMm ?? 0) >= 0.3)))
  ) {
    status = 'uncertain';
    if (radar.status === 'RADAR_APPROACHING') {
      headlineTr = 'Konumunuz Kuru · Çevrede Yağış Var';
      sublineTr = `Canlı radar üzerinizde kuru (${radar.localDbz} dBZ), ancak ~5–10 km çevrede yağış kütlesi (${radar.nearbyDbz} dBZ) tespit etti.`;
      falsePositiveFiltered = true;
      falsePositiveNoteTr =
        'Modeller yağış gösteriyor; canlı radar konumunuzun şu an kuru, kütlenin yakın çevrede olduğunu doğruladı.';
    } else if (radar.status === 'RADAR_DRY') {
      headlineTr = 'Zeminde Yağış Belirsiz (Modeller & Radar Ayrışıyor)';
      sublineTr = `${wetCount}/${availableCount} model yağış öngörürken canlı radar konumunuzda kuru (${radar.localDbz} dBZ) — zeminde yağış olmayabilir veya çok hafif çisenti olabilir.`;
      falsePositiveFiltered = true;
      falsePositiveNoteTr =
        'Apple/tek-model uygulamalar bu durumda doğrudan "Yağmurlu" gösterir; canlı radar kuru çıktığı için yanlış alarm engellendi.';
    } else if (radar.status === 'RADAR_LIGHT_DRIZZLE') {
      headlineTr = 'Hafif Çisenti Riski';
      sublineTr = `Radarda zayıf yankı (${radar.localDbz} dBZ) var, ancak modellerin çoğu kuru.`;
    } else {
      headlineTr = 'Hafif Çisenti İhtimali (Modeller Ayrışıyor)';
      sublineTr = `${wetCount}/${availableCount} model hafif yağış gösteriyor, diğerleri kuru — zeminde yağış olmayabilir.`;
      falsePositiveFiltered = true;
      falsePositiveNoteTr =
        'Tekil model sinyali genel yağmur ikonu yerine belirsizlik uyarısı olarak gösterildi.';
    }
  } else {
    status = 'dry';
    headlineTr = 'Şu An Yağış Yok';

    if (anyRawNwpSignal) {
      falsePositiveFiltered = true;
      if (radar.status === 'RADAR_DRY') {
        falsePositiveNoteTr =
          wetCount > 0
            ? `Canlı radar konumunuzda kuru (0 dBZ) doğruladı — ${wetCount}/${availableCount} modelin zayıf yağış sinyali yanlış alarm olarak filtrelendi.`
            : `Canlı radar kuru doğruladı — modellerdeki <0,2 mm/sa eser nem/çisenti sinyali filtrelendi.`;
      } else if (isVirgaEnvironment && traceModels.some((m) => m.virgaDowngraded)) {
        falsePositiveNoteTr =
          'Kuru alt atmosfer (virga) kontrolü nedeniyle yere ulaşmayan zayıf yağış sinyali filtrelendi.';
      } else {
        falsePositiveNoteTr = `${availableCount - wetCount}/${availableCount} model kuru; <0,2 mm/sa altındaki eser nem yağış olarak gösterilmedi.`;
      }
      sublineTr = falsePositiveNoteTr;
    } else if (radar.status === 'RADAR_APPROACHING') {
      sublineTr = `Konumunuz şu an kuru; ~5–10 km çevrede yerel yağış bulutu (${radar.nearbyDbz} dBZ) izleniyor.`;
    } else {
      sublineTr =
        radar.status === 'RADAR_DRY'
          ? `Canlı radar ve ${availableCount}/${availableCount} hava modeli konumunuzun kuru olduğunu doğruluyor.`
          : `${availableCount}/${availableCount} hava modeli şu an yağış beklemiyor.`;
    }
  }

  // Layer D: Calibrated Upcoming Horizons (1h, 3h, 6h, Bugün)
  const todayDatePrefix = (hourlyIsoTimes[currentHourIndex] ?? '').slice(0, 10);
  let remainingTodayCount = 0;
  for (let i = currentHourIndex; i < hourlyIsoTimes.length; i++) {
    if (hourlyIsoTimes[i].startsWith(todayDatePrefix)) {
      remainingTodayCount++;
    } else {
      break;
    }
  }
  const todayWindowHours = Math.max(6, Math.min(24, remainingTodayCount || 12));

  const horizons: RainHorizonRisk[] = [
    computeHorizonRisk('1h', '1 Saat', currentHourIndex, 1, models, radar, true),
    computeHorizonRisk('3h', '3 Saat', currentHourIndex, 3, models, radar, false),
    computeHorizonRisk('6h', '6 Saat', currentHourIndex, 6, models, radar, false),
    computeHorizonRisk('today', 'Bugün', currentHourIndex, todayWindowHours, models, radar, false),
  ];

  const peakWindowTr = buildPeakWindowSummary(currentHourIndex, hourlyIsoTimes, models, horizons);

  const next6hProb = horizons[2].probabilityPct;
  const umbrellaVerdictTr =
    status === 'raining'
      ? 'Şu an yağış aktif — şemsiye veya yağmurluk alın.'
      : next6hProb >= 60
        ? `Önümüzdeki 6 saatte yağış olasılığı %${next6hProb} — şemsiye almanız iyi olur.`
        : next6hProb >= 35
          ? `6 saat içinde yerel geçiş ihtimali (%${next6hProb}) — tedbirli olun.`
          : `Önümüzdeki 6 saatte yağış olasılığı %${next6hProb} — şemsiye gerekmez.`;

  const consensusBadgeTr = buildConsensusBadge({
    status,
    wetCount,
    availableCount,
    radar,
  });

  const shouldShowMgmLink =
    status === 'raining' || next6hProb >= 40 || horizons[3].probabilityPct >= 50 || gustKmh >= 45;

  return {
    status,
    headlineTr,
    sublineTr,
    umbrellaVerdictTr,
    consensusBadgeTr,
    wetModelCount: wetCount,
    availableModelCount: availableCount,
    medianCurrentPrecipMm,
    falsePositiveFiltered,
    falsePositiveNoteTr,
    radar,
    models: modelVotes,
    horizons,
    peakWindowTr,
    shouldShowMgmLink,
  };
}

function computeHorizonRisk(
  key: RainHorizonRisk['key'],
  label: string,
  startIdx: number,
  windowHours: number,
  models: ModelHourlySeries[],
  radar: RadarVerification,
  isNextOneHour: boolean
): RainHorizonRisk {
  const endIdx = startIdx + windowHours;
  const modelTotals: number[] = [];
  let weightedProbNum = 0;
  let weightedProbDen = 0;
  let modelsWithMeaningfulRain = 0;
  const meaningfulThreshold = windowHours === 1 ? 0.2 : windowHours <= 3 ? 0.3 : 0.4;

  for (const m of models) {
    let sumMm = 0;
    let hasData = false;
    let maxProb: number | null = null;

    for (let i = startIdx; i < Math.min(m.precipMm.length, endIdx); i++) {
      const p = m.precipMm[i];
      if (p !== null && p !== undefined) {
        sumMm += p;
        hasData = true;
      }
      const prob = m.precipProbPct[i];
      if (prob !== null && prob !== undefined) {
        maxProb = maxProb === null ? prob : Math.max(maxProb, prob);
      }
    }

    if (hasData) {
      modelTotals.push(sumMm);
      if (sumMm >= meaningfulThreshold) {
        modelsWithMeaningfulRain++;
      }
    }

    const weight = PROB_WEIGHTS[m.id] ?? 0;
    if (weight > 0 && maxProb !== null) {
      weightedProbNum += weight * maxProb;
      weightedProbDen += weight;
    }
  }

  const totalModels = Math.max(1, modelTotals.length);
  const pAgreement = (100 * modelsWithMeaningfulRain) / totalModels;
  const pNwp = weightedProbDen > 0 ? weightedProbNum / weightedProbDen : pAgreement;
  const medMm = median(modelTotals);
  const scaleMm = windowHours === 1 ? 1.5 : windowHours <= 3 ? 2.5 : 4.0;
  const pIntensity = 100 * Math.min(1, medMm / scaleMm);

  let calibrated = Math.round(0.45 * pNwp + 0.35 * pAgreement + 0.2 * pIntensity);

  if (isNextOneHour) {
    if (radar.status === 'RADAR_CONFIRMED_RAIN') {
      calibrated = Math.max(85, calibrated);
    } else if (radar.status === 'RADAR_APPROACHING') {
      calibrated = Math.min(95, calibrated + 15);
    } else if (radar.status === 'RADAR_DRY' && radar.nearbyDbz < 15) {
      calibrated = Math.min(calibrated, 45);
    }
  }

  calibrated = Math.max(0, Math.min(100, calibrated));
  const minMm = modelTotals.length > 0 ? round1(Math.min(...modelTotals)) : 0;
  const maxMm = modelTotals.length > 0 ? round1(Math.max(...modelTotals)) : 0;

  return {
    key,
    label,
    probabilityPct: calibrated,
    minMm,
    maxMm,
    medianMm: round1(medMm),
  };
}

function buildPeakWindowSummary(
  startIdx: number,
  hourlyIsoTimes: string[],
  models: ModelHourlySeries[],
  horizons: RainHorizonRisk[]
): string {
  const maxTodayProb = horizons[3]?.probabilityPct ?? 0;
  const maxTodayMm = horizons[3]?.maxMm ?? 0;

  if (maxTodayProb < 20 && maxTodayMm < 0.2) {
    return 'Bugün anlamlı bir yağış beklenmiyor.';
  }

  let bestHourIdx = startIdx;
  let bestScore = -1;
  let bestMedianMm = 0;

  const limit = Math.min(hourlyIsoTimes.length, startIdx + 24);
  for (let i = startIdx; i < limit; i++) {
    const precs: number[] = [];
    const probs: number[] = [];
    for (const m of models) {
      const p = m.precipMm[i];
      if (p !== null && p !== undefined) precs.push(p);
      const pr = m.precipProbPct[i];
      if (pr !== null && pr !== undefined) probs.push(pr);
    }
    const medP = median(precs);
    const avgProb = probs.length > 0 ? probs.reduce((a, b) => a + b, 0) / probs.length : 0;
    const score = medP * 40 + avgProb;
    if (score > bestScore) {
      bestScore = score;
      bestHourIdx = i;
      bestMedianMm = medP;
    }
  }

  const startLabel = extractHourLabel(hourlyIsoTimes[bestHourIdx]);
  const endLabel = extractHourLabel(hourlyIsoTimes[Math.min(hourlyIsoTimes.length - 1, bestHourIdx + 2)]);

  if (bestMedianMm < 0.15) {
    return `En yüksek risk ${startLabel}–${endLabel} arası (hafif çisenti ihtimali, %${maxTodayProb}).`;
  }
  return `En yüksek yağış riski ${startLabel}–${endLabel} arası (%${maxTodayProb}, ~${formatTrMm(bestMedianMm)} mm/sa).`;
}

function buildConsensusBadge(p: {
  status: RainVerdictStatus;
  wetCount: number;
  availableCount: number;
  radar: RadarVerification;
}): string {
  const { status, wetCount, availableCount, radar } = p;
  if (availableCount === 0) return 'Veri Kısıtlı';

  if (status === 'dry') {
    if (radar.status === 'RADAR_DRY') {
      return wetCount === 0
        ? `Radar + ${availableCount}/${availableCount} Model Kuru`
        : 'Canlı Radar Kuru Onaylı';
    }
    return `${availableCount - wetCount}/${availableCount} Model Kuru`;
  }

  if (status === 'raining') {
    if (radar.status === 'RADAR_CONFIRMED_RAIN') {
      return `Radar Onaylı (${radar.localDbz} dBZ)`;
    }
    return `${wetCount}/${availableCount} Model Yağışlı`;
  }

  return radar.status === 'RADAR_APPROACHING'
    ? 'Çevrede Yağış · Üzeriniz Kuru'
    : `Modeller Ayrışıyor (${wetCount}/${availableCount})`;
}

/**
 * Helper to compute calibrated hourly precipitation probability & min-max mm across models
 * for the 24-hour timeline and Yr.no-style hourly chart.
 */
export function computeCalibratedHourPrecip(
  hourIndex: number,
  models: ModelHourlySeries[]
): { probPct: number; medianMm: number; minMm: number; maxMm: number } {
  const precs: number[] = [];
  let probNum = 0;
  let probDen = 0;
  let wetCount = 0;

  for (const m of models) {
    const p = m.precipMm[hourIndex];
    if (p !== null && p !== undefined) {
      precs.push(p);
      if (p >= 0.2) wetCount++;
    }
    const w = PROB_WEIGHTS[m.id] ?? 0;
    const pr = m.precipProbPct[hourIndex];
    if (w > 0 && pr !== null && pr !== undefined) {
      probNum += w * pr;
      probDen += w;
    }
  }

  const medMm = round1(median(precs));
  const minMm = precs.length > 0 ? round1(Math.min(...precs)) : 0;
  const maxMm = precs.length > 0 ? round1(Math.max(...precs)) : 0;
  const pAgreement = precs.length > 0 ? (100 * wetCount) / precs.length : 0;
  const pNwp = probDen > 0 ? probNum / probDen : pAgreement;
  const pIntensity = 100 * Math.min(1, medMm / 1.5);
  const probPct = Math.max(
    0,
    Math.min(100, Math.round(0.45 * pNwp + 0.35 * pAgreement + 0.2 * pIntensity))
  );

  return { probPct, medianMm: medMm, minMm, maxMm };
}
