import { useEffect, useRef, useState } from 'react';

interface UseTouchGesturesOptions {
  enabled: boolean;
  canSwipeCities: boolean;
  onPullRefresh: () => void;
  onSwipeNextCity: () => void;
  onSwipePrevCity: () => void;
}

export interface UseTouchGesturesReturn {
  pullDistance: number;
  isPullReady: boolean;
}

const PULL_TRIGGER_PX = 58;
const PULL_MAX_PX = 76;
const SWIPE_TRIGGER_PX = 68;

function isInsideInteractiveScrollZone(target: EventTarget | null): boolean {
  if (!(target instanceof Element)) return false;
  return Boolean(
    target.closest(
      '.hourly-strip, .model-table-wrap, .radar-panel, .sheet-dialog, input, textarea, select'
    )
  );
}

/**
 * Provides iOS Standalone PWA Pull-to-Refresh (when scrolled to top)
 * and smooth horizontal swipe switching between saved favorite districts.
 */
export function useTouchGestures({
  enabled,
  canSwipeCities,
  onPullRefresh,
  onSwipeNextCity,
  onSwipePrevCity,
}: UseTouchGesturesOptions): UseTouchGesturesReturn {
  const [pullDistance, setPullDistance] = useState(0);
  const startRef = useRef<{
    x: number;
    y: number;
    atTop: boolean;
    blocked: boolean;
    mode: 'none' | 'pull' | 'swipe';
  } | null>(null);
  const pullRef = useRef(0);

  const callbacksRef = useRef({ onPullRefresh, onSwipeNextCity, onSwipePrevCity });
  callbacksRef.current = { onPullRefresh, onSwipeNextCity, onSwipePrevCity };

  useEffect(() => {
    if (!enabled || typeof window === 'undefined') return;

    const onTouchStart = (e: TouchEvent) => {
      if (e.touches.length !== 1) {
        startRef.current = null;
        return;
      }
      const blocked = isInsideInteractiveScrollZone(e.target);
      const t = e.touches[0];
      startRef.current = {
        x: t.clientX,
        y: t.clientY,
        atTop: window.scrollY <= 2,
        blocked,
        mode: 'none',
      };
      pullRef.current = 0;
    };

    const onTouchMove = (e: TouchEvent) => {
      const s = startRef.current;
      if (!s || s.blocked || e.touches.length !== 1) return;
      const t = e.touches[0];
      const dx = t.clientX - s.x;
      const dy = t.clientY - s.y;

      if (s.mode === 'none') {
        if (s.atTop && dy > 10 && dy > Math.abs(dx) * 1.4) {
          s.mode = 'pull';
        } else if (canSwipeCities && Math.abs(dx) > 14 && Math.abs(dx) > Math.abs(dy) * 1.6) {
          s.mode = 'swipe';
        }
      }

      if (s.mode === 'pull') {
        if (dy <= 0) {
          pullRef.current = 0;
          setPullDistance(0);
          return;
        }
        // Damped elastic pull distance
        const damped = Math.min(PULL_MAX_PX, Math.round(dy * 0.45));
        pullRef.current = damped;
        setPullDistance(damped);
      }
    };

    const onTouchEnd = (e: TouchEvent) => {
      const s = startRef.current;
      startRef.current = null;
      if (!s || s.blocked) {
        pullRef.current = 0;
        setPullDistance(0);
        return;
      }

      if (s.mode === 'pull') {
        const pulled = pullRef.current;
        pullRef.current = 0;
        setPullDistance(0);
        if (pulled >= PULL_TRIGGER_PX) {
          callbacksRef.current.onPullRefresh();
        }
        return;
      }

      if (s.mode === 'swipe' && canSwipeCities && e.changedTouches.length > 0) {
        const t = e.changedTouches[0];
        const dx = t.clientX - s.x;
        const dy = t.clientY - s.y;
        if (Math.abs(dx) >= SWIPE_TRIGGER_PX && Math.abs(dx) > Math.abs(dy) * 1.5) {
          if (dx < 0) {
            callbacksRef.current.onSwipeNextCity();
          } else {
            callbacksRef.current.onSwipePrevCity();
          }
        }
      }
    };

    window.addEventListener('touchstart', onTouchStart, { passive: true });
    window.addEventListener('touchmove', onTouchMove, { passive: true });
    window.addEventListener('touchend', onTouchEnd, { passive: true });
    window.addEventListener('touchcancel', onTouchEnd, { passive: true });

    return () => {
      window.removeEventListener('touchstart', onTouchStart);
      window.removeEventListener('touchmove', onTouchMove);
      window.removeEventListener('touchend', onTouchEnd);
      window.removeEventListener('touchcancel', onTouchEnd);
    };
  }, [enabled, canSwipeCities]);

  return {
    pullDistance,
    isPullReady: pullDistance >= PULL_TRIGGER_PX,
  };
}
