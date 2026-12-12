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

interface BreezeRibbon {
  x: number;
  y: number;
  length: number;
  amplitude: number;
  wavelength: number;
  speed: number;
  phase: number;
  age: number;
  life: number;
  maxAlpha: number;
  width: number;
  hasCurl: boolean;
  curlDir: 1 | -1;
}

interface AirMote {
  x: number;
  y: number;
  rx: number;
  ry: number;
  speedX: number;
  swayAmp: number;
  swaySpeed: number;
  phase: number;
  angle: number;
  spin: number;
  alpha: number;
}

interface Star {
  x: number;
  y: number;
  r: number;
  phase: number;
  speed: number;
}

/**
 * Subtle, physically grounded atmospheric canvas behind frosted glass cards:
 * - Rain: gentle wind-angled water droplets & streaks (only on verified rain)
 * - Snow: soft multi-depth drifting snowflakes
 * - Wind/Breeze: organic undulating breeze currents with smooth fade-in/out lifecycle
 *   and delicate drifting air motes (only when sustained wind is genuinely breezy)
 * - Clear night: subtle twinkling starlight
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

    // Street-level wind feels noticeably calmer than 10m anemometer readings:
    // only activate ambient breeze visuals when sustained wind is genuinely breezy.
    const effectiveWind =
      previewMode === 'wind'
        ? 30
        : previewMode === 'rain'
          ? Math.min(Math.max(windKmh, 14), 32)
          : previewMode === 'snow'
            ? Math.min(Math.max(windKmh, 10), 22)
            : windKmh;

    const showWind =
      previewMode === 'wind' ||
      (previewMode === 'auto' && (windKmh >= 28 || (windKmh >= 22 && gustKmh >= 42)));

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
    const breezeRibbons: BreezeRibbon[] = [];
    const airMotes: AirMote[] = [];
    const stars: Star[] = [];

    // 0..1 gentle scale based on realistic street-level breeze intensity
    const breezeStrength =
      previewMode === 'wind'
        ? 0.55
        : Math.min(1, Math.max(0.2, (effectiveWind - 20) / 38));

    const spawnRibbon = (randomStartAge: boolean): BreezeRibbon => {
      const life = 220 + Math.floor(Math.random() * 190); // ~3.5–6.8 sec smooth breath
      return {
        x: randomStartAge ? Math.random() * width : -140 + Math.random() * (width * 0.55),
        y: height * (0.1 + Math.random() * 0.78),
        length: 115 + Math.random() * 125,
        amplitude: 8 + Math.random() * 11,
        wavelength: 0.022 + Math.random() * 0.012,
        speed: (1.15 + breezeStrength * 1.9) * (0.78 + Math.random() * 0.45),
        phase: Math.random() * Math.PI * 2,
        age: randomStartAge ? Math.floor(Math.random() * life) : 0,
        life,
        maxAlpha: (previewMode === 'wind' ? 0.16 : 0.1 + breezeStrength * 0.08) + Math.random() * 0.07,
        width: 1.4 + Math.random() * 1.1,
        hasCurl: Math.random() < 0.55,
        curlDir: Math.random() < 0.5 ? -1 : 1,
      };
    };

    const seedParticles = () => {
      rainDrops.length = 0;
      snowFlakes.length = 0;
      breezeRibbons.length = 0;
      airMotes.length = 0;
      stars.length = 0;

      const areaScale = Math.min(1.5, Math.max(0.75, (width * height) / (390 * 844)));

      if (isRain) {
        const count = Math.round(
          (isHeavyRain ? 105 : isDrizzleOnly ? 48 : 78) * areaScale
        );
        for (let i = 0; i < count; i++) {
          const isDroplet = i % 4 === 0;
          rainDrops.push({
            x: Math.random() * (width + 100) - 50,
            y: Math.random() * height,
            len: isDroplet
              ? 5 + Math.random() * 4.5
              : (isHeavyRain ? 20 : isDrizzleOnly ? 11 : 15) + Math.random() * 14,
            speed: (isHeavyRain ? 12 : isDrizzleOnly ? 7 : 9.8) + Math.random() * 5,
            alpha: isDroplet
              ? 0.42 + Math.random() * 0.28
              : (isHeavyRain ? 0.3 : 0.22) + Math.random() * 0.22,
            width: isDroplet ? 1.9 + Math.random() * 0.9 : 1.1 + Math.random() * 0.7,
            isDroplet,
          });
        }
      }

      if (isSnow) {
        const count = Math.round(82 * areaScale);
        for (let i = 0; i < count; i++) {
          const depth = Math.random();
          snowFlakes.push({
            x: Math.random() * width,
            y: Math.random() * height,
            radius: 1.5 + depth * 3.5,
            speedY: 0.7 + depth * 1.6,
            swayAmp: 0.45 + Math.random() * 1.1,
            swaySpeed: 0.008 + Math.random() * 0.014,
            phase: Math.random() * Math.PI * 2,
            alpha: 0.36 + depth * 0.54,
          });
        }
      }

      if (showWind) {
        const ribbonCount = Math.round((previewMode === 'wind' ? 8 : 4 + breezeStrength * 4) * areaScale);
        for (let i = 0; i < ribbonCount; i++) {
          breezeRibbons.push(spawnRibbon(true));
        }

        // Delicate drifting breeze flecks / air-flow motes riding the same gentle current
        const moteCount = Math.round((previewMode === 'wind' ? 24 : 12 + breezeStrength * 12) * areaScale);
        for (let i = 0; i < moteCount; i++) {
          const depth = Math.random();
          airMotes.push({
            x: Math.random() * width,
            y: height * (0.08 + Math.random() * 0.84),
            rx: 1.8 + depth * 2.6,
            ry: 0.8 + depth * 1.1,
            speedX: (0.9 + breezeStrength * 1.8) * (0.65 + depth * 0.75),
            swayAmp: 0.35 + Math.random() * 0.65,
            swaySpeed: 0.018 + Math.random() * 0.02,
            phase: Math.random() * Math.PI * 2,
            angle: (Math.random() - 0.5) * 0.8,
            spin: (Math.random() - 0.5) * 0.025,
            alpha: (previewMode === 'wind' ? 0.22 : 0.12 + breezeStrength * 0.1) + depth * 0.18,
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

      if (isThunder && animate) {
        if (tick >= nextFlashTick) {
          flashAlpha = 0.2;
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
          const twinkle = animate
            ? 0.35 + 0.55 * (0.5 + 0.5 * Math.sin(tick * s.speed + s.phase))
            : 0.6;
          ctx.fillStyle = `rgba(241, 245, 249, ${twinkle})`;
          ctx.beginPath();
          ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // 2. Organic Breeze Effect: gently undulating air currents + floating breeze motes
      if (showWind) {
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';

        for (let idx = 0; idx < breezeRibbons.length; idx++) {
          const r = breezeRibbons[idx];
          const progress = r.age / r.life;
          // Smooth bell-curve fade in & fade out (never pops in/out harshly)
          const envelope = Math.sin(Math.PI * Math.min(1, Math.max(0, progress)));
          const curAlpha = r.maxAlpha * envelope;

          if (curAlpha > 0.008) {
            const segments = 24;
            const headX = r.x + r.length;
            const tailY = r.y + Math.sin(r.phase) * r.amplitude;
            const headY =
              r.y + Math.sin(r.length * r.wavelength + r.phase) * r.amplitude;

            const grad = ctx.createLinearGradient(r.x, tailY, headX, headY);
            grad.addColorStop(0, 'rgba(224, 242, 254, 0)');
            grad.addColorStop(0.28, `rgba(224, 242, 254, ${curAlpha * 0.72})`);
            grad.addColorStop(0.72, `rgba(186, 230, 253, ${curAlpha})`);
            grad.addColorStop(1, 'rgba(224, 242, 254, 0)');

            ctx.beginPath();
            let lastX = r.x;
            let lastY = tailY;
            ctx.moveTo(lastX, lastY);

            for (let s = 1; s <= segments; s++) {
              const t = s / segments;
              const px = r.x + t * r.length;
              const py =
                r.y +
                Math.sin(t * r.length * r.wavelength + r.phase) *
                  r.amplitude *
                  (0.45 + 0.55 * t);
              ctx.lineTo(px, py);
              lastX = px;
              lastY = py;
            }

            // Optional soft breeze curl at the leading tip (classic gentle wind swirl)
            if (r.hasCurl) {
              const curlR = 9 + r.amplitude * 0.45;
              const cy = lastY + r.curlDir * curlR;
              const startA = r.curlDir === -1 ? Math.PI * 0.5 : -Math.PI * 0.5;
              const endA =
                r.curlDir === -1 ? -Math.PI * 0.85 : Math.PI * 0.85;
              ctx.arc(lastX, cy, curlR, startA, endA, r.curlDir === -1);
            }

            // Soft outer breeze halo + crisp inner air filament
            ctx.strokeStyle = grad;
            ctx.lineWidth = r.width * 3.4;
            ctx.globalAlpha = 0.28;
            ctx.stroke();

            ctx.globalAlpha = 1;
            ctx.lineWidth = r.width;
            ctx.stroke();
          }

          if (animate) {
            r.x += r.speed;
            r.phase -= 0.022;
            r.age++;
            if (r.age >= r.life || r.x > width + 80) {
              breezeRibbons[idx] = spawnRibbon(false);
            }
          }
        }

        // Floating soft breeze motes drifting gently with the air wave
        for (const m of airMotes) {
          ctx.save();
          ctx.translate(m.x, m.y);
          ctx.rotate(m.angle);
          const grad = ctx.createRadialGradient(0, 0, 0, 0, 0, m.rx * 1.4);
          grad.addColorStop(0, `rgba(240, 249, 255, ${m.alpha})`);
          grad.addColorStop(0.6, `rgba(186, 230, 253, ${m.alpha * 0.5})`);
          grad.addColorStop(1, 'rgba(186, 230, 253, 0)');
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.ellipse(0, 0, m.rx * 1.4, m.ry * 1.4, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();

          if (animate) {
            m.x += m.speedX;
            m.y += Math.sin(tick * m.swaySpeed + m.phase) * m.swayAmp;
            m.angle += m.spin;
            if (m.x > width + 20) {
              m.x = -20;
              m.y = height * (0.08 + Math.random() * 0.84);
            }
            if (m.y < -15) m.y = height + 10;
            if (m.y > height + 15) m.y = -10;
          }
        }
      }

      // 3. Rain streaks & water droplets
      if (isRain) {
        // Realistic gentle rain slant proportional to street-level breeze
        const slant = Math.min(0.24, 0.04 + effectiveWind * 0.0042);
        ctx.lineCap = 'round';

        for (const d of rainDrops) {
          const dx = d.len * slant;
          const dy = d.len;

          if (d.isDroplet) {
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
            if (d.y > height + 24 || d.x > width + 60) {
              d.y = -20 - Math.random() * 80;
              d.x = Math.random() * (width + 100) - 60;
            }
          }
        }
      }

      // 4. Drifting multi-depth snowflakes
      if (isSnow) {
        const windDrift = Math.min(1.8, effectiveWind * 0.032);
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
