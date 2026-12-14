import { useCallback, useRef, useState } from 'react';
import { reverseGeocodeTurkish } from '../services/geocoding';
import type { SavedLocation } from '../types/weather';

export type GeoStatus = 'idle' | 'locating' | 'granted' | 'denied' | 'error' | 'insecure';

export interface LocateOptions {
  silent?: boolean;
  forceFresh?: boolean;
}

export interface UseGeolocationReturn {
  status: GeoStatus;
  errorMessage: string | null;
  locateUser: (options?: LocateOptions) => Promise<SavedLocation | null>;
  clearError: () => void;
}

function getPositionPromise(options: PositionOptions): Promise<GeolocationPosition> {
  return new Promise((resolve, reject) => {
    navigator.geolocation.getCurrentPosition(resolve, reject, options);
  });
}

/**
 * iOS Safari & Standalone PWA safe geolocation hook.
 * - Checks HTTPS secure context before requesting
 * - Tries precise GPS first (6.5s) and automatically falls back to fast Wi-Fi/cell fix indoors
 * - Supports silent auto-locate on app launch/resume without nagging on permission denial
 */
export function useGeolocation(): UseGeolocationReturn {
  const [status, setStatus] = useState<GeoStatus>('idle');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const inFlightRef = useRef<Promise<SavedLocation | null> | null>(null);

  const clearError = useCallback(() => {
    setErrorMessage(null);
  }, []);

  const locateUser = useCallback(async (options?: LocateOptions): Promise<SavedLocation | null> => {
    const silent = options?.silent ?? false;
    const forceFresh = options?.forceFresh ?? false;

    if (inFlightRef.current) {
      return inFlightRef.current;
    }

    if (typeof window === 'undefined' || !('geolocation' in navigator)) {
      setStatus('error');
      if (!silent) {
        setErrorMessage('Bu tarayıcı konum servisini desteklemiyor.');
      }
      return null;
    }

    if (!window.isSecureContext) {
      setStatus('insecure');
      if (!silent) {
        setErrorMessage(
          'iPhone konum izni için güvenli bağlantı (HTTPS) gerekir. Aşağıdan ilçenizi manuel seçebilirsiniz.'
        );
      }
      return null;
    }

    const run = async (): Promise<SavedLocation | null> => {
      setStatus('locating');
      if (!silent) {
        setErrorMessage(null);
      }

      try {
        let position: GeolocationPosition;
        try {
          // 1. Try high-accuracy GPS fix first (accurate to exact neighborhood/district)
          position = await getPositionPromise({
            enableHighAccuracy: true,
            timeout: 6500,
            maximumAge: forceFresh ? 0 : 60000,
          });
        } catch (firstErr) {
          const code = (firstErr as GeolocationPositionError | undefined)?.code;
          if (code === 1) {
            throw firstErr; // Permission denied — do not retry
          }
          // 2. Indoor / weak-GPS fallback to fast Wi-Fi/cell triangulation
          position = await getPositionPromise({
            enableHighAccuracy: false,
            timeout: 7500,
            maximumAge: forceFresh ? 0 : 120000,
          });
        }

        const { latitude, longitude } = position.coords;
        const resolved = await reverseGeocodeTurkish(latitude, longitude);
        setStatus('granted');
        setErrorMessage(null);
        return resolved;
      } catch (err) {
        const geoErr = err as GeolocationPositionError | undefined;
        if (geoErr?.code === 1) {
          setStatus('denied');
          if (!silent) {
            setErrorMessage(
              'Konum izni kapalı. iPhone’da açmak için: Ayarlar › Gizlilik ve Güvenlik › Konum Servisleri › Safari Web Siteleri.'
            );
          }
        } else if (geoErr?.code === 3) {
          setStatus('error');
          if (!silent) {
            setErrorMessage(
              'Konum zaman aşımına uğradı. Kayıtlı konum gösteriliyor, tekrar deneyebilirsiniz.'
            );
          }
        } else {
          setStatus('error');
          if (!silent) {
            setErrorMessage('Konum şu an alınamadı. İlçenizi listeden seçebilirsiniz.');
          }
        }
        return null;
      } finally {
        inFlightRef.current = null;
      }
    };

    const promise = run();
    inFlightRef.current = promise;
    return promise;
  }, []);

  return { status, errorMessage, locateUser, clearError };
}
