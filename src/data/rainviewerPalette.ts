/**
 * Verified RainViewer Universal Blue (scheme 2 / colorSchemeValue 3) palette.
 * Source: https://www.rainviewer.com/api/color-schemes.html
 *
 * Semi-transparent beige pixels (5-14 dBZ) represent sub-drizzle cloud clutter
 * or virga and are intentionally below the 15 dBZ precipitation threshold.
 */
export interface DbzPaletteEntry {
  dbz: number;
  r: number;
  g: number;
  b: number;
}

export const UNIVERSAL_BLUE_PALETTE: readonly DbzPaletteEntry[] = [
  { dbz: 5, r: 0x92, g: 0x88, b: 0x71 },
  { dbz: 10, r: 0xb6, g: 0xaa, b: 0x82 },
  { dbz: 13, r: 0xda, g: 0xcc, b: 0x93 },
  { dbz: 14, r: 0xde, g: 0xd0, b: 0x97 },
  { dbz: 17, r: 0x88, g: 0xdd, b: 0xee }, // 15-19 dBZ: trace / light drizzle
  { dbz: 22, r: 0x00, g: 0xa3, b: 0xe0 }, // 20-24 dBZ: light rain
  { dbz: 27, r: 0x00, g: 0x77, b: 0xaa }, // 25-29 dBZ: light-moderate rain
  { dbz: 32, r: 0x00, g: 0x55, b: 0x88 }, // 30-34 dBZ: moderate rain
  { dbz: 37, r: 0xff, g: 0xee, b: 0x00 }, // 35-39 dBZ: moderate-heavy rain
  { dbz: 42, r: 0xff, g: 0xaa, b: 0x00 }, // 40-44 dBZ: heavy rain
  { dbz: 47, r: 0xff, g: 0x44, b: 0x00 }, // 45-49 dBZ: intense downpour
  { dbz: 52, r: 0xc1, g: 0x00, b: 0x00 }, // >=50 dBZ: torrential / hail
] as const;

/**
 * Decodes an RGBA pixel from a RainViewer Universal Blue (scheme 2) tile into dBZ.
 * Transparent or very faint pixels (alpha < 100) return 0 dBZ (dry sky).
 */
export function decodeUniversalBluePixel(r: number, g: number, b: number, a: number): number {
  if (a < 100) {
    return 0;
  }

  let bestDbz = 0;
  let bestDistSq = Number.POSITIVE_INFINITY;

  for (const entry of UNIVERSAL_BLUE_PALETTE) {
    const dr = r - entry.r;
    const dg = g - entry.g;
    const db = b - entry.b;
    const distSq = dr * dr + dg * dg + db * db;
    if (distSq < bestDistSq) {
      bestDistSq = distSq;
      bestDbz = entry.dbz;
    }
  }

  // Guard against unrelated watermark / grey artifacts far from the palette
  if (bestDistSq > 14000) {
    return 0;
  }

  return bestDbz;
}

/**
 * Converts geographic coordinates to Slippy Map tile & pixel indices at zoom z (default 7).
 */
export function latLonToTilePixel(
  lat: number,
  lon: number,
  z = 7,
  tileSize = 256
): { z: number; tx: number; ty: number; px: number; py: number } {
  const clampedLat = Math.max(-85.0511, Math.min(85.0511, lat));
  const latRad = (clampedLat * Math.PI) / 180;
  const n = 1 << z;
  const xFloat = ((lon + 180) / 360) * n;
  const yFloat = ((1 - Math.asinh(Math.tan(latRad)) / Math.PI) / 2) * n;

  const tx = Math.floor(xFloat);
  const ty = Math.floor(yFloat);
  const px = Math.min(tileSize - 1, Math.max(0, Math.floor((xFloat - tx) * tileSize)));
  const py = Math.min(tileSize - 1, Math.max(0, Math.floor((yFloat - ty) * tileSize)));

  return { z, tx, ty, px, py };
}
