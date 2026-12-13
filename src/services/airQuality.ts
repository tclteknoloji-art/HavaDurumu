import type { AirQualityData, PollenItem } from '../types/weather';

interface OpenMeteoAirQualityResponse {
  current?: {
    european_aqi?: number | null;
    pm2_5?: number | null;
    pm10?: number | null;
    nitrogen_dioxide?: number | null;
    ozone?: number | null;
    alder_pollen?: number | null;
    birch_pollen?: number | null;
    grass_pollen?: number | null;
    mugwort_pollen?: number | null;
    olive_pollen?: number | null;
    ragweed_pollen?: number | null;
  };
}

function numOrZero(v: number | null | undefined): number {
  return typeof v === 'number' && !Number.isNaN(v) ? v : 0;
}

function round1(v: number): number {
  return Math.round(v * 10) / 10;
}

export function classifyEuropeanAqi(aqi: number): {
  categoryTr: string;
  tone: AirQualityData['tone'];
  adviceTr: string;
} {
  if (aqi <= 20) {
    return {
      categoryTr: 'İyi',
      tone: 'good',
      adviceTr: 'Hava temiz — açık havada spor ve yürüyüş için ideal.',
    };
  }
  if (aqi <= 40) {
    return {
      categoryTr: 'Makul',
      tone: 'fair',
      adviceTr: 'Hava kalitesi genel olarak iyi; açık hava aktiviteleri rahat.',
    };
  }
  if (aqi <= 60) {
    return {
      categoryTr: 'Orta',
      tone: 'moderate',
      adviceTr: 'Hassas gruplar yoğun tempolu dış mekan egzersizini sınırlayabilir.',
    };
  }
  if (aqi <= 80) {
    return {
      categoryTr: 'Kötü',
      tone: 'poor',
      adviceTr: 'Partikül seviyesi yüksek — uzun süreli yoğun açık hava sporunu azaltın.',
    };
  }
  return {
    categoryTr: aqi <= 100 ? 'Çok Kötü' : 'Aşırı Kötü',
    tone: 'very_poor',
    adviceTr: 'Hava kirliliği belirgin — pencereleri kısa süreli açın, dışarıda ağır efor önerilmez.',
  };
}

function classifyPollenGrain(val: number): PollenItem['levelTr'] {
  if (val < 1) return 'Yok';
  if (val < 20) return 'Düşük';
  if (val < 80) return 'Orta';
  return 'Yüksek';
}

export function parseAirQualityResponse(data: OpenMeteoAirQualityResponse): AirQualityData | null {
  const cur = data?.current;
  if (!cur || typeof cur.european_aqi !== 'number' || Number.isNaN(cur.european_aqi)) {
    return null;
  }

  const europeanAqi = Math.round(cur.european_aqi);
  const { categoryTr, tone, adviceTr } = classifyEuropeanAqi(europeanAqi);

  const rawPollens: Array<{ key: string; labelTr: string; value: number }> = [
    { key: 'grass', labelTr: 'Çimen', value: round1(numOrZero(cur.grass_pollen)) },
    { key: 'olive', labelTr: 'Zeytin', value: round1(numOrZero(cur.olive_pollen)) },
    { key: 'birch', labelTr: 'Huş', value: round1(numOrZero(cur.birch_pollen)) },
    { key: 'alder', labelTr: 'Kızılağaç', value: round1(numOrZero(cur.alder_pollen)) },
    { key: 'mugwort', labelTr: 'Pelin', value: round1(numOrZero(cur.mugwort_pollen)) },
    { key: 'ragweed', labelTr: 'Kanarya Otu', value: round1(numOrZero(cur.ragweed_pollen)) },
  ];

  const pollens: PollenItem[] = rawPollens.map((p) => ({
    ...p,
    levelTr: classifyPollenGrain(p.value),
  }));

  const maxPollen = pollens.reduce((acc, p) => (p.value > acc.value ? p : acc), pollens[0]);
  const pollenLevelTr = classifyPollenGrain(maxPollen.value);
  const pollenSummaryTr =
    pollenLevelTr === 'Yok'
      ? 'Polen yükü yok (mevsim dışı / temiz).'
      : `${maxPollen.labelTr} poleni baskın (${maxPollen.value.toLocaleString('tr-TR')} tanecik/m³ · ${pollenLevelTr}).`;

  return {
    europeanAqi,
    categoryTr,
    tone,
    adviceTr,
    pm25: round1(numOrZero(cur.pm2_5)),
    pm10: round1(numOrZero(cur.pm10)),
    no2: round1(numOrZero(cur.nitrogen_dioxide)),
    ozone: round1(numOrZero(cur.ozone)),
    pollenLevelTr,
    pollenSummaryTr,
    pollens,
  };
}

/**
 * Fetches Open-Meteo European AQI, PM2.5/PM10, NO2, O3, and 6 European pollen types.
 * Zero API key, open CORS. Returns null gracefully on network/timeout errors.
 */
export async function fetchAirQuality(
  lat: number,
  lon: number,
  signal?: AbortSignal
): Promise<AirQualityData | null> {
  const url = new URL('https://air-quality-api.open-meteo.com/v1/air-quality');
  url.searchParams.set('latitude', lat.toFixed(4));
  url.searchParams.set('longitude', lon.toFixed(4));
  url.searchParams.set(
    'current',
    [
      'european_aqi',
      'pm2_5',
      'pm10',
      'nitrogen_dioxide',
      'ozone',
      'alder_pollen',
      'birch_pollen',
      'grass_pollen',
      'mugwort_pollen',
      'olive_pollen',
      'ragweed_pollen',
    ].join(',')
  );
  url.searchParams.set('timezone', 'auto');

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 5500);
  const onAbort = () => controller.abort();
  signal?.addEventListener('abort', onAbort, { once: true });

  try {
    const res = await fetch(url.toString(), { signal: controller.signal });
    if (!res.ok) return null;
    const json = (await res.json()) as OpenMeteoAirQualityResponse;
    return parseAirQualityResponse(json);
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener('abort', onAbort);
  }
}
