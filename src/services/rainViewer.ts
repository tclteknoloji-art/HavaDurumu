import { decodeUniversalBluePixel, latLonToTilePixel } from '../data/rainviewerPalette';
import type { RadarFrame, RadarStatus, RadarVerification } from '../types/weather';

interface RainViewerMapsResponse {
  host?: string;
  radar?: {
    past?: RadarFrame[];
  };
}

const RADAR_ZOOM = 7; // Free tier max zoom (z>=8 returns watermark placeholder!)
const TILE_SIZE = 256;
const COLOR_SCHEME = 2; // Universal Blue

export function createUnavailableRadar(): RadarVerification {
  return {
    status: 'RADAR_UNAVAILABLE',
    localDbz: 0,
    nearbyDbz: 0,
    nearbyWetCoverage: 0,
    frameTimeUnix: null,
    host: null,
    frames: [],
    tileCoords: null,
    summaryTr: 'Canlı radar verisine ulaşılamadı; 4 bağımsız hava modeli uzlaşısı kullanılıyor.',
  };
}

export function buildRainViewerTileUrl(
  host: string,
  framePath: string,
  z: number,
  tx: number,
  ty: number
): string {
  return `${host}${framePath}/${TILE_SIZE}/${z}/${tx}/${ty}/${COLOR_SCHEME}/0_0.png`;
}

function loadCorsImage(url: string, timeoutMs = 5500): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    if (typeof Image === 'undefined') {
      reject(new Error('No DOM Image available'));
      return;
    }
    const img = new Image();
    img.crossOrigin = 'anonymous';
    const timer = setTimeout(() => {
      img.onload = null;
      img.onerror = null;
      reject(new Error('Radar tile timeout'));
    }, timeoutMs);

    img.onload = () => {
      clearTimeout(timer);
      resolve(img);
    };
    img.onerror = () => {
      clearTimeout(timer);
      reject(new Error('Radar tile load error'));
    };
    img.src = url;
  });
}

/**
 * Fetches RainViewer live radar manifest & decodes exact dBZ echo at (lat, lon)
 * using an offscreen <canvas> with cross-tile boundary stitching (critical for
 * Istanbul/Avcılar where py = 0 on tile (74, 48)!).
 */
export async function verifyLiveRadarAtLocation(
  lat: number,
  lon: number,
  signal?: AbortSignal
): Promise<RadarVerification> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 6000);
  const onAbort = () => controller.abort();
  signal?.addEventListener('abort', onAbort, { once: true });

  try {
    const res = await fetch('https://api.rainviewer.com/public/weather-maps.json', {
      signal: controller.signal,
    });
    if (!res.ok) return createUnavailableRadar();

    const manifest = (await res.json()) as RainViewerMapsResponse;
    const host = manifest.host;
    const pastFrames = manifest.radar?.past ?? [];
    if (!host || pastFrames.length === 0) return createUnavailableRadar();

    const latestFrame = pastFrames[pastFrames.length - 1];
    const coords = latLonToTilePixel(lat, lon, RADAR_ZOOM, TILE_SIZE);

    if (typeof document === 'undefined') {
      // Non-browser environment (e.g., unit tests): return manifest metadata only
      return {
        ...createUnavailableRadar(),
        host,
        frames: pastFrames,
        frameTimeUnix: latestFrame.time,
        tileCoords: coords,
      };
    }

    // Stitch a 3x3 neighborhood of tiles only for the sides we actually touch
    const radius = 8; // 17x17 window (~7.5 km radius at lat 41°)
    const dxOffsets = [0];
    const dyOffsets = [0];
    if (coords.px < radius) dxOffsets.push(-1);
    if (coords.px > TILE_SIZE - 1 - radius) dxOffsets.push(1);
    if (coords.py < radius) dyOffsets.push(-1);
    if (coords.py > TILE_SIZE - 1 - radius) dyOffsets.push(1);

    const tileMax = 1 << RADAR_ZOOM;
    const loadedTiles = new Map<string, HTMLImageElement>();

    await Promise.all(
      dxOffsets.flatMap((dx) =>
        dyOffsets.map(async (dy) => {
          const ntx = (coords.tx + dx + tileMax) % tileMax;
          const nty = coords.ty + dy;
          if (nty < 0 || nty >= tileMax) return;
          const url = buildRainViewerTileUrl(host, latestFrame.path, RADAR_ZOOM, ntx, nty);
          try {
            const img = await loadCorsImage(url);
            loadedTiles.set(`${dx},${dy}`, img);
          } catch {
            // Neighbor failure tolerated; center failure handled below
          }
        })
      )
    );

    if (!loadedTiles.has('0,0')) {
      return {
        ...createUnavailableRadar(),
        host,
        frames: pastFrames,
        frameTimeUnix: latestFrame.time,
        tileCoords: coords,
      };
    }

    // Draw stitched 3x3 tile canvas (768x768) centered at (TILE_SIZE + px, TILE_SIZE + py)
    const canvas = document.createElement('canvas');
    const windowSize = radius * 2 + 1; // 17x17
    canvas.width = windowSize;
    canvas.height = windowSize;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) return createUnavailableRadar();

    for (const [key, img] of loadedTiles.entries()) {
      const [dxStr, dyStr] = key.split(',');
      const dx = Number(dxStr);
      const dy = Number(dyStr);
      const destX = dx * TILE_SIZE - coords.px + radius;
      const destY = dy * TILE_SIZE - coords.py + radius;
      ctx.drawImage(img, destX, destY);
    }

    const imgData = ctx.getImageData(0, 0, windowSize, windowSize).data;

    let localDbz = 0; // 3x3 center (~1.4 km radius)
    let nearbyDbz = 0; // 15x15 ring (~7 km radius)
    let nearbyWetPixels = 0;
    let nearbyTotalPixels = 0;

    for (let y = 0; y < windowSize; y++) {
      for (let x = 0; x < windowSize; x++) {
        const distX = Math.abs(x - radius);
        const distY = Math.abs(y - radius);
        const offset = (y * windowSize + x) * 4;
        const dbz = decodeUniversalBluePixel(
          imgData[offset],
          imgData[offset + 1],
          imgData[offset + 2],
          imgData[offset + 3]
        );

        if (distX <= 1 && distY <= 1) {
          if (dbz > localDbz) localDbz = dbz;
        }
        if (distX <= 7 && distY <= 7) {
          nearbyTotalPixels++;
          if (dbz > nearbyDbz) nearbyDbz = dbz;
          if (dbz >= 15) nearbyWetPixels++;
        }
      }
    }

    const nearbyWetCoverage =
      nearbyTotalPixels > 0 ? Math.round((nearbyWetPixels / nearbyTotalPixels) * 100) / 100 : 0;

    let status: RadarStatus;
    let summaryTr: string;

    if (localDbz >= 20) {
      status = 'RADAR_CONFIRMED_RAIN';
      summaryTr = `Canlı radar konumunuzun tam üzerinde yağış yankısı (${localDbz} dBZ) doğruluyor.`;
    } else if (localDbz >= 15) {
      status = 'RADAR_LIGHT_DRIZZLE';
      summaryTr = `Radarda üzerinizde çok hafif çisenti yankısı (${localDbz} dBZ) görülüyor.`;
    } else if (nearbyDbz >= 20) {
      status = 'RADAR_APPROACHING';
      summaryTr = `Konumunuzun tam üzeri kuru (${localDbz} dBZ), ~5–10 km çevrede yağış kütlesi (${nearbyDbz} dBZ) var.`;
    } else {
      status = 'RADAR_DRY';
      summaryTr =
        localDbz > 0
          ? `Canlı radar konumunuzda kuru (yalnızca ${localDbz} dBZ yağışsız bulut yankısı).`
          : 'Canlı radar konumunuzda yağış yankısı tespit etmedi (0 dBZ — Kuru).';
    }

    return {
      status,
      localDbz,
      nearbyDbz,
      nearbyWetCoverage,
      frameTimeUnix: latestFrame.time,
      host,
      frames: pastFrames,
      tileCoords: coords,
      summaryTr,
    };
  } catch {
    return createUnavailableRadar();
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener('abort', onAbort);
  }
}
