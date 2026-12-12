import { useCallback, useState } from 'react';
import { reverseGeocodeTurkish } from '../services/geocoding';
import type { SavedLocation } from '../types/weather';

export type GeoStatus = 'idle' | 'locating' | 'granted' | 'denied' | 'error' | 'insecure';

export interface UseGeolocationReturn {
  status: GeoStatus;
  errorMessage: string | null;
  locateUser: () => Promise<SavedLocation | null>;
  clearError: () => void;
}

/**
 * iOS Safari & Standalone PWA safe geolocation hook.
 * - Checks HTTPS secure context before requesting
 * - Uses 5-min maximumAge & fast Wi-Fi/cell fix to reduce iOS battery drain and re-prompts
 * - Provides clear Turkish recovery guidance on PERMISSION_DENIED (iOS Settings path)
 */
export function useGeolocation(): UseGeolocationReturn {
  const [status, setStatus] = useState<GeoStatus>('idle');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const clearError = useCallback(() => {
    setErrorMessage(null);
  }, []);

  const locateUser = useCallback(async (): Promise<SavedLocation | null> => {
    if (typeof window === 'undefined' || !('geolocation' in navigator)) {
      setStatus('error');
      setErrorMessage('Bu tarayıcı konum servisini desteklemiyor.');
      return null;
    }

    if (!window.isSecureContext) {
      setStatus('insecure');
      setErrorMessage(
        'iPhone konum izni için güvenli bağlantı (HTTPS) gerekir. Aşağıdan ilçenizi manuel seçebilirsiniz.'
      );
      return null;
    }

    setStatus('locating');
    setErrorMessage(null);

    try {
      const position = await new Promise<GeolocationPosition>((resolve, reject) => {
        navigator.geolocation.getCurrentPosition(resolve, reject, {
          enableHighAccuracy: false,
          timeout: 10000,
          maximumAge: 300000,
        });
      });

      const { latitude, longitude } = position.coords;
      const resolved = await reverseGeocodeTurkish(latitude, longitude);
      setStatus('granted');
      return resolved;
    } catch (err) {
      const geoErr = err as GeolocationPositionError | undefined;
      if (geoErr?.code === 1) {
        setStatus('denied');
        setErrorMessage(
          'Konum izni kapalı. iPhone’da açmak için: Ayarlar › Gizlilik ve Güvenlik › Konum Servisleri › Safari Web Siteleri.'
        );
      } else if (geoErr?.code === 3) {
        setStatus('error');
        setErrorMessage('Konum zaman aşımına uğradı. Kayıtlı konum gösteriliyor, tekrar deneyebilirsiniz.');
      } else {
        setStatus('error');
        setErrorMessage('Konum şu an alınamadı. İlçenizi listeden seçebilirsiniz.');
      }
      return null;
    }
  }, []);

  return { status, errorMessage, locateUser, clearError };
}
