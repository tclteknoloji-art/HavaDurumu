import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Check, Loader2, LocateFixed, MapPin, Search, Star, X } from 'lucide-react';
import { QUICK_PICK_IDS, TURKEY_LOCATIONS, searchLocalTurkishLocations } from '../data/turkeyLocations';
import { searchLocationsHybrid } from '../services/geocoding';
import type { GeoStatus } from '../hooks/useGeolocation';
import type { SavedLocation } from '../types/weather';

interface LocationSheetProps {
  isOpen: boolean;
  onClose: () => void;
  activeLocation: SavedLocation;
  favorites: SavedLocation[];
  onSelectLocation: (loc: SavedLocation) => void;
  onToggleFavorite: (loc: SavedLocation) => void;
  onRequestGps: () => Promise<void>;
  geoStatus: GeoStatus;
  geoError: string | null;
}

export function LocationSheet({
  isOpen,
  onClose,
  activeLocation,
  favorites,
  onSelectLocation,
  onToggleFavorite,
  onRequestGps,
  geoStatus,
  geoError,
}: LocationSheetProps) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<SavedLocation[]>([]);
  const [searching, setSearching] = useState(false);
  const inputRef = useRef<HTMLInputElement | null>(null);

  const quickPicks = useMemo(
    () =>
      QUICK_PICK_IDS.map((id) => TURKEY_LOCATIONS.find((l) => l.id === id)).filter(
        (l): l is SavedLocation => Boolean(l)
      ),
    []
  );

  // Close on Escape
  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  // Instant 0ms local Turkish search + debounced Nominatim remote lookup
  useEffect(() => {
    if (!isOpen) return;
    const trimmed = query.trim();
    if (!trimmed) {
      setResults([]);
      setSearching(false);
      return;
    }

    const instantLocal = searchLocalTurkishLocations(trimmed, 12);
    setResults(instantLocal);

    if (trimmed.length < 3 || instantLocal.length >= 6) {
      setSearching(false);
      return;
    }

    const controller = new AbortController();
    setSearching(true);
    const timer = window.setTimeout(() => {
      void searchLocationsHybrid(trimmed, controller.signal)
        .then((list) => {
          if (!controller.signal.aborted) {
            setResults(list);
            setSearching(false);
          }
        })
        .catch(() => {
          if (!controller.signal.aborted) setSearching(false);
        });
    }, 320);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [query, isOpen]);

  if (!isOpen) return null;

  const isFav = (loc: SavedLocation) => favorites.some((f) => f.id === loc.id);

  const handleChoose = (loc: SavedLocation) => {
    onSelectLocation(loc);
    setQuery('');
    onClose();
  };

  return createPortal(
    <div
      className="sheet-backdrop"
      role="presentation"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className="sheet-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="location-sheet-title"
      >
        <div className="sheet-header">
          <h2 id="location-sheet-title" className="sheet-title">
            Konum Seçin
          </h2>
          <button
            type="button"
            className="icon-btn"
            onClick={onClose}
            aria-label="Konum penceresini kapat"
          >
            <X size={20} aria-hidden="true" />
          </button>
        </div>

        <div className="sheet-body">
          {/* Search Input (strictly >= 16px to prevent iOS Safari zoom) */}
          <div className="search-input-wrap">
            <Search size={18} className="search-icon-left" aria-hidden="true" />
            <input
              ref={inputRef}
              id="location-search-input"
              type="search"
              inputMode="search"
              className="search-input"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="İlçe veya şehir ara (ör. Avcılar, Kadıköy)..."
              aria-label="İlçe veya şehir ara"
              autoComplete="off"
              autoCorrect="off"
              spellCheck={false}
            />
            {query && (
              <button
                type="button"
                className="search-clear-btn"
                onClick={() => {
                  setQuery('');
                  inputRef.current?.focus();
                }}
                aria-label="Aramayı temizle"
              >
                <X size={18} aria-hidden="true" />
              </button>
            )}
          </div>

          {/* GPS Current Location Action */}
          <button
            type="button"
            id="gps-locate-btn"
            className="gps-btn"
            onClick={() => void onRequestGps()}
            disabled={geoStatus === 'locating'}
          >
            {geoStatus === 'locating' ? (
              <Loader2 size={18} className="spin" aria-hidden="true" />
            ) : (
              <LocateFixed size={18} aria-hidden="true" />
            )}
            <span>
              {geoStatus === 'locating'
                ? 'Konumunuz bulunuyor...'
                : 'Mevcut Konumumu Kullan (GPS)'}
            </span>
          </button>

          {geoError && (
            <div className="geo-error-box" role="alert">
              {geoError}
            </div>
          )}

          {/* Search Results */}
          {query.trim().length > 0 ? (
            <div>
              <div className="card-kicker" style={{ marginBottom: 8 }}>
                Arama Sonuçları {searching ? '· Aranıyor...' : `(${results.length})`}
              </div>
              {results.length === 0 && !searching ? (
                <p style={{ margin: '8px 0', fontSize: '0.86rem', color: 'var(--text-muted)' }}>
                  Sonuç bulunamadı — farklı bir ilçe veya il adı deneyin (ör. Avcılar, Beşiktaş,
                  Çankaya).
                </p>
              ) : (
                <div className="loc-list">
                  {results.map((loc) => (
                    <div key={loc.id} className="loc-item-row">
                      <button
                        type="button"
                        className={`loc-select-btn ${loc.id === activeLocation.id ? 'is-active' : ''}`}
                        onClick={() => handleChoose(loc)}
                      >
                        <span>
                          <strong style={{ display: 'block', fontSize: '0.94rem' }}>
                            {loc.name}
                          </strong>
                          <span style={{ fontSize: '0.77rem', color: 'var(--text-muted)' }}>
                            {loc.neighborhood ? `${loc.neighborhood} · ` : ''}
                            {loc.province}
                          </span>
                        </span>
                        {loc.id === activeLocation.id && <Check size={17} color="#86EFAC" />}
                      </button>
                      <button
                        type="button"
                        className="loc-fav-btn"
                        onClick={() => onToggleFavorite(loc)}
                        aria-label={isFav(loc) ? 'Favorilerden çıkar' : 'Favorilere ekle'}
                      >
                        <Star
                          size={18}
                          color={isFav(loc) ? '#FDE047' : '#CBD5E1'}
                          fill={isFav(loc) ? '#FDE047' : 'none'}
                        />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ) : (
            <>
              {/* Saved Favorites */}
              <div>
                <div className="card-kicker" style={{ marginBottom: 8 }}>
                  <Star size={13} aria-hidden="true" /> Kayıtlı Konumlar
                </div>
                <div className="loc-list">
                  {favorites.map((loc) => (
                    <div key={loc.id} className="loc-item-row">
                      <button
                        type="button"
                        className={`loc-select-btn ${loc.id === activeLocation.id ? 'is-active' : ''}`}
                        onClick={() => handleChoose(loc)}
                      >
                        <span style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
                          <MapPin size={16} color="#7DD3FC" aria-hidden="true" />
                          <span>
                            <strong style={{ display: 'block', fontSize: '0.94rem' }}>
                              {loc.name}
                            </strong>
                            <span style={{ fontSize: '0.77rem', color: 'var(--text-muted)' }}>
                              {loc.province}
                            </span>
                          </span>
                        </span>
                        {loc.id === activeLocation.id && <Check size={17} color="#86EFAC" />}
                      </button>
                      {favorites.length > 1 && (
                        <button
                          type="button"
                          className="loc-fav-btn"
                          onClick={() => onToggleFavorite(loc)}
                          aria-label={`${loc.name} konumunu favorilerden çıkar`}
                        >
                          <Star size={18} color="#FDE047" fill="#FDE047" />
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              {/* Popular Turkish Quick Picks */}
              <div>
                <div className="card-kicker" style={{ marginBottom: 8 }}>
                  Hızlı Seçim (İstanbul & Türkiye)
                </div>
                <div className="loc-list">
                  {quickPicks
                    .filter((q) => !favorites.some((f) => f.id === q.id))
                    .map((loc) => (
                      <div key={loc.id} className="loc-item-row">
                        <button
                          type="button"
                          className={`loc-select-btn ${loc.id === activeLocation.id ? 'is-active' : ''}`}
                          onClick={() => handleChoose(loc)}
                        >
                          <span>
                            <strong style={{ display: 'block', fontSize: '0.93rem' }}>
                              {loc.name}
                            </strong>
                            <span style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>
                              {loc.province}
                            </span>
                          </span>
                        </button>
                        <button
                          type="button"
                          className="loc-fav-btn"
                          onClick={() => onToggleFavorite(loc)}
                          aria-label={`${loc.name} konumunu favorilere ekle`}
                        >
                          <Star size={18} color="#CBD5E1" />
                        </button>
                      </div>
                    ))}
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </div>,
    document.body
  );
}
