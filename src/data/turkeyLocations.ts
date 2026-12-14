import type { SavedLocation } from '../types/weather';

export const DEFAULT_LOCATION: SavedLocation = {
  id: 'tr-ist-avcilar',
  name: 'Avcılar',
  province: 'İstanbul',
  country: 'Türkiye',
  lat: 40.9792,
  lon: 28.7214,
};

/**
 * Embedded zero-latency Turkish location catalog:
 * - All 39 Istanbul districts (solving Open-Meteo Geocoding's Turkish district bug)
 * - Major metropolitan districts of Ankara, İzmir, Bursa, Antalya, Adana, Kocaeli
 * - All 81 Turkish provincial centers
 */
export const TURKEY_LOCATIONS: readonly SavedLocation[] = [
  // İstanbul — 39 İlçe (Avcılar first as default anchor)
  DEFAULT_LOCATION,
  { id: 'tr-ist-kadikoy', name: 'Kadıköy', province: 'İstanbul', country: 'Türkiye', lat: 40.9909, lon: 29.0293 },
  { id: 'tr-ist-besiktas', name: 'Beşiktaş', province: 'İstanbul', country: 'Türkiye', lat: 41.043, lon: 29.0073 },
  { id: 'tr-ist-bakirkoy', name: 'Bakırköy', province: 'İstanbul', country: 'Türkiye', lat: 40.9801, lon: 28.8721 },
  { id: 'tr-ist-beylikduzu', name: 'Beylikdüzü', province: 'İstanbul', country: 'Türkiye', lat: 41.0011, lon: 28.6419 },
  { id: 'tr-ist-kucukcekmece', name: 'Küçükçekmece', province: 'İstanbul', country: 'Türkiye', lat: 41.0044, lon: 28.7803 },
  { id: 'tr-ist-esenyurt', name: 'Esenyurt', province: 'İstanbul', country: 'Türkiye', lat: 41.0343, lon: 28.6801 },
  { id: 'tr-ist-sisli', name: 'Şişli', province: 'İstanbul', country: 'Türkiye', lat: 41.0602, lon: 28.9877 },
  { id: 'tr-ist-uskudar', name: 'Üsküdar', province: 'İstanbul', country: 'Türkiye', lat: 41.0234, lon: 29.0152 },
  { id: 'tr-ist-fatih', name: 'Fatih', province: 'İstanbul', country: 'Türkiye', lat: 41.0186, lon: 28.9397 },
  { id: 'tr-ist-beyoglu', name: 'Beyoğlu', province: 'İstanbul', country: 'Türkiye', lat: 41.0369, lon: 28.9775 },
  { id: 'tr-ist-sariyer', name: 'Sarıyer', province: 'İstanbul', country: 'Türkiye', lat: 41.1669, lon: 29.057 },
  { id: 'tr-ist-atasehir', name: 'Ataşehir', province: 'İstanbul', country: 'Türkiye', lat: 40.9833, lon: 29.1278 },
  { id: 'tr-ist-maltepe', name: 'Maltepe', province: 'İstanbul', country: 'Türkiye', lat: 40.9357, lon: 29.1551 },
  { id: 'tr-ist-kartal', name: 'Kartal', province: 'İstanbul', country: 'Türkiye', lat: 40.8886, lon: 29.1856 },
  { id: 'tr-ist-pendik', name: 'Pendik', province: 'İstanbul', country: 'Türkiye', lat: 40.8768, lon: 29.2348 },
  { id: 'tr-ist-tuzla', name: 'Tuzla', province: 'İstanbul', country: 'Türkiye', lat: 40.8165, lon: 29.3006 },
  { id: 'tr-ist-umraniye', name: 'Ümraniye', province: 'İstanbul', country: 'Türkiye', lat: 41.0167, lon: 29.1167 },
  { id: 'tr-ist-basaksehir', name: 'Başakşehir', province: 'İstanbul', country: 'Türkiye', lat: 41.0976, lon: 28.806 },
  { id: 'tr-ist-bahcelievler', name: 'Bahçelievler', province: 'İstanbul', country: 'Türkiye', lat: 41.0022, lon: 28.8594 },
  { id: 'tr-ist-bagcilar', name: 'Bağcılar', province: 'İstanbul', country: 'Türkiye', lat: 41.039, lon: 28.8567 },
  { id: 'tr-ist-buyukcekmece', name: 'Büyükçekmece', province: 'İstanbul', country: 'Türkiye', lat: 41.0211, lon: 28.5847 },
  { id: 'tr-ist-silivri', name: 'Silivri', province: 'İstanbul', country: 'Türkiye', lat: 41.0736, lon: 28.2467 },
  { id: 'tr-ist-catalca', name: 'Çatalca', province: 'İstanbul', country: 'Türkiye', lat: 41.1436, lon: 28.4614 },
  { id: 'tr-ist-arnavutkoy', name: 'Arnavutköy', province: 'İstanbul', country: 'Türkiye', lat: 41.1856, lon: 28.7411 },
  { id: 'tr-ist-eyupsultan', name: 'Eyüpsultan', province: 'İstanbul', country: 'Türkiye', lat: 41.0478, lon: 28.9333 },
  { id: 'tr-ist-kagithane', name: 'Kağıthane', province: 'İstanbul', country: 'Türkiye', lat: 41.0789, lon: 28.9722 },
  { id: 'tr-ist-gaziosmanpasa', name: 'Gaziosmanpaşa', province: 'İstanbul', country: 'Türkiye', lat: 41.0694, lon: 28.9125 },
  { id: 'tr-ist-sultangazi', name: 'Sultangazi', province: 'İstanbul', country: 'Türkiye', lat: 41.1067, lon: 28.8672 },
  { id: 'tr-ist-bayrampasa', name: 'Bayrampaşa', province: 'İstanbul', country: 'Türkiye', lat: 41.0467, lon: 28.9022 },
  { id: 'tr-ist-esenler', name: 'Esenler', province: 'İstanbul', country: 'Türkiye', lat: 41.0439, lon: 28.8761 },
  { id: 'tr-ist-gungoren', name: 'Güngören', province: 'İstanbul', country: 'Türkiye', lat: 41.0228, lon: 28.8781 },
  { id: 'tr-ist-zeytinburnu', name: 'Zeytinburnu', province: 'İstanbul', country: 'Türkiye', lat: 40.9944, lon: 28.9042 },
  { id: 'tr-ist-beykoz', name: 'Beykoz', province: 'İstanbul', country: 'Türkiye', lat: 41.1353, lon: 29.0928 },
  { id: 'tr-ist-cekmekoy', name: 'Çekmeköy', province: 'İstanbul', country: 'Türkiye', lat: 41.0339, lon: 29.1767 },
  { id: 'tr-ist-sancaktepe', name: 'Sancaktepe', province: 'İstanbul', country: 'Türkiye', lat: 41.0022, lon: 29.2314 },
  { id: 'tr-ist-sultanbeyli', name: 'Sultanbeyli', province: 'İstanbul', country: 'Türkiye', lat: 40.9675, lon: 29.2669 },
  { id: 'tr-ist-sile', name: 'Şile', province: 'İstanbul', country: 'Türkiye', lat: 41.1764, lon: 29.6133 },
  { id: 'tr-ist-adalar', name: 'Adalar', province: 'İstanbul', country: 'Türkiye', lat: 40.8761, lon: 29.1286 },

  // Major Metropolitan Districts (Ankara, İzmir, Bursa, Antalya, Adana, Kocaeli, Muğla)
  { id: 'tr-ank-cankaya', name: 'Çankaya', province: 'Ankara', country: 'Türkiye', lat: 39.918, lon: 32.862 },
  { id: 'tr-ank-kecioren', name: 'Keçiören', province: 'Ankara', country: 'Türkiye', lat: 39.9989, lon: 32.8625 },
  { id: 'tr-ank-yenimahalle', name: 'Yenimahalle', province: 'Ankara', country: 'Türkiye', lat: 39.9692, lon: 32.8114 },
  { id: 'tr-ank-etimesgut', name: 'Etimesgut', province: 'Ankara', country: 'Türkiye', lat: 39.9547, lon: 32.6817 },
  { id: 'tr-izm-konak', name: 'Konak', province: 'İzmir', country: 'Türkiye', lat: 38.4192, lon: 27.1287 },
  { id: 'tr-izm-karsiyaka', name: 'Karşıyaka', province: 'İzmir', country: 'Türkiye', lat: 38.4596, lon: 27.1194 },
  { id: 'tr-izm-bornova', name: 'Bornova', province: 'İzmir', country: 'Türkiye', lat: 38.4697, lon: 27.2137 },
  { id: 'tr-izm-cesme', name: 'Çeşme', province: 'İzmir', country: 'Türkiye', lat: 38.3228, lon: 26.3064 },
  { id: 'tr-bur-nilufer', name: 'Nilüfer', province: 'Bursa', country: 'Türkiye', lat: 40.2128, lon: 28.9839 },
  { id: 'tr-bur-osmangazi', name: 'Osmangazi', province: 'Bursa', country: 'Türkiye', lat: 40.1956, lon: 29.0601 },
  { id: 'tr-ant-muratpasa', name: 'Muratpaşa', province: 'Antalya', country: 'Türkiye', lat: 36.8841, lon: 30.7056 },
  { id: 'tr-ant-konyaalti', name: 'Konyaaltı', province: 'Antalya', country: 'Türkiye', lat: 36.8686, lon: 30.6378 },
  { id: 'tr-ant-alanya', name: 'Alanya', province: 'Antalya', country: 'Türkiye', lat: 36.5438, lon: 31.9998 },
  { id: 'tr-ada-seyhan', name: 'Seyhan', province: 'Adana', country: 'Türkiye', lat: 36.9914, lon: 35.3308 },
  { id: 'tr-koc-gebze', name: 'Gebze', province: 'Kocaeli', country: 'Türkiye', lat: 40.8028, lon: 29.4307 },
  { id: 'tr-koc-izmit', name: 'İzmit', province: 'Kocaeli', country: 'Türkiye', lat: 40.7654, lon: 29.9408 },
  { id: 'tr-mug-bodrum', name: 'Bodrum', province: 'Muğla', country: 'Türkiye', lat: 37.0344, lon: 27.4305 },
  { id: 'tr-mug-fethiye', name: 'Fethiye', province: 'Muğla', country: 'Türkiye', lat: 36.6217, lon: 29.1164 },
  { id: 'tr-mug-marmaris', name: 'Marmaris', province: 'Muğla', country: 'Türkiye', lat: 36.855, lon: 28.2742 },

  // 81 İl Merkezleri
  { id: 'tr-01-adana', name: 'Adana', province: 'Adana', country: 'Türkiye', lat: 37.0, lon: 35.3213 },
  { id: 'tr-02-adiyaman', name: 'Adıyaman', province: 'Adıyaman', country: 'Türkiye', lat: 37.7648, lon: 38.2786 },
  { id: 'tr-03-afyonkarahisar', name: 'Afyonkarahisar', province: 'Afyonkarahisar', country: 'Türkiye', lat: 38.7507, lon: 30.5567 },
  { id: 'tr-04-agri', name: 'Ağrı', province: 'Ağrı', country: 'Türkiye', lat: 39.7191, lon: 43.0503 },
  { id: 'tr-05-amasya', name: 'Amasya', province: 'Amasya', country: 'Türkiye', lat: 40.6499, lon: 35.8353 },
  { id: 'tr-06-ankara', name: 'Ankara', province: 'Ankara', country: 'Türkiye', lat: 39.9334, lon: 32.8597 },
  { id: 'tr-07-antalya', name: 'Antalya', province: 'Antalya', country: 'Türkiye', lat: 36.8969, lon: 30.7133 },
  { id: 'tr-08-artvin', name: 'Artvin', province: 'Artvin', country: 'Türkiye', lat: 41.1828, lon: 41.8183 },
  { id: 'tr-09-aydin', name: 'Aydın', province: 'Aydın', country: 'Türkiye', lat: 37.856, lon: 27.8416 },
  { id: 'tr-10-balikesir', name: 'Balıkesir', province: 'Balıkesir', country: 'Türkiye', lat: 39.6484, lon: 27.8826 },
  { id: 'tr-11-bilecik', name: 'Bilecik', province: 'Bilecik', country: 'Türkiye', lat: 40.1451, lon: 29.9799 },
  { id: 'tr-12-bingol', name: 'Bingöl', province: 'Bingöl', country: 'Türkiye', lat: 38.8855, lon: 40.4966 },
  { id: 'tr-13-bitlis', name: 'Bitlis', province: 'Bitlis', country: 'Türkiye', lat: 38.4006, lon: 42.1095 },
  { id: 'tr-14-bolu', name: 'Bolu', province: 'Bolu', country: 'Türkiye', lat: 40.735, lon: 31.6061 },
  { id: 'tr-15-burdur', name: 'Burdur', province: 'Burdur', country: 'Türkiye', lat: 37.7203, lon: 30.2908 },
  { id: 'tr-16-bursa', name: 'Bursa', province: 'Bursa', country: 'Türkiye', lat: 40.1885, lon: 29.061 },
  { id: 'tr-17-canakkale', name: 'Çanakkale', province: 'Çanakkale', country: 'Türkiye', lat: 40.1553, lon: 26.4142 },
  { id: 'tr-18-cankiri', name: 'Çankırı', province: 'Çankırı', country: 'Türkiye', lat: 40.6013, lon: 33.6134 },
  { id: 'tr-19-corum', name: 'Çorum', province: 'Çorum', country: 'Türkiye', lat: 40.5506, lon: 34.9556 },
  { id: 'tr-20-denizli', name: 'Denizli', province: 'Denizli', country: 'Türkiye', lat: 37.7765, lon: 29.0864 },
  { id: 'tr-21-diyarbakir', name: 'Diyarbakır', province: 'Diyarbakır', country: 'Türkiye', lat: 37.9144, lon: 40.2306 },
  { id: 'tr-22-edirne', name: 'Edirne', province: 'Edirne', country: 'Türkiye', lat: 41.6771, lon: 26.5557 },
  { id: 'tr-23-elazig', name: 'Elazığ', province: 'Elazığ', country: 'Türkiye', lat: 38.681, lon: 39.2264 },
  { id: 'tr-24-erzincan', name: 'Erzincan', province: 'Erzincan', country: 'Türkiye', lat: 39.75, lon: 39.5 },
  { id: 'tr-25-erzurum', name: 'Erzurum', province: 'Erzurum', country: 'Türkiye', lat: 39.9, lon: 41.27 },
  { id: 'tr-26-eskisehir', name: 'Eskişehir', province: 'Eskişehir', country: 'Türkiye', lat: 39.7767, lon: 30.5206 },
  { id: 'tr-27-gaziantep', name: 'Gaziantep', province: 'Gaziantep', country: 'Türkiye', lat: 37.0662, lon: 37.3833 },
  { id: 'tr-28-giresun', name: 'Giresun', province: 'Giresun', country: 'Türkiye', lat: 40.9128, lon: 38.3895 },
  { id: 'tr-29-gumushane', name: 'Gümüşhane', province: 'Gümüşhane', country: 'Türkiye', lat: 40.4603, lon: 39.4814 },
  { id: 'tr-30-hakkari', name: 'Hakkari', province: 'Hakkari', country: 'Türkiye', lat: 37.5833, lon: 43.7408 },
  { id: 'tr-31-hatay', name: 'Hatay', province: 'Hatay', country: 'Türkiye', lat: 36.2023, lon: 36.1613 },
  { id: 'tr-32-isparta', name: 'Isparta', province: 'Isparta', country: 'Türkiye', lat: 37.7648, lon: 30.5566 },
  { id: 'tr-33-mersin', name: 'Mersin', province: 'Mersin', country: 'Türkiye', lat: 36.8, lon: 34.6333 },
  { id: 'tr-34-istanbul', name: 'İstanbul', province: 'İstanbul', country: 'Türkiye', lat: 41.0082, lon: 28.9784 },
  { id: 'tr-35-izmir', name: 'İzmir', province: 'İzmir', country: 'Türkiye', lat: 38.4237, lon: 27.1428 },
  { id: 'tr-36-kars', name: 'Kars', province: 'Kars', country: 'Türkiye', lat: 40.6013, lon: 43.0975 },
  { id: 'tr-37-kastamonu', name: 'Kastamonu', province: 'Kastamonu', country: 'Türkiye', lat: 41.3887, lon: 33.7827 },
  { id: 'tr-38-kayseri', name: 'Kayseri', province: 'Kayseri', country: 'Türkiye', lat: 38.7312, lon: 35.4787 },
  { id: 'tr-39-kirklareli', name: 'Kırklareli', province: 'Kırklareli', country: 'Türkiye', lat: 41.7333, lon: 27.2167 },
  { id: 'tr-40-kirsehir', name: 'Kırşehir', province: 'Kırşehir', country: 'Türkiye', lat: 39.1425, lon: 34.1709 },
  { id: 'tr-41-kocaeli', name: 'Kocaeli', province: 'Kocaeli', country: 'Türkiye', lat: 40.7654, lon: 29.9408 },
  { id: 'tr-42-konya', name: 'Konya', province: 'Konya', country: 'Türkiye', lat: 37.8746, lon: 32.4932 },
  { id: 'tr-43-kutahya', name: 'Kütahya', province: 'Kütahya', country: 'Türkiye', lat: 39.4167, lon: 29.9833 },
  { id: 'tr-44-malatya', name: 'Malatya', province: 'Malatya', country: 'Türkiye', lat: 38.3552, lon: 38.3095 },
  { id: 'tr-45-manisa', name: 'Manisa', province: 'Manisa', country: 'Türkiye', lat: 38.6191, lon: 27.4289 },
  { id: 'tr-46-kahramanmaras', name: 'Kahramanmaraş', province: 'Kahramanmaraş', country: 'Türkiye', lat: 37.5858, lon: 36.9371 },
  { id: 'tr-47-mardin', name: 'Mardin', province: 'Mardin', country: 'Türkiye', lat: 37.3212, lon: 40.7245 },
  { id: 'tr-48-mugla', name: 'Muğla', province: 'Muğla', country: 'Türkiye', lat: 37.2153, lon: 28.3636 },
  { id: 'tr-49-mus', name: 'Muş', province: 'Muş', country: 'Türkiye', lat: 38.7432, lon: 41.5064 },
  { id: 'tr-50-nevsehir', name: 'Nevşehir', province: 'Nevşehir', country: 'Türkiye', lat: 38.6244, lon: 34.7239 },
  { id: 'tr-51-nigde', name: 'Niğde', province: 'Niğde', country: 'Türkiye', lat: 37.9667, lon: 34.6833 },
  { id: 'tr-52-ordu', name: 'Ordu', province: 'Ordu', country: 'Türkiye', lat: 40.9839, lon: 37.8764 },
  { id: 'tr-53-rize', name: 'Rize', province: 'Rize', country: 'Türkiye', lat: 41.0201, lon: 40.5234 },
  { id: 'tr-54-sakarya', name: 'Sakarya', province: 'Sakarya', country: 'Türkiye', lat: 40.7569, lon: 30.3783 },
  { id: 'tr-55-samsun', name: 'Samsun', province: 'Samsun', country: 'Türkiye', lat: 41.2867, lon: 36.33 },
  { id: 'tr-56-siirt', name: 'Siirt', province: 'Siirt', country: 'Türkiye', lat: 37.9333, lon: 41.95 },
  { id: 'tr-57-sinop', name: 'Sinop', province: 'Sinop', country: 'Türkiye', lat: 42.0231, lon: 35.1531 },
  { id: 'tr-58-sivas', name: 'Sivas', province: 'Sivas', country: 'Türkiye', lat: 39.7477, lon: 37.0179 },
  { id: 'tr-59-tekirdag', name: 'Tekirdağ', province: 'Tekirdağ', country: 'Türkiye', lat: 40.9833, lon: 27.5167 },
  { id: 'tr-60-tokat', name: 'Tokat', province: 'Tokat', country: 'Türkiye', lat: 40.3167, lon: 36.55 },
  { id: 'tr-61-trabzon', name: 'Trabzon', province: 'Trabzon', country: 'Türkiye', lat: 41.0015, lon: 39.7178 },
  { id: 'tr-62-tunceli', name: 'Tunceli', province: 'Tunceli', country: 'Türkiye', lat: 39.1079, lon: 39.5401 },
  { id: 'tr-63-sanliurfa', name: 'Şanlıurfa', province: 'Şanlıurfa', country: 'Türkiye', lat: 37.1674, lon: 38.7955 },
  { id: 'tr-64-usak', name: 'Uşak', province: 'Uşak', country: 'Türkiye', lat: 38.6823, lon: 29.4082 },
  { id: 'tr-65-van', name: 'Van', province: 'Van', country: 'Türkiye', lat: 38.4942, lon: 43.38 },
  { id: 'tr-66-yozgat', name: 'Yozgat', province: 'Yozgat', country: 'Türkiye', lat: 39.8181, lon: 34.8147 },
  { id: 'tr-67-zonguldak', name: 'Zonguldak', province: 'Zonguldak', country: 'Türkiye', lat: 41.4564, lon: 31.7987 },
  { id: 'tr-68-aksaray', name: 'Aksaray', province: 'Aksaray', country: 'Türkiye', lat: 38.3687, lon: 34.037 },
  { id: 'tr-69-bayburt', name: 'Bayburt', province: 'Bayburt', country: 'Türkiye', lat: 40.2552, lon: 40.2249 },
  { id: 'tr-70-karaman', name: 'Karaman', province: 'Karaman', country: 'Türkiye', lat: 37.1759, lon: 33.2287 },
  { id: 'tr-71-kirikkale', name: 'Kırıkkale', province: 'Kırıkkale', country: 'Türkiye', lat: 39.8468, lon: 33.5153 },
  { id: 'tr-72-batman', name: 'Batman', province: 'Batman', country: 'Türkiye', lat: 37.8812, lon: 41.1351 },
  { id: 'tr-73-sirnak', name: 'Şırnak', province: 'Şırnak', country: 'Türkiye', lat: 37.5164, lon: 42.4611 },
  { id: 'tr-74-bartin', name: 'Bartın', province: 'Bartın', country: 'Türkiye', lat: 41.6344, lon: 32.3375 },
  { id: 'tr-75-ardahan', name: 'Ardahan', province: 'Ardahan', country: 'Türkiye', lat: 41.1105, lon: 42.7022 },
  { id: 'tr-76-igdir', name: 'Iğdır', province: 'Iğdır', country: 'Türkiye', lat: 39.9167, lon: 44.0333 },
  { id: 'tr-77-yalova', name: 'Yalova', province: 'Yalova', country: 'Türkiye', lat: 40.65, lon: 29.2667 },
  { id: 'tr-78-karabuk', name: 'Karabük', province: 'Karabük', country: 'Türkiye', lat: 41.2061, lon: 32.6204 },
  { id: 'tr-79-kilis', name: 'Kilis', province: 'Kilis', country: 'Türkiye', lat: 36.7184, lon: 37.1212 },
  { id: 'tr-80-osmaniye', name: 'Osmaniye', province: 'Osmaniye', country: 'Türkiye', lat: 37.0742, lon: 36.2478 },
  { id: 'tr-81-duzce', name: 'Düzce', province: 'Düzce', country: 'Türkiye', lat: 40.8438, lon: 31.1565 },

  // Ek Yoğun Nüfuslu / Popüler Büyükşehir İlçeleri
  { id: 'tr-ank-mamak', name: 'Mamak', province: 'Ankara', country: 'Türkiye', lat: 39.9278, lon: 32.9183 },
  { id: 'tr-ank-altindag', name: 'Altındağ', province: 'Ankara', country: 'Türkiye', lat: 39.9506, lon: 32.8758 },
  { id: 'tr-ank-sincan', name: 'Sincan', province: 'Ankara', country: 'Türkiye', lat: 39.9742, lon: 32.5819 },
  { id: 'tr-ank-golbasi', name: 'Gölbaşı', province: 'Ankara', country: 'Türkiye', lat: 39.7908, lon: 32.8058 },
  { id: 'tr-ank-polatli', name: 'Polatlı', province: 'Ankara', country: 'Türkiye', lat: 39.5842, lon: 32.1472 },
  { id: 'tr-izm-buca', name: 'Buca', province: 'İzmir', country: 'Türkiye', lat: 38.3883, lon: 27.1753 },
  { id: 'tr-izm-cigli', name: 'Çiğli', province: 'İzmir', country: 'Türkiye', lat: 38.4961, lon: 27.0581 },
  { id: 'tr-izm-gaziemir', name: 'Gaziemir', province: 'İzmir', country: 'Türkiye', lat: 38.3208, lon: 27.1292 },
  { id: 'tr-izm-urla', name: 'Urla', province: 'İzmir', country: 'Türkiye', lat: 38.3228, lon: 26.7647 },
  { id: 'tr-tek-corlu', name: 'Çorlu', province: 'Tekirdağ', country: 'Türkiye', lat: 41.1592, lon: 27.8003 },
  { id: 'tr-tek-cerkezkoy', name: 'Çerkezköy', province: 'Tekirdağ', country: 'Türkiye', lat: 41.2856, lon: 28.0003 },
  { id: 'tr-kir-luleburgaz', name: 'Lüleburgaz', province: 'Kırklareli', country: 'Türkiye', lat: 41.4056, lon: 27.3592 },
  { id: 'tr-bur-inegol', name: 'İnegöl', province: 'Bursa', country: 'Türkiye', lat: 40.0781, lon: 29.5133 },
  { id: 'tr-bur-yildirim', name: 'Yıldırım', province: 'Bursa', country: 'Türkiye', lat: 40.1869, lon: 29.1072 },
  { id: 'tr-bal-bandirma', name: 'Bandırma', province: 'Balıkesir', country: 'Türkiye', lat: 40.3522, lon: 27.9767 },
  { id: 'tr-bal-edremit', name: 'Edremit', province: 'Balıkesir', country: 'Türkiye', lat: 39.5961, lon: 27.0244 },
  { id: 'tr-bal-ayvalik', name: 'Ayvalık', province: 'Balıkesir', country: 'Türkiye', lat: 39.3192, lon: 26.6933 },
  { id: 'tr-ayd-kusadasi', name: 'Kuşadası', province: 'Aydın', country: 'Türkiye', lat: 37.8579, lon: 27.261 },
  { id: 'tr-ayd-didim', name: 'Didim', province: 'Aydın', country: 'Türkiye', lat: 37.3756, lon: 27.2678 },
  { id: 'tr-ant-manavgat', name: 'Manavgat', province: 'Antalya', country: 'Türkiye', lat: 36.7867, lon: 31.4431 },
  { id: 'tr-ant-kemer', name: 'Kemer', province: 'Antalya', country: 'Türkiye', lat: 36.5978, lon: 30.5606 },
  { id: 'tr-ant-kas', name: 'Kaş', province: 'Antalya', country: 'Türkiye', lat: 36.2018, lon: 29.6377 },
  { id: 'tr-mer-tarsus', name: 'Tarsus', province: 'Mersin', country: 'Türkiye', lat: 36.9165, lon: 34.8952 },
  { id: 'tr-hat-iskenderun', name: 'İskenderun', province: 'Hatay', country: 'Türkiye', lat: 36.5872, lon: 36.1735 },
  { id: 'tr-koc-darica', name: 'Darıca', province: 'Kocaeli', country: 'Türkiye', lat: 40.7697, lon: 29.3753 },
  { id: 'tr-koc-korfez', name: 'Körfez', province: 'Kocaeli', country: 'Türkiye', lat: 40.7764, lon: 29.7364 },
  { id: 'tr-koc-golcuk', name: 'Gölcük', province: 'Kocaeli', country: 'Türkiye', lat: 40.7167, lon: 29.8194 },
  { id: 'tr-sak-sapanca', name: 'Sapanca', province: 'Sakarya', country: 'Türkiye', lat: 40.6914, lon: 30.2675 },
  { id: 'tr-nev-urgup', name: 'Ürgüp', province: 'Nevşehir', country: 'Türkiye', lat: 38.6306, lon: 34.9125 },
];

export const QUICK_PICK_IDS = [
  'tr-ist-avcilar',
  'tr-ist-kadikoy',
  'tr-ist-besiktas',
  'tr-ist-bakirkoy',
  'tr-ank-cankaya',
  'tr-izm-konak',
] as const;

/** Common Turkish district abbreviations, spaced spellings, and well-known semtler */
const LOCATION_ALIASES: Record<string, readonly string[]> = {
  'tr-ist-gaziosmanpasa': ['gop', 'gazi osman pasa', 'gazi osmanpasa', 'kucukkoy'],
  'tr-ist-eyupsultan': ['eyup', 'eyup sultan', 'gokturk', 'kemerburgaz'],
  'tr-ist-kucukcekmece': ['kucuk cekmece', 'kcekmece', 'halkali', 'sefakoy', 'atakent'],
  'tr-ist-buyukcekmece': ['buyuk cekmece', 'bcekmece', 'mimaroba', 'mimarsinan'],
  'tr-ist-beylikduzu': ['beylik duzu', 'bduzu', 'yakuplu', 'gurpinar'],
  'tr-ist-basaksehir': ['basak sehir', 'bahcesehir', 'kayasehir'],
  'tr-ist-bakirkoy': ['florya', 'atakoy', 'yesilkoy', 'yesilyurt'],
  'tr-ist-beyoglu': ['taksim', 'karakoy', 'cihangir', 'galata'],
  'tr-ist-sisli': ['mecidiyekoy', 'nisantasi', 'osmanbey', 'bomonti'],
  'tr-ist-besiktas': ['levent', 'etiler', 'ortakoy', 'bebek', 'arnavutkoy sahil'],
  'tr-ist-kadikoy': ['moda', 'bostanci', 'suadiye', 'caddebostan', 'fenerbahce', 'goztepe', 'acibadem'],
  'tr-ist-sariyer': ['maslak', 'istinye', 'tarabya', 'yenikoy', 'zekeriyakoy'],
  'tr-ist-uskudar': ['cengelkoy', 'beylerbeyi', 'altunizade', 'kuzguncuk'],
  'tr-ist-bahcelievler': ['sirinevler', 'yenibosna', 'yayla'],
  'tr-ist-fatih': ['eminonu', 'sultanahmet', 'aksaray istanbul', 'balat'],
  'tr-ist-avcilar': ['ambarli', 'cihangir avcilar', 'denizkoskler', 'firuzkoy'],
  'tr-ist-pendik': ['kurtkoy', 'sabiha gokcen'],
  'tr-ank-cankaya': ['kizilay', 'tunali', 'bahcelievler ankara', 'oran', 'cayyolu'],
  'tr-izm-konak': ['alsancak', 'goztepe izmir', 'guzelyali'],
  'tr-03-afyonkarahisar': ['afyon'],
  'tr-27-gaziantep': ['antep'],
  'tr-46-kahramanmaras': ['maras', 'kahraman maras'],
  'tr-63-sanliurfa': ['urfa', 'sanli urfa'],
};

/**
 * Normalizes Turkish text & iOS NFKD decomposed Unicode (e.g. I + \u0307, s + \u0327)
 * to clean lowercase ASCII with collapsed single spaces and stripped punctuation.
 */
export function normalizeTurkish(input: string): string {
  return input
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[İI]/g, 'i')
    .replace(/ı/g, 'i')
    .replace(/[Ğğ]/g, 'g')
    .replace(/[Şş]/g, 's')
    .replace(/[Çç]/g, 'c')
    .replace(/[Öö]/g, 'o')
    .replace(/[Üü]/g, 'u')
    .toLowerCase()
    .replace(/[,/\\\-_.]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function searchLocalTurkishLocations(query: string, limit = 12): SavedLocation[] {
  const norm = normalizeTurkish(query);
  if (!norm) return [];

  const normCompact = norm.replace(/\s+/g, '');
  const tokens = norm.split(' ').filter(Boolean);

  // If the user typed a province name (e.g. "İstanbul"), allow browsing all its districts!
  const effectiveLimit =
    tokens.length === 1 && norm.length >= 4
      ? Math.max(limit, 40)
      : limit;

  const scored: Array<{ loc: SavedLocation; score: number }> = [];

  for (const loc of TURKEY_LOCATIONS) {
    const nameNorm = normalizeTurkish(loc.name);
    const provNorm = normalizeTurkish(loc.province);
    const nameCompact = nameNorm.replace(/\s+/g, '');
    const fullBoth = `${nameNorm} ${provNorm} ${provNorm} ${nameNorm}`;
    const fullCompact = `${nameCompact}${provNorm.replace(/\s+/g, '')}`;
    const aliases = LOCATION_ALIASES[loc.id] ?? [];

    let score = 0;

    if (nameNorm === norm || nameCompact === normCompact) {
      score = 110;
    } else if (aliases.some((a) => a === norm || a.replace(/\s+/g, '') === normCompact)) {
      score = 102;
    } else if (nameNorm.startsWith(norm) || nameCompact.startsWith(normCompact)) {
      score = 88;
    } else if (
      tokens.length >= 2 &&
      tokens.every(
        (t) =>
          nameNorm.includes(t) ||
          provNorm.includes(t) ||
          aliases.some((a) => a.includes(t))
      )
    ) {
      // Handles "İstanbul Gaziosmanpaşa", "Gaziosmanpaşa İstanbul", "İstanbul, GOP", etc.
      const matchesDistrict = tokens.some(
        (t) => nameNorm.includes(t) || aliases.some((a) => a.includes(t))
      );
      score = matchesDistrict ? 96 : 60;
    } else if (
      normCompact.length >= 4 &&
      (nameCompact.includes(normCompact) || fullCompact.includes(normCompact))
    ) {
      // Handles "gazi osman pasa" -> "gaziosmanpasa"
      score = 84;
    } else if (aliases.some((a) => a.startsWith(norm) || a.includes(norm))) {
      score = 76;
    } else if (nameNorm.includes(norm)) {
      score = 62;
    } else if (provNorm === norm) {
      // Exact province search (e.g., "istanbul") shows the province + all its districts cleanly
      score = nameNorm === provNorm ? 90 : 48;
    } else if (provNorm.startsWith(norm)) {
      score = 42;
    } else if (fullBoth.includes(norm)) {
      score = 30;
    }

    if (score > 0) {
      if (loc.id === DEFAULT_LOCATION.id && score < 100) score += 1;
      scored.push({ loc, score });
    }
  }

  scored.sort((a, b) => b.score - a.score || a.loc.name.localeCompare(b.loc.name, 'tr'));
  return scored.slice(0, effectiveLimit).map((s) => s.loc);
}
