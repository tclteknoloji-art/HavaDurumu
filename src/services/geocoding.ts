import {
  DEFAULT_LOCATION,
  TURKEY_LOCATIONS,
  searchLocalTurkishLocations,
} from '../data/turkeyLocations';
import type { SavedLocation } from '../types/weather';
import { getCachedReverseGeo, setCachedReverseGeo } from './storage';

interface NominatimItem {
  place_id: number;
  lat: string;
  lon: string;
  name?: string;
  display_name?: string;
  addresstype?: string;
  address?: {
    suburb?: string;
    neighbourhood?: string;
    quarter?: string;
    town?: string;
    city_district?: string;
    district?: string;
    municipality?: string;
    city?: string;
    province?: string;
    state?: string;
    country?: string;
  };
}

const VALID_SETTLEMENT_TYPES = new Set([
  'city',
  'town',
  'municipality',
  'district',
  'suburb',
  'village',
  'neighbourhood',
  'quarter',
  'province',
  'state',
  'administrative',
]);

function haversineKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return 6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export function findNearestEmbeddedTurkishLocation(lat: number, lon: number): SavedLocation {
  let best = DEFAULT_LOCATION;
  let bestDist = Number.POSITIVE_INFINITY;
  for (const loc of TURKEY_LOCATIONS) {
    const d = haversineKm(lat, lon, loc.lat, loc.lon);
    if (d < bestDist) {
      bestDist = d;
      best = loc;
    }
  }
  return best;
}

interface OpenMeteoGeoResult {
  id: number;
  name: string;
  latitude: number;
  longitude: number;
  admin1?: string;
  admin2?: string;
  country?: string;
  country_code?: string;
}

/**
 * Hybrid Turkish + International search:
 * 1. Instant 0ms local search across 39 Istanbul districts + 81 provinces + major TR districts & aliases
 * 2. Remote Nominatim search for neighborhoods / smaller Turkish districts
 * 3. Open-Meteo Geocoding fallback if Nominatim fails/throttles or for international cities
 */
export async function searchLocationsHybrid(
  query: string,
  signal?: AbortSignal
): Promise<SavedLocation[]> {
  const trimmed = query.trim();
  if (!trimmed) return [];

  const localMatches = searchLocalTurkishLocations(trimmed, 12);
  if (trimmed.length < 3 || localMatches.length >= 6) {
    return localMatches;
  }

  const remote: SavedLocation[] = [];

  try {
    const url = new URL('https://nominatim.openstreetmap.org/search');
    url.searchParams.set('q', trimmed);
    url.searchParams.set('format', 'jsonv2');
    url.searchParams.set('addressdetails', '1');
    url.searchParams.set('accept-language', 'tr');
    url.searchParams.set('countrycodes', 'tr');
    url.searchParams.set('limit', '6');

    const res = await fetch(url.toString(), { signal });
    if (res.ok) {
      const items = (await res.json()) as NominatimItem[];
      for (const item of items) {
        if (item.addresstype && !VALID_SETTLEMENT_TYPES.has(item.addresstype)) {
          continue;
        }
        const lat = Number(item.lat);
        const lon = Number(item.lon);
        if (Number.isNaN(lat) || Number.isNaN(lon)) continue;

        const addr = item.address ?? {};
        const name =
          addr.town ??
          addr.city_district ??
          addr.district ??
          addr.municipality ??
          addr.suburb ??
          addr.city ??
          item.name ??
          trimmed;
        const province = addr.province ?? addr.city ?? addr.state ?? 'Türkiye';

        const duplicate = [...localMatches, ...remote].some(
          (existing) => haversineKm(existing.lat, existing.lon, lat, lon) < 3.5
        );
        if (duplicate) continue;

        remote.push({
          id: `nom-${item.place_id}`,
          name,
          province,
          neighborhood: addr.suburb && addr.suburb !== name ? addr.suburb : undefined,
          country: addr.country ?? 'Türkiye',
          lat,
          lon,
        });
      }
    }
  } catch {
    // Fall through to Open-Meteo fallback
  }

  // Fallback to Open-Meteo Geocoding if Nominatim returned nothing (throttled/offline/international)
  if (localMatches.length === 0 && remote.length === 0) {
    try {
      const omUrl = new URL('https://geocoding-api.open-meteo.com/v1/search');
      omUrl.searchParams.set('name', trimmed);
      omUrl.searchParams.set('count', '6');
      omUrl.searchParams.set('language', 'tr');
      omUrl.searchParams.set('format', 'json');

      const omRes = await fetch(omUrl.toString(), { signal });
      if (omRes.ok) {
        const json = (await omRes.json()) as { results?: OpenMeteoGeoResult[] };
        for (const r of json.results ?? []) {
          remote.push({
            id: `om-${r.id}`,
            name: r.name,
            province: r.admin1 ?? r.country ?? '',
            country: r.country ?? '',
            lat: r.latitude,
            lon: r.longitude,
          });
        }
      }
    } catch {
      // offline
    }
  }

  return [...localMatches, ...remote].slice(0, 15);
}

/**
 * Reverse geocodes GPS coordinates to Turkish district + province (e.g., Avcılar, İstanbul)
 * with localStorage grid caching (~0.005° ≈ 500m) and instant offline fallback.
 */
export async function reverseGeocodeTurkish(
  lat: number,
  lon: number,
  signal?: AbortSignal
): Promise<SavedLocation> {
  const cached = getCachedReverseGeo(lat, lon);
  if (cached) {
    return { ...cached, lat, lon, isCurrentGps: true };
  }

  try {
    const url = new URL('https://nominatim.openstreetmap.org/reverse');
    url.searchParams.set('lat', lat.toFixed(5));
    url.searchParams.set('lon', lon.toFixed(5));
    url.searchParams.set('format', 'jsonv2');
    url.searchParams.set('addressdetails', '1');
    url.searchParams.set('accept-language', 'tr');

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5000);
    const onAbort = () => controller.abort();
    signal?.addEventListener('abort', onAbort, { once: true });

    try {
      const res = await fetch(url.toString(), { signal: controller.signal });
      if (res.ok) {
        const data = (await res.json()) as NominatimItem;
        const addr = data.address ?? {};
        const district =
          addr.town ??
          addr.city_district ??
          addr.district ??
          addr.municipality ??
          addr.city ??
          addr.province;
        const province = addr.province ?? addr.state ?? addr.city ?? 'Türkiye';
        const neighborhood = addr.suburb ?? addr.neighbourhood ?? addr.quarter;

        if (district) {
          const resolved: SavedLocation = {
            id: `gps-${lat.toFixed(3)}-${lon.toFixed(3)}`,
            name: district,
            province,
            neighborhood: neighborhood && neighborhood !== district ? neighborhood : undefined,
            country: addr.country ?? 'Türkiye',
            lat,
            lon,
            isCurrentGps: true,
          };
          setCachedReverseGeo(lat, lon, resolved);
          return resolved;
        }
      }
    } finally {
      clearTimeout(timer);
      signal?.removeEventListener('abort', onAbort);
    }
  } catch {
    // Fall back to nearest embedded Turkish district/city
  }

  const nearest = findNearestEmbeddedTurkishLocation(lat, lon);
  const distKm = haversineKm(lat, lon, nearest.lat, nearest.lon);
  if (distKm <= 35) {
    return {
      ...nearest,
      lat,
      lon,
      isCurrentGps: true,
    };
  }

  return {
    id: `gps-${lat.toFixed(3)}-${lon.toFixed(3)}`,
    name: 'Mevcut Konum',
    province: `${lat.toFixed(2)}°K, ${lon.toFixed(2)}°D`,
    lat,
    lon,
    isCurrentGps: true,
  };
}
