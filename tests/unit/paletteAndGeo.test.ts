import { describe, expect, it } from 'vitest';
import { decodeUniversalBluePixel, latLonToTilePixel } from '../../src/data/rainviewerPalette';
import { normalizeTurkish, searchLocalTurkishLocations } from '../../src/data/turkeyLocations';
import { formatLocationProvince } from '../../src/services/geocoding';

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

  it('finds İstanbul Gaziosmanpaşa across all natural user query variations', () => {
    expect(searchLocalTurkishLocations('Gaziosmanpaşa')[0]?.name).toBe('Gaziosmanpaşa');
    expect(searchLocalTurkishLocations('İstanbul Gaziosmanpaşa')[0]?.name).toBe('Gaziosmanpaşa');
    expect(searchLocalTurkishLocations('İstanbul, Gaziosmanpaşa')[0]?.name).toBe('Gaziosmanpaşa');
    expect(searchLocalTurkishLocations('Gazi Osman Paşa')[0]?.name).toBe('Gaziosmanpaşa');
    expect(searchLocalTurkishLocations('GOP')[0]?.name).toBe('Gaziosmanpaşa');
    // iOS NFD decomposed Turkish characters (I + combining dot, s + cedilla)
    expect(searchLocalTurkishLocations('I\u0307stanbul Gaziosmanpas\u0327a')[0]?.name).toBe(
      'Gaziosmanpaşa'
    );
    // Searching "İstanbul" includes Gaziosmanpaşa among all 39 Istanbul districts
    const istanbulList = searchLocalTurkishLocations('İstanbul');
    expect(istanbulList.some((l) => l.name === 'Gaziosmanpaşa')).toBe(true);
    expect(istanbulList.length).toBeGreaterThanOrEqual(39);
  });

  it('supports spaced compound districts and popular semt aliases', () => {
    expect(searchLocalTurkishLocations('kucuk cekmece')[0]?.name).toBe('Küçükçekmece');
    expect(searchLocalTurkishLocations('buyuk cekmece')[0]?.name).toBe('Büyükçekmece');
    expect(searchLocalTurkishLocations('eyup')[0]?.name).toBe('Eyüpsultan');
    expect(searchLocalTurkishLocations('bahcesehir')[0]?.name).toBe('Başakşehir');
    expect(searchLocalTurkishLocations('taksim')[0]?.name).toBe('Beyoğlu');
  });

  it('formats international locations (e.g. Amsterdam, Hollanda) cleanly vs Turkish provinces', () => {
    expect(
      formatLocationProvince({
        city: 'Amsterdam',
        state: 'Noord-Holland',
        country: 'Hollanda',
        country_code: 'nl',
      })
    ).toBe('Hollanda');

    expect(
      formatLocationProvince({
        town: 'Gaziosmanpaşa',
        province: 'İstanbul',
        country: 'Türkiye',
        country_code: 'tr',
      })
    ).toBe('İstanbul');
  });
});
