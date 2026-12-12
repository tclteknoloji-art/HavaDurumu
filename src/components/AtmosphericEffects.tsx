import { useEffect, useRef } from 'react';
import type { AtmosphericTheme, RainVerdictStatus, WeatherIconKind } from '../types/weather';

export type EffectPreviewOverride = 'auto' | 'rain' | 'snow' | 'wind';

interface AtmosphericEffectsProps {
  icon: WeatherIconKind;
  rainStatus: RainVerdictStatus;
  theme: AtmosphericTheme;
  windKmh: number;
  gustKmh: number;
  previewMode?: EffectPreviewOverride;
}

interface RainDrop {
  x: number;
  y: number;
  len: number;
  speed: number;
  alpha: number;
  width: number;
  isDroplet: boolean;
}

interface SnowFlake {
  x: number;
  y: number;
  radius: number;
  speedY: number;
  swayAmp: number;
  swaySpeed: number;
  phase: number;
  alpha: number;
}

interface WindStreak {
  x: number;
  y: number;
  len: number;
  speed: number;
  alpha: number;
  curve: number;
  width: number;
}

interface Star {
  x: number;
  y: number;
  r: number;
  phase: number;
  speed: number;
}

/**
 * Hardware-friendly full-screen atmospheric particle canvas rendered behind
 * frosted glass cards:
 * - Angled rain streaks & water droplets on verified rain/drizzle/thunder
 * - Multi-depth drifting snowflakes on snow
 * - Sweeping translucent air-stream ribbons when wind >= 20 km/h or gusts >= 32 km/h
 * - Subtle starlight on clear night skies
 * Respects prefers-reduced-motion and pauses when backgrounded (zero iPhone battery drain).
 */
export function AtmosphericEffects({
  icon,
  rainStatus,
  theme,
  windKmh,
  gustKmh,
  previewMode = 'auto',
}: AtmosphericEffectsProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const reducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    // Resolve active visual phenomena from real weather or preview override
    const isSnow = previewMode === 'snow' || (previewMode === 'auto' && icon === 'snow');
    const isThunder = previewMode === 'auto' && icon === 'thunder';
    const isHeavyRain =
      previewMode === 'rain' ||
      (previewMode === 'auto' && (icon === 'heavy_rain' || icon === 'thunder'));
    const isRain =
      previewMode === 'rain' ||
      (previewMode === 'auto' &&
        !isSnow &&
        (rainStatus === 'raining' ||
          icon === 'rain' ||
          icon === 'heavy_rain' ||
          icon === 'drizzle' ||
          icon === 'thunder'));
    const isDrizzleOnly = previewMode === 'auto' && icon === 'drizzle' && !isHeavyRain;

    const effectiveWind =
      previewMode === 'wind'
        ? 48
        : previewMode === 'rain'
          ? Math.max(windKmh, 28)
          : previewMode === 'snow'
            ? Math.max(windKmh, 14)
            : windKmh;
    const effectiveGust = previewMode === 'wind' ? 66 : gustKmh;

    const showWind =
      previewMode === 'wind' ||
      effectiveWind >= 20 ||
      effectiveGust >= 32;
    const showStars =
      previewMode === 'auto' && theme === 'night_clear' && !isRain && !isSnow;

    if (!isRain && !isSnow && !showWind && !showStars) {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      return;
    }

    let width = 0;
    let height = 0;
    let dpr = 1;

    const rainDrops: RainDrop[] = [];
    const snowFlakes: SnowFlake[] = [];
    const windStreaks: WindStreak[] = [];
    const stars: Star[] = [];

    const seedParticles = () => {
      rainDrops.length = 0;
      snowFlakes.length = 0;
      windStreaks.length = 0;
      stars.length = 0;

      const areaScale = Math.min(1.5, Math.max(0.75, (width * height) / (390 * 844)));

      if (isRain) {
        const count = Math.round(
          (isHeavyRain ? 115 : isDrizzleOnly ? 52 : 84) * areaScale
        );
        for (let i = 0; i < count; i++) {
          const isDroplet = i % 4 === 0;
          rainDrops.push({
            x: Math.random() * (width + 120) - 60,
            y: Math.random() * height,
            len: isDroplet
              ? 5 + Math.random() * 5
              : (isHeavyRain ? 22 : isDrizzleOnly ? 12 : 17) + Math.random() * 16,
            speed: (isHeavyRain ? 13.5 : isDrizzleOnly ? 7.5 : 10.5) + Math.random() * 6,
            alpha: isDroplet
              ? 0.44 + Math.random() * 0.3
              : (isHeavyRain ? 0.32 : 0.24) + Math.random() * 0.24,
            width: isDroplet ? 2.0 + Math.random() * 1.0 : 1.15 + Math.random() * 0.75,
            isDroplet,
          });
        }
      }

      if (isSnow) {
        const count = Math.round(82 * areaScale);
        for (let i = 0; i < count; i++) {
          const depth = Math.random(); // 0 = far, 1 = near
          snowFlakes.push({
            x: Math.random() * width,
            y: Math.random() * height,
            radius: 1.5 + depth * 3.5,
            speedY: 0.7 + depth * 1.65,
            swayAmp: 0.4 + Math.random() * 1.1,
            swaySpeed: 0.008 + Math.random() * 0.014,
            phase: Math.random() * Math.PI * 2,
            alpha: 0.36 + depth * 0.54,
          });
        }
      }

      if (showWind) {
        const windIntensity = Math.min(1, Math.max(0.3, (effectiveWind - 15) / 40));
        const count = Math.round((previewMode === 'wind' ? 30 : 12 + windIntensity * 16) * areaScale);
        for (let i = 0; i < count; i++) {
          windStreaks.push({
            x: Math.random() * (width + 260) - 260,
            y: Math.random() * height,
            len: 100 + Math.random() * 190,
            speed: (7 + windIntensity * 12) * (0.75 + Math.random() * 0.6),
            alpha: (previewMode === 'wind' ? 0.26 : 0.16) + Math.random() * 0.2,
            curve: (Math.random() - 0.5) * 32,
            width: 1.35 + Math.random() * 1.55,
          });
        }
      }

      if (showStars) {
        const count = Math.round(40 * areaScale);
        for (let i = 0; i < count; i++) {
          stars.push({
            x: Math.random() * width,
            y: Math.random() * height * 0.58,
            r: 0.7 + Math.random() * 1.3,
            phase: Math.random() * Math.PI * 2,
            speed: 0.015 + Math.random() * 0.025,
          });
        }
      }
    };

    const resize = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      seedParticles();
    };

    resize();
    window.addEventListener('resize', resize);

    let rafId = 0;
    let tick = 0;
    let flashAlpha = 0;
    let nextFlashTick = 180 + Math.floor(Math.random() * 240);

    const drawFrame = (animate: boolean) => {
      ctx.clearRect(0, 0, width, height);
      tick++;

      // Subtle lightning glow on thunderstorms
      if (isThunder && animate) {
        if (tick >= nextFlashTick) {
          flashAlpha = 0.22;
          nextFlashTick = tick + 200 + Math.floor(Math.random() * 320);
        }
        if (flashAlpha > 0.005) {
          ctx.fillStyle = `rgba(224, 242, 254, ${flashAlpha})`;
          ctx.fillRect(0, 0, width, height);
          flashAlpha *= 0.86;
        }
      }

      // 1. Starlight on clear night skies
      if (showStars) {
        for (const s of stars) {
          const twinkle = animate ? 0.35 + 0.55 * (0.5 + 0.5 * Math.sin(tick * s.speed + s.phase)) : 0.6;
          ctx.fillStyle = `rgba(241, 245, 249, ${twinkle})`;
          ctx.beginPath();
          ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // 2. Wind ribbons / gust streamlines
      if (showWind) {
        ctx.lineCap = 'round';
        for (const w of windStreaks) {
          const grad = ctx.createLinearGradient(w.x, w.y, w.x + w.len, w.y + w.curve * 0.25);
          grad.addColorStop(0, 'rgba(226, 232, 240, 0)');
          grad.addColorStop(0.45, `rgba(226, 232, 240, ${w.alpha})`);
          grad.addColorStop(0.8, `rgba(186, 230, 253, ${w.alpha * 0.85})`);
          grad.addColorStop(1, 'rgba(226, 232, 240, 0)');

          ctx.strokeStyle = grad;
          ctx.lineWidth = w.width;
          ctx.beginPath();
          ctx.moveTo(w.x, w.y);
          ctx.quadraticCurveTo(
            w.x + w.len * 0.52,
            w.y + w.curve,
            w.x + w.len,
            w.y + w.curve * 0.22
          );
          ctx.stroke();

          if (animate) {
            w.x += w.speed;
            w.y += Math.sin(tick * 0.02 + w.x * 0.005) * 0.35;
            if (w.x - 20 > width) {
              w.x = -w.len - Math.random() * 140;
              w.y = Math.random() * height;
            }
          }
        }
      }

      // 3. Rain streaks & water droplets
      if (isRain) {
        // Wind-coupled slant angle
        const slant = Math.min(0.42, 0.08 + effectiveWind * 0.0075);
        ctx.lineCap = 'round';

        for (const d of rainDrops) {
          const dx = d.len * slant;
          const dy = d.len;

          if (d.isDroplet) {
            // Crisp teardrop/water-droplet glint
            const dropGrad = ctx.createLinearGradient(d.x, d.y, d.x + dx, d.y + dy);
            dropGrad.addColorStop(0, `rgba(186, 230, 253, ${d.alpha * 0.2})`);
            dropGrad.addColorStop(1, `rgba(224, 242, 254, ${d.alpha})`);
            ctx.strokeStyle = dropGrad;
            ctx.lineWidth = d.width;
            ctx.beginPath();
            ctx.moveTo(d.x, d.y);
            ctx.lineTo(d.x + dx, d.y + dy);
            ctx.stroke();

            ctx.fillStyle = `rgba(224, 242, 254, ${d.alpha * 0.95})`;
            ctx.beginPath();
            ctx.arc(d.x + dx, d.y + dy, d.width * 0.72, 0, Math.PI * 2);
            ctx.fill();
          } else {
            const streakGrad = ctx.createLinearGradient(d.x, d.y, d.x + dx, d.y + dy);
            streakGrad.addColorStop(0, 'rgba(186, 230, 253, 0)');
            streakGrad.addColorStop(0.65, `rgba(186, 230, 253, ${d.alpha * 0.7})`);
            streakGrad.addColorStop(1, `rgba(224, 242, 254, ${d.alpha})`);
            ctx.strokeStyle = streakGrad;
            ctx.lineWidth = d.width;
            ctx.beginPath();
            ctx.moveTo(d.x, d.y);
            ctx.lineTo(d.x + dx, d.y + dy);
            ctx.stroke();
          }

          if (animate) {
            d.x += d.speed * slant;
            d.y += d.speed;
            if (d.y > height + 24 || d.x > width + 80) {
              d.y = -20 - Math.random() * 80;
              d.x = Math.random() * (width + 140) - 90;
            }
          }
        }
      }

      // 4. Drifting multi-depth snowflakes
      if (isSnow) {
        const windDrift = Math.min(2.6, effectiveWind * 0.045);
        for (const f of snowFlakes) {
          const grad = ctx.createRadialGradient(f.x, f.y, 0, f.x, f.y, f.radius * 1.45);
          grad.addColorStop(0, `rgba(255, 255, 255, ${f.alpha})`);
          grad.addColorStop(0.55, `rgba(224, 242, 254, ${f.alpha * 0.7})`);
          grad.addColorStop(1, 'rgba(224, 242, 254, 0)');

          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.arc(f.x, f.y, f.radius * 1.45, 0, Math.PI * 2);
          ctx.fill();

          if (animate) {
            f.y += f.speedY;
            f.x += Math.sin(tick * f.swaySpeed + f.phase) * f.swayAmp + windDrift;
            if (f.y > height + 12) {
              f.y = -12;
              f.x = Math.random() * width;
            }
            if (f.x > width + 12) f.x = -12;
            if (f.x < -12) f.x = width + 12;
          }
        }
      }
    };

    if (reducedMotion) {
      drawFrame(false);
      return () => {
        window.removeEventListener('resize', resize);
      };
    }

    const loop = () => {
      if (!document.hidden) {
        drawFrame(true);
      }
      rafId = window.requestAnimationFrame(loop);
    };

    rafId = window.requestAnimationFrame(loop);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    };
  }, [icon, rainStatus, theme, windKmh, gustKmh, previewMode]);

  return <canvas ref={canvasRef} className="atmospheric-canvas" aria-hidden="true" />;
}
