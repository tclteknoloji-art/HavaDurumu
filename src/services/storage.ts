import { DEFAULT_LOCATION } from '../data/turkeyLocations';
import type { RealityCheckRecord, SavedLocation, WeatherViewModel } from '../types/weather';

const KEYS = {
  ACTIVE_LOCATION: 'hd_active_location_v1',
  FAVORITES: 'hd_favorites_v1',
  WEATHER_CACHE_PREFIX: 'hd_weather_cache_v1_',
  REVERSE_GEO_PREFIX: 'hd_revgeo_v1_',
  A2HS_DISMISSED_AT: 'hd_a2hs_dismissed_v1',
  REALITY_CHECKS: 'hd_reality_checks_v1',
} as const;

export const WEATHER_CACHE_TTL_MS = 15 * 60 * 1000; // 15 minutes

function hasStorage(): boolean {
  try {
    return typeof window !== 'undefined' && typeof window.localStorage !== 'undefined';
  } catch {
    return false;
  }
}

export function loadActiveLocation(): SavedLocation {
  if (!hasStorage()) return DEFAULT_LOCATION;
  try {
    const raw = window.localStorage.getItem(KEYS.ACTIVE_LOCATION);
    if (!raw) return DEFAULT_LOCATION;
    const parsed = JSON.parse(raw) as SavedLocation;
    if (typeof parsed?.lat === 'number' && typeof parsed?.lon === 'number' && parsed?.name) {
      return parsed;
    }
  } catch {
    // ignore corrupt storage
  }
  return DEFAULT_LOCATION;
}

export function saveActiveLocation(location: SavedLocation): void {
  if (!hasStorage()) return;
  try {
    window.localStorage.setItem(KEYS.ACTIVE_LOCATION, JSON.stringify(location));
  } catch {
    // quota exceeded
  }
}

export function loadFavoriteLocations(): SavedLocation[] {
  if (!hasStorage()) return [DEFAULT_LOCATION];
  try {
    const raw = window.localStorage.getItem(KEYS.FAVORITES);
    if (!raw) return [DEFAULT_LOCATION];
    const parsed = JSON.parse(raw) as SavedLocation[];
    if (Array.isArray(parsed) && parsed.length > 0) return parsed;
  } catch {
    // ignore
  }
  return [DEFAULT_LOCATION];
}

export function saveFavoriteLocations(locations: SavedLocation[]): void {
  if (!hasStorage()) return;
  try {
    window.localStorage.setItem(KEYS.FAVORITES, JSON.stringify(locations.slice(0, 12)));
  } catch {
    // ignore
  }
}

function weatherCacheKey(lat: number, lon: number): string {
  return `${KEYS.WEATHER_CACHE_PREFIX}${lat.toFixed(2)}_${lon.toFixed(2)}`;
}

export function loadCachedWeather(
  lat: number,
  lon: number
): { data: WeatherViewModel; isFresh: boolean; ageMs: number } | null {
  if (!hasStorage()) return null;
  try {
    const raw = window.localStorage.getItem(weatherCacheKey(lat, lon));
    if (!raw) return null;
    const parsed = JSON.parse(raw) as WeatherViewModel;
    if (!parsed?.fetchedAtIso) return null;
    const ageMs = Date.now() - Date.parse(parsed.fetchedAtIso);
    return {
      data: parsed,
      isFresh: ageMs >= 0 && ageMs < WEATHER_CACHE_TTL_MS,
      ageMs: Math.max(0, ageMs),
    };
  } catch {
    return null;
  }
}

export function saveCachedWeather(viewModel: WeatherViewModel): void {
  if (!hasStorage()) return;
  try {
    window.localStorage.setItem(
      weatherCacheKey(viewModel.location.lat, viewModel.location.lon),
      JSON.stringify(viewModel)
    );
  } catch {
    // ignore
  }
}

function revGeoKey(lat: number, lon: number): string {
  // ~0.005 degree grid (~500m)
  const rLat = Math.round(lat * 200) / 200;
  const rLon = Math.round(lon * 200) / 200;
  return `${KEYS.REVERSE_GEO_PREFIX}${rLat.toFixed(3)}_${rLon.toFixed(3)}`;
}

export function getCachedReverseGeo(lat: number, lon: number): SavedLocation | null {
  if (!hasStorage()) return null;
  try {
    const raw = window.localStorage.getItem(revGeoKey(lat, lon));
    if (!raw) return null;
    return JSON.parse(raw) as SavedLocation;
  } catch {
    return null;
  }
}

export function setCachedReverseGeo(lat: number, lon: number, loc: SavedLocation): void {
  if (!hasStorage()) return;
  try {
    window.localStorage.setItem(revGeoKey(lat, lon), JSON.stringify(loc));
  } catch {
    // ignore
  }
}

export function isA2hsDismissedRecently(): boolean {
  if (!hasStorage()) return false;
  try {
    const raw = window.localStorage.getItem(KEYS.A2HS_DISMISSED_AT);
    if (!raw) return false;
    const ts = Number(raw);
    return Date.now() - ts < 7 * 24 * 60 * 60 * 1000;
  } catch {
    return false;
  }
}

export function markA2hsDismissed(): void {
  if (!hasStorage()) return;
  try {
    window.localStorage.setItem(KEYS.A2HS_DISMISSED_AT, String(Date.now()));
  } catch {
    // ignore
  }
}

export function loadRealityChecks(): RealityCheckRecord[] {
  if (!hasStorage()) return [];
  try {
    const raw = window.localStorage.getItem(KEYS.REALITY_CHECKS);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as RealityCheckRecord[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function appendRealityCheck(record: RealityCheckRecord): RealityCheckRecord[] {
  const existing = loadRealityChecks();
  const next = [record, ...existing].slice(0, 50);
  if (hasStorage()) {
    try {
      window.localStorage.setItem(KEYS.REALITY_CHECKS, JSON.stringify(next));
    } catch {
      // ignore
    }
  }
  return next;
}
