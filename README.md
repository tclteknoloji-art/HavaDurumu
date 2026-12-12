# HavaDurumu — iPhone Web PWA

**Dışarıda Hissedilen Sıcaklık** ve **Sıfır Yanlış Alarm Yağış Doğrulaması** odaklı, Türkiye (İstanbul / Avcılar dahil) için tasarlanmış açık kaynaklı iPhone Web PWA hava durumu uygulaması.

## Neden HavaDurumu? (7 Uygulama İncelemesi Özeti)

Apple Weather, MGM, AccuWeather, Windy, Yr.no, Foreca ve Open-Meteo incelenerek her birinin en güçlü yönleri birleştirildi ve zayıf yönleri giderildi:

- **Yanlış Yağmur Koruması (Avcılar / Marmara Mikroiklimi):**
  - **Canlı Radar Doğrulaması:** `RainViewer` (`z=7`, ~0,92 km/px, sınır-dikişli `<canvas>` piksel çözümleme) ile tam konumunuzdaki gerçek yağış yankısı (dBZ) ölçülür.
  - **4 Bağımsız Model Uzlaşısı:** Tek bir Open-Meteo çağrısında `DWD ICON-EU (7 km)`, `ECMWF IFS`, `NOAA GFS` ve `Météo-France ARPEGE (10 km)` modelleri oylanır; `<0,2 mm/sa` eser nem ve kuru alt atmosfer (virga) sinyalleri filtrelenir.
- **Dışarıda Hissedilen Sıcaklık Motoru (Steadman 1984/1994 & ECMWF thermofeel):**
  - Rüzgar + hamle (`wind_gusts_10m`), bağıl nem ve doğrudan/yayınık güneş ışınımını birleştirerek **Güneşte** ve **Gölgede** dış mekan hissini ayrı ayrı hesaplar; Türkçe rüzgar adları (*Poyraz, Lodos, Karayel* vb.) ve giyim önerisi sunar.
- **iPhone Safari Web PWA Odaklı:**
  - `viewport-fit=cover`, `env(safe-area-inset-*)`, opak `180×180` `apple-touch-icon`, `manifest.webmanifest`, Workbox Service Worker çevrimdışı desteği, 15 dk önbellek, 16px arama alanı (otomatik yakınlaştırmasız) ve Türkçe *"Ana Ekrana Ekle"* rehberi.
- **Hibrit Türkiye İlçe Araması:**
  - 39 İstanbul ilçesi + 81 il + büyükşehir ilçeleri gömülü katalogda 0ms çalışır (`avcilar` → `Avcılar`, `kadikoy` → `Kadıköy`), detay/mahalle ve GPS ters konum çözümleme için OpenStreetMap Nominatim kullanılır.

## Kurulum ve Çalıştırma

```bash
npm install
npm run dev
```

## Testler ve Üretim Derlemesi

```bash
npm run typecheck
npm test
npm run build
npm run preview
```

## iPhone’da Kullanma (Ana Ekrana Ekle)

1. Uygulamayı HTTPS üzerinden yayınlayın (örn. **Vercel**, **Cloudflare Pages** veya **Netlify** — sıfır API anahtarı ve sıfır backend gerektirir).
2. iPhone’da **Safari** ile bağlantıyı açın.
3. Alt menüden **Paylaş** → **Ana Ekrana Ekle** seçeneğine dokunun.
4. Ana ekrandaki **HavaDurumu** simgesinden tam ekran uygulama gibi açın; GPS konum izni vererek bulunduğunuz ilçenin doğrulanmış hava durumunu anlık takip edin.

## Veri Kaynakları ve Atıflar

- **Hava Modelleri:** [Open-Meteo](https://open-meteo.com/) (`DWD ICON-EU`, `ECMWF IFS`, `NOAA GFS`, `Météo-France ARPEGE`) — CC BY 4.0
- **Canlı Yağış Radarı:** [RainViewer](https://www.rainviewer.com/)
- **Konum Çözümleme:** OpenStreetMap Nominatim