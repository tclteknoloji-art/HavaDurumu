import { useEffect, useRef, useState } from 'react';
import { Pause, Play } from 'lucide-react';
import { buildRainViewerTileUrl } from '../services/rainViewer';
import type { RadarVerification } from '../types/weather';

interface LiveRadarMiniMapProps {
  radar: RadarVerification;
  locationName: string;
  timezone?: string;
}

const TILE_SIZE = 256;

function formatUnixTimeTr(unixSec: number, timeZone?: string): string {
  const date = new Date(unixSec * 1000);
  try {
    return date.toLocaleTimeString('tr-TR', {
      hour: '2-digit',
      minute: '2-digit',
      ...(timeZone ? { timeZone } : {}),
    });
  } catch {
    return date.toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' });
  }
}

export function LiveRadarMiniMap({ radar, locationName, timezone }: LiveRadarMiniMapProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const frames = radar.frames;
  const [frameIdx, setFrameIdx] = useState<number>(() => Math.max(0, frames.length - 1));
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    setFrameIdx(Math.max(0, frames.length - 1));
  }, [frames.length]);

  useEffect(() => {
    if (!playing || frames.length <= 1) return;
    const id = window.setInterval(() => {
      setFrameIdx((prev) => (prev + 1) % frames.length);
    }, 650);
    return () => window.clearInterval(id);
  }, [playing, frames.length]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const coords = radar.tileCoords;
    const host = radar.host;
    const activeFrame = frames[frameIdx];
    if (!canvas || !coords || !host || !activeFrame) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let cancelled = false;
    const width = canvas.width;
    const height = canvas.height;
    const cx = width / 2;
    const cy = height / 2;
    const scale = 1.65; // gentle visual over-zoom on z=7 tile (free tier max zoom = 7)
    const tileMax = 1 << coords.z;

    const loadImg = (url: string): Promise<HTMLImageElement | null> =>
      new Promise((resolve) => {
        const img = new Image();
        img.crossOrigin = 'anonymous';
        img.onload = () => resolve(img);
        img.onerror = () => resolve(null);
        img.src = url;
      });

    const offsets = [-1, 0, 1];
    const basemapPromises = offsets.flatMap((dx) =>
      offsets.map(async (dy) => {
        const ntx = (coords.tx + dx + tileMax) % tileMax;
        const nty = coords.ty + dy;
        if (nty < 0 || nty >= tileMax) return null;
        const url = `https://a.basemaps.cartocdn.com/dark_all/${coords.z}/${ntx}/${nty}.png`;
        const img = await loadImg(url);
        return { dx, dy, img };
      })
    );

    const radarPromises = offsets.flatMap((dx) =>
      offsets.map(async (dy) => {
        const ntx = (coords.tx + dx + tileMax) % tileMax;
        const nty = coords.ty + dy;
        if (nty < 0 || nty >= tileMax) return null;
        const url = buildRainViewerTileUrl(host, activeFrame.path, coords.z, ntx, nty);
        const img = await loadImg(url);
        return { dx, dy, img };
      })
    );

    void Promise.all([Promise.all(basemapPromises), Promise.all(radarPromises)]).then(
      ([baseTiles, radarTiles]) => {
        if (cancelled) return;
        ctx.clearRect(0, 0, width, height);
        ctx.fillStyle = '#0b1628';
        ctx.fillRect(0, 0, width, height);

        const drawTile = (dx: number, dy: number, img: HTMLImageElement, alpha: number) => {
          const destX = cx + (dx * TILE_SIZE - coords.px) * scale;
          const destY = cy + (dy * TILE_SIZE - coords.py) * scale;
          ctx.save();
          ctx.globalAlpha = alpha;
          ctx.drawImage(img, destX, destY, TILE_SIZE * scale, TILE_SIZE * scale);
          ctx.restore();
        };

        for (const tile of baseTiles) {
          if (tile?.img) drawTile(tile.dx, tile.dy, tile.img, 0.92);
        }
        for (const tile of radarTiles) {
          if (tile?.img) drawTile(tile.dx, tile.dy, tile.img, 0.8);
        }

        // Draw ~7 km radius verification ring + center pin for user's district
        ctx.save();
        ctx.strokeStyle = 'rgba(253, 224, 71, 0.55)';
        ctx.setLineDash([4, 4]);
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(cx, cy, 8 * scale, 0, Math.PI * 2);
        ctx.stroke();

        ctx.setLineDash([]);
        ctx.fillStyle = '#FDE047';
        ctx.strokeStyle = '#0B1120';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(cx, cy, 5, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // Compact location label
        ctx.font = '600 12px -apple-system, BlinkMacSystemFont, sans-serif';
        const label = locationName;
        const textWidth = ctx.measureText(label).width;
        const boxW = textWidth + 14;
        const boxH = 22;
        ctx.fillStyle = 'rgba(11, 17, 32, 0.82)';
        ctx.beginPath();
        ctx.roundRect(cx - boxW / 2, cy + 11, boxW, boxH, 999);
        ctx.fill();
        ctx.fillStyle = '#FFFFFF';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(label, cx, cy + 22);
        ctx.restore();
      }
    );

    return () => {
      cancelled = true;
    };
  }, [radar.host, radar.tileCoords, frames, frameIdx, locationName]);

  if (!radar.host || frames.length === 0 || !radar.tileCoords) {
    return null;
  }

  const currentFrame = frames[frameIdx];

  return (
    <div className="radar-panel">
      <div className="radar-canvas-box">
        <canvas
          ref={canvasRef}
          width={560}
          height={240}
          className="radar-canvas"
          aria-label={`${locationName} canlı yağış radarı haritası`}
        />
      </div>
      <div className="radar-controls">
        <button
          type="button"
          className="radar-play-btn"
          onClick={() => setPlaying((p) => !p)}
          aria-label={playing ? 'Radarı duraklat' : 'Son 2 saati oynat'}
        >
          {playing ? <Pause size={14} aria-hidden="true" /> : <Play size={14} aria-hidden="true" />}
          <span className="tabular">
            {currentFrame ? formatUnixTimeTr(currentFrame.time, timezone) : '--:--'}
          </span>
        </button>

        <div className="radar-legend" aria-label="Radar yoğunluk ölçeği">
          <span>
            <span className="radar-swatch" style={{ background: '#88DDEE' }} /> Çisenti
          </span>
          <span>
            <span className="radar-swatch" style={{ background: '#00A3E0' }} /> Hafif
          </span>
          <span>
            <span className="radar-swatch" style={{ background: '#FFEE00' }} /> Orta
          </span>
          <span>
            <span className="radar-swatch" style={{ background: '#FF4400' }} /> Kuvvetli
          </span>
        </div>
      </div>
    </div>
  );
}
