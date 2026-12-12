import { useCallback, useEffect, useRef, useState } from 'react';
import { fetchCompleteWeather } from '../engine/aggregate';
import { THEME_TOP_COLORS } from '../engine/wmoCodes';
import { loadCachedWeather, saveCachedWeather } from '../services/storage';
import type { SavedLocation, WeatherViewModel } from '../types/weather';

export interface UseWeatherReturn {
  weather: WeatherViewModel | null;
  isLoading: boolean;
  isRefreshing: boolean;
  isOffline: boolean;
  error: string | null;
  refresh: (force?: boolean) => Promise<void>;
}

export function useWeather(location: SavedLocation): UseWeatherReturn {
  const [weather, setWeather] = useState<WeatherViewModel | null>(() => {
    const cached = loadCachedWeather(location.lat, location.lon);
    return cached ? { ...cached.data, location, isFromCache: true } : null;
  });
  const [isLoading, setIsLoading] = useState<boolean>(() => !loadCachedWeather(location.lat, location.lon));
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isOffline, setIsOffline] = useState<boolean>(
    typeof navigator !== 'undefined' ? !navigator.onLine : false
  );
  const [error, setError] = useState<string | null>(null);

  const abortRef = useRef<AbortController | null>(null);

  // Request persistent storage silently on launch (mitigates WebKit 7-day ITP eviction)
  useEffect(() => {
    if (typeof navigator !== 'undefined' && navigator.storage?.persist) {
      navigator.storage.persist().catch(() => {
        // silently ignore
      });
    }
  }, []);

  // Track online/offline transitions
  useEffect(() => {
    const handleOnline = () => setIsOffline(false);
    const handleOffline = () => setIsOffline(true);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  // Sync dynamic iOS Safari theme-color & document background to active atmospheric theme
  useEffect(() => {
    if (!weather) return;
    const topColor = THEME_TOP_COLORS[weather.theme];
    document.documentElement.style.backgroundColor = topColor;
    const meta = document.getElementById('meta-theme-color');
    if (meta) {
      meta.setAttribute('content', topColor);
    }
  }, [weather?.theme]);

  const loadForLocation = useCallback(
    async (target: SavedLocation, force = false) => {
      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;

      const cached = loadCachedWeather(target.lat, target.lon);
      if (cached) {
        setWeather({ ...cached.data, location: target, isFromCache: true });
        setIsLoading(false);
        if (cached.isFresh && !force) {
          setError(null);
          return;
        }
        setIsRefreshing(true);
      } else {
        setIsLoading(true);
      }

      if (typeof navigator !== 'undefined' && !navigator.onLine) {
        setIsOffline(true);
        setIsLoading(false);
        setIsRefreshing(false);
        if (!cached) {
          setError('İnternet bağlantısı yok ve bu konum için kayıtlı önbellek bulunamadı.');
        }
        return;
      }

      setError(null);
      try {
        const fresh = await fetchCompleteWeather(target, controller.signal);
        if (controller.signal.aborted) return;
        setWeather({ ...fresh, isFromCache: false });
        saveCachedWeather(fresh);
        setIsOffline(false);
      } catch (err) {
        if (controller.signal.aborted) return;
        const message =
          err instanceof Error ? err.message : 'Hava durumu verileri alınırken bir hata oluştu.';
        if (cached) {
          setError(`Güncel veri alınamadı (${message}); önbellek gösteriliyor.`);
        } else {
          setError(`Hava durumu yüklenemedi: ${message}`);
        }
      } finally {
        if (!controller.signal.aborted) {
          setIsLoading(false);
          setIsRefreshing(false);
        }
      }
    },
    []
  );

  useEffect(() => {
    void loadForLocation(location, false);
    return () => {
      abortRef.current?.abort();
    };
  }, [location.lat, location.lon, location.id, loadForLocation]);

  const refresh = useCallback(
    async (force = true) => {
      await loadForLocation(location, force);
    },
    [location, loadForLocation]
  );

  return { weather, isLoading, isRefreshing, isOffline, error, refresh };
}
