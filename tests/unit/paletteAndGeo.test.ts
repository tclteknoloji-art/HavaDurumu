import { describe, expect, it } from 'vitest';
import { decodeUniversalBluePixel, latLonToTilePixel } from '../../src/data/rainviewerPalette';
import { normalizeTurkish, searchLocalTurkishLocations } from '../../src/data/turkeyLocations';

describe('RainViewer Universal Blue Palette & Slippy Tile Math', () => {
  it('treats transparent pixels as 0 dBZ and beige clutter as <15 dBZ', () => {
    expect(decodeUniversalBluePixel(0, 0, 0, 0)).toBe(0);
    expect(decodeUniversalBluePixel(0xda, 0xcc, 0x93, 180)).toBeLessThan(15);
    expect(decodeUniversalBluePixel(0xde, 0xd0, 0x97, 190)).toBeLessThan(15);
  });

  it('decodes Universal Blue rain echoes accurately into dBZ bands', () => {
    expect(decodeUniversalBluePixel(0x88, 0xdd, 0xee, 255)).toBeGreaterThanOrEqual(15);
    expect(decodeUniversalBluePixel(0x00, 0xa3, 0xe0, 255)).toBeGreaterThanOrEqual(20);
    expect(decodeUniversalBluePixel(0xff, 0xee, 0x00, 255)).toBeGreaterThanOrEqual(35);
    expect(decodeUniversalBluePixel(0xc1, 0x00, 0x00, 255)).toBeGreaterThanOrEqual(50);
  });

  it('reproduces Avcılar z=7 tile boundary (tx=74, ty=48, py=0)', () => {
    const res = latLonToTilePixel(40.9792, 28.7214, 7, 256);
    expect(res.tx).toBe(74);
    expect(res.ty).toBe(48);
    expect(res.py).toBe(0);
  });
});

describe('Turkish Diacritic-Tolerant District Catalog', () => {
  it('folds Turkish diacritics properly', () => {
    expect(normalizeTurkish('İstanbul')).toBe('istanbul');
    expect(normalizeTurkish('Avcılar')).toBe('avcilar');
    expect(normalizeTurkish('Şişli')).toBe('sisli');
    expect(normalizeTurkish('Kadıköy')).toBe('kadikoy');
  });

  it('finds Istanbul Avcılar, Kadıköy, Beşiktaş, and Şişli with ASCII queries', () => {
    expect(searchLocalTurkishLocations('avcilar')[0]?.name).toBe('Avcılar');
    expect(searchLocalTurkishLocations('avcilar')[0]?.province).toBe('İstanbul');
    expect(searchLocalTurkishLocations('kadikoy')[0]?.name).toBe('Kadıköy');
    expect(searchLocalTurkishLocations('besiktas')[0]?.name).toBe('Beşiktaş');
    expect(searchLocalTurkishLocations('sisli')[0]?.name).toBe('Şişli');
  });
});
