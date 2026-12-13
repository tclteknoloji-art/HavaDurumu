import type {
  ActivityRecommendation,
  AirQualityData,
  CurrentConditions,
  DailyForecastItem,
  FeelsLikeResult,
  RainConsensusResult,
} from '../types/weather';

export interface ActivityEngineInput {
  current: CurrentConditions;
  feelsLike: FeelsLikeResult;
  rain: RainConsensusResult;
  airQuality: AirQualityData | null;
  daily: DailyForecastItem[];
}

/**
 * Computes 4 practical everyday outdoor decisions for Istanbul / Turkey users:
 * 1. Koşu & Yürüyüş (Outdoor Exercise)
 * 2. Araba Yıkama (Next 48h Dry Window)
 * 3. Balkonda Çamaşır (Next 6–12h Drying Conditions)
 * 4. Dışarı / Ulaşım (Gust, Rain & Thermal Comfort)
 */
export function computeSmartActivities(input: ActivityEngineInput): ActivityRecommendation[] {
  const { current, feelsLike, rain, airQuality, daily } = input;
  const prob3h = rain.horizons.find((h) => h.key === '3h')?.probabilityPct ?? 0;
  const prob6h = rain.horizons.find((h) => h.key === '6h')?.probabilityPct ?? 0;
  const probToday = rain.horizons.find((h) => h.key === 'today')?.probabilityPct ?? 0;
  const tomorrow = daily[1];
  const tomorrowProb = tomorrow?.precipProbPct ?? 0;
  const tomorrowMm = tomorrow?.precipSumMm ?? 0;
  const aqi = airQuality?.europeanAqi ?? null;

  // 1. Koşu & Yürüyüş
  let runWalk: ActivityRecommendation;
  if (rain.status === 'raining') {
    runWalk = {
      id: 'run_walk',
      titleTr: 'Koşu & Yürüyüş',
      verdictTr: 'Uygun Değil',
      detailTr: 'Şu an yağış aktif; kapalı alan egzersizi daha rahat.',
      tone: 'avoid',
    };
  } else if (aqi !== null && aqi > 75) {
    runWalk = {
      id: 'run_walk',
      titleTr: 'Koşu & Yürüyüş',
      verdictTr: 'Hava Kirli',
      detailTr: `AQI ${aqi} yüksek — açık havada yoğun tempo önerilmez.`,
      tone: 'avoid',
    };
  } else if (
    prob3h >= 50 ||
    current.gustKmh >= 42 ||
    feelsLike.outdoorC <= 2 ||
    feelsLike.outdoorC >= 33 ||
    (aqi !== null && aqi > 55)
  ) {
    const reason =
      prob3h >= 50
        ? `3 saatte %${prob3h} yağış riski var.`
        : current.gustKmh >= 42
          ? `${current.windNameTr} hamlesi (${current.gustKmh} km/sa) zorlayabilir.`
          : aqi !== null && aqi > 55
            ? `Hava kalitesi orta-kötü (AQI ${aqi}); hafif yürüyüş tercih edin.`
            : feelsLike.outdoorC <= 2
              ? `Hissedilen ${Math.round(feelsLike.outdoorC)}° çok soğuk — sıkı giyinin.`
              : `Hissedilen ${Math.round(feelsLike.outdoorC)}° yüksek — gölge saatleri seçin.`;
    runWalk = {
      id: 'run_walk',
      titleTr: 'Koşu & Yürüyüş',
      verdictTr: 'Tedbirli',
      detailTr: reason,
      tone: 'caution',
    };
  } else {
    runWalk = {
      id: 'run_walk',
      titleTr: 'Koşu & Yürüyüş',
      verdictTr: 'İdeal',
      detailTr: `Kuru hava ve ${Math.round(feelsLike.outdoorC)}° dış mekan hissiyle çok uygun.`,
      tone: 'great',
    };
  }

  // 2. Araba Yıkama (48h dry window)
  let carWash: ActivityRecommendation;
  if (rain.status === 'raining' || probToday >= 55) {
    carWash = {
      id: 'car_wash',
      titleTr: 'Araba Yıkama',
      verdictTr: 'Erteleyin',
      detailTr: `Bugün yağış riski %${Math.max(probToday, rain.status === 'raining' ? 95 : 0)} — boşuna yıkatmayın.`,
      tone: 'avoid',
    };
  } else if (tomorrowProb >= 45 || tomorrowMm >= 1.0) {
    carWash = {
      id: 'car_wash',
      titleTr: 'Araba Yıkama',
      verdictTr: 'Yarın Yağabilir',
      detailTr: `Bugün kuru ama yarın %${tomorrowProb} yağış olasılığı var.`,
      tone: 'caution',
    };
  } else if (probToday >= 30 || current.gustKmh >= 45) {
    carWash = {
      id: 'car_wash',
      titleTr: 'Araba Yıkama',
      verdictTr: 'Orta',
      detailTr:
        current.gustKmh >= 45
          ? 'Kuru ama kuvvetli rüzgar toz taşıyabilir.'
          : `Hafif yerel geçiş ihtimali (%${probToday}) mevcut.`,
      tone: 'caution',
    };
  } else {
    carWash = {
      id: 'car_wash',
      titleTr: 'Araba Yıkama',
      verdictTr: 'Tam Zamanı',
      detailTr: 'Önümüzdeki 48 saat yağış riski düşük — gönül rahatlığıyla yıkatabilirsiniz.',
      tone: 'great',
    };
  }

  // 3. Balkonda Çamaşır Kurutma
  let laundry: ActivityRecommendation;
  if (rain.status === 'raining' || prob6h >= 50) {
    laundry = {
      id: 'laundry',
      titleTr: 'Çamaşır Kurutma',
      verdictTr: 'İçeride Kurutun',
      detailTr:
        rain.status === 'raining'
          ? 'Şu an yağış var; dışarı asmayın.'
          : `6 saat içinde %${prob6h} yağış riski nedeniyle balkona asmayın.`,
      tone: 'avoid',
    };
  } else if (current.humidityPct >= 82 || prob6h >= 30 || current.airTempC <= 5) {
    laundry = {
      id: 'laundry',
      titleTr: 'Çamaşır Kurutma',
      verdictTr: 'Yavaş Kurur',
      detailTr:
        current.humidityPct >= 82
          ? `Nem (%${current.humidityPct}) yüksek, kuruma süresi uzar.`
          : prob6h >= 30
            ? `6 saatlik %${prob6h} hafif geçiş riskine dikkat edin.`
            : 'Soğuk hava nedeniyle kuruma yavaş olur.',
      tone: 'caution',
    };
  } else {
    laundry = {
      id: 'laundry',
      titleTr: 'Çamaşır Kurutma',
      verdictTr: 'Hızlı Kurur',
      detailTr: `Kuru hava, %${current.humidityPct} nem ve ${current.windKmh} km/sa esintiyle ideal.`,
      tone: 'great',
    };
  }

  // 4. Dışarı & Ulaşım
  let commute: ActivityRecommendation;
  if (rain.status === 'raining' && current.gustKmh >= 40) {
    commute = {
      id: 'commute',
      titleTr: 'Dışarı & Ulaşım',
      verdictTr: 'Zorlu Koşul',
      detailTr: `Yağış + ${current.gustKmh} km/sa hamle — şemsiye ters dönebilir, yağmurluk seçin.`,
      tone: 'avoid',
    };
  } else if (rain.status === 'raining' || prob6h >= 55 || current.gustKmh >= 45 || feelsLike.outdoorC <= 3) {
    commute = {
      id: 'commute',
      titleTr: 'Dışarı & Ulaşım',
      verdictTr: 'Hazırlıklı Çıkın',
      detailTr:
        rain.status === 'raining' || prob6h >= 55
          ? 'Su geçirmez ayakkabı ve şemsiye yanınızda olsun.'
          : feelsLike.outdoorC <= 3
            ? `Dışarıda ${Math.round(feelsLike.outdoorC)}° hissediliyor — rüzgarlık/mont şart.`
            : `${current.windNameTr} hamlesi (${current.gustKmh} km/sa) açık alanlarda sert.`,
      tone: 'caution',
    };
  } else {
    commute = {
      id: 'commute',
      titleTr: 'Dışarı & Ulaşım',
      verdictTr: 'Rahat',
      detailTr: `Yağışsız ve konforlu (${feelsLike.comfortLabel.toLocaleLowerCase('tr-TR')}) dış mekan koşulları.`,
      tone: 'great',
    };
  }

  return [runWalk, carWash, laundry, commute];
}
