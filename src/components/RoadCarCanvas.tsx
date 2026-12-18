import { useEffect, useRef } from 'react';
import type { CarColorId } from '../types';
import { getRecoloredDusterCanvas, loadDusterImage } from '../utils/carRecolor';

interface RoadCarCanvasProps {
  speed: number;
  odometer: number | null | undefined;
  carColor: CarColorId;
  isDark: boolean;
  speedAlertActive: boolean;
  speedLimitEnabled: boolean;
  speedLimitKmh: number;
  odometerLabel: string;
  speedLimitTag: string;
}

export function RoadCarCanvas({
  speed,
  odometer,
  carColor,
  isDark,
  speedAlertActive,
  speedLimitEnabled,
  speedLimitKmh,
  odometerLabel,
  speedLimitTag,
}: RoadCarCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const distRef = useRef(0);
  const lastTimeRef = useRef(performance.now());
  const imgRef = useRef<HTMLImageElement | null>(null);

  const stateRef = useRef({
    speed,
    carColor,
    isDark,
    speedAlertActive,
    speedLimitEnabled,
    speedLimitKmh,
    speedLimitTag,
  });
  stateRef.current = {
    speed,
    carColor,
    isDark,
    speedAlertActive,
    speedLimitEnabled,
    speedLimitKmh,
    speedLimitTag,
  };

  useEffect(() => {
    let mounted = true;
    void loadDusterImage()
      .then((img) => {
        if (mounted) imgRef.current = img;
      })
      .catch(() => {});
    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    let rafId = 0;

    const W = 340;
    const H_TOTAL = 390;
    const HORIZON = 148;

    const px = (x: number, z: number) => W / 2 + (x * 195) / z;
    const py = (z: number) => HORIZON + 270 / z;

    const poly = (ctx: CanvasRenderingContext2D, pts: [number, number][], col: string) => {
      ctx.fillStyle = col;
      ctx.beginPath();
      pts.forEach(([x, y], i) => (i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
      ctx.closePath();
      ctx.fill();
    };

    const rr = (
      ctx: CanvasRenderingContext2D,
      x: number,
      y: number,
      w: number,
      h: number,
      rad: number,
      col: string,
    ) => {
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.roundRect(x, y, w, h, rad);
      ctx.fill();
    };

    const render = (now: number) => {
      const dt = Math.min(0.05, Math.max(0, (now - lastTimeRef.current) / 1000));
      lastTimeRef.current = now;

      const {
        speed: spd,
        carColor: color,
        isDark: dark,
        speedAlertActive: overspeed,
        speedLimitEnabled: hasLimit,
        speedLimitKmh: limit,
        speedLimitTag: limitTxt,
      } = stateRef.current;

      distRef.current += (spd / 3.6) * dt;
      const dist = distRef.current;

      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      if (canvas.width !== W * dpr || canvas.height !== H_TOTAL * dpr) {
        canvas.width = W * dpr;
        canvas.height = H_TOTAL * dpr;
      }

      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      ctx.save();
      ctx.scale(dpr, dpr);

      // Sky gradient (Day vs Night)
      const sky = ctx.createLinearGradient(0, 0, 0, HORIZON);
      if (dark) {
        sky.addColorStop(0, '#05080F');
        sky.addColorStop(1, '#162C4A');
      } else {
        sky.addColorStop(0, '#BAE6FD');
        sky.addColorStop(1, '#E0F2FE');
      }
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, W, HORIZON);

      // Distant mountains silhouette
      poly(
        ctx,
        [
          [0, HORIZON],
          [0, HORIZON - 18],
          [58, HORIZON - 40],
          [116, HORIZON - 12],
          [188, HORIZON - 32],
          [260, HORIZON - 10],
          [302, HORIZON - 26],
          [W, HORIZON - 14],
          [W, HORIZON],
        ],
        dark ? '#0D1B2E' : '#94A3B8',
      );

      // Ground / Roadside
      ctx.fillStyle = dark ? '#0A130F' : '#CBD5E1';
      ctx.fillRect(0, HORIZON, W, H_TOTAL - HORIZON);

      // Asphalt highway
      poly(
        ctx,
        [
          [px(-1.5, 30), py(30)],
          [px(1.5, 30), py(30)],
          [px(1.5, 0.9), py(0.9)],
          [px(-1.5, 0.9), py(0.9)],
        ],
        dark ? '#1B222C' : '#334155',
      );

      // Moving lane dashes & roadside reflectors
      const off = dist % 3;
      for (let k = 10; k >= 0; k--) {
        const z = k * 3 + 1.1 - off;
        const z2 = z + 1.4;
        if (z < 0.9) continue;
        [-0.5, 0.5].forEach((x) =>
          poly(
            ctx,
            [
              [px(x - 0.025, z), py(z)],
              [px(x + 0.025, z), py(z)],
              [px(x + 0.025, z2), py(z2)],
              [px(x - 0.025, z2), py(z2)],
            ],
            dark ? '#CBD5E1' : '#F8FAFC',
          ),
        );
        [-1.9, 1.9].forEach((x) => {
          ctx.strokeStyle = dark ? '#5D7391' : '#64748B';
          ctx.lineWidth = Math.max(1, 7 / z);
          ctx.beginPath();
          ctx.moveTo(px(x, z), py(z));
          ctx.lineTo(px(x, z), py(z) - 72 / z);
          ctx.stroke();
          rr(ctx, px(x, z) - 5 / z, py(z) - 78 / z, 10 / z, 8 / z, 2, '#F59E0B');
        });
      }

      // Digital Speed Display in Sky Zone
      ctx.textAlign = 'center';
      ctx.textBaseline = 'alphabetic';
      ctx.font = '700 76px "JetBrains Mono", monospace';
      ctx.fillStyle = overspeed ? '#EF4444' : dark ? '#FFFFFF' : '#0F172A';
      ctx.fillText(String(Math.round(spd)), W / 2, 86);

      ctx.font = '600 13px "JetBrains Mono", monospace';
      ctx.fillStyle = overspeed ? '#FCA5A5' : dark ? '#94A3B8' : '#475569';
      ctx.fillText('km/h', W / 2, 106);

      // Speed Limit badge in corner of road canvas if enabled
      if (hasLimit) {
        const badgeW = 72;
        const badgeH = 22;
        ctx.fillStyle = overspeed
          ? '#DC2626'
          : dark
            ? 'rgba(15, 23, 42, 0.78)'
            : 'rgba(255, 255, 255, 0.85)';
        ctx.strokeStyle = overspeed ? '#FCA5A5' : dark ? '#334155' : '#94A3B8';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.roundRect(W - badgeW - 10, 10, badgeW, badgeH, 6);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = overspeed ? '#FFFFFF' : dark ? '#CBD5E1' : '#1E293B';
        ctx.font = '600 11px "JetBrains Mono", monospace';
        ctx.fillText(`${limitTxt} ${limit}`, W - badgeW / 2 - 10, 25);
      }

      // Duster Car centered at bottom of road
      const baseImg = imgRef.current;
      if (baseImg && baseImg.complete && baseImg.naturalWidth > 0) {
        const drawable = getRecoloredDusterCanvas(baseImg, color);
        const carW = 216;
        const carH = (carW * 385) / 444;
        const bounce = spd > 1 ? Math.sin(dist * 1.7) * 0.9 : 0;

        ctx.fillStyle = dark ? 'rgba(0, 0, 0, 0.65)' : 'rgba(15, 23, 42, 0.35)';
        ctx.beginPath();
        ctx.ellipse(W / 2, 368, 108, 10, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.drawImage(drawable, W / 2 - carW / 2, 372 - carH + bounce, carW, carH);
      }

      ctx.restore();
      rafId = requestAnimationFrame(render);
    };

    rafId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(rafId);
  }, []);

  const odoFormatted =
    odometer != null && Number.isFinite(odometer)
      ? Math.floor(odometer).toLocaleString('en-US').replace(/,/g, ' ')
      : '—';

  return (
    <div className="flex flex-col items-center justify-between w-full h-full min-h-0 gap-2">
      <div
        className={`flex-1 min-h-0 w-full flex items-center justify-center rounded-xl overflow-hidden border transition-colors ${
          speedAlertActive
            ? 'border-red-500 ring-2 ring-red-500/40'
            : 'border-slate-300 dark:border-slate-800 bg-slate-200/40 dark:bg-[#060A12]'
        }`}
      >
        <canvas
          ref={canvasRef}
          className="w-full h-full max-w-[340px] max-h-full object-contain block"
          aria-label="Speed and Dacia Duster Road View"
        />
      </div>

      {/* Digital Odometer directly under Duster car — OEM instrument cluster style */}
      <div
        dir="ltr"
        className="w-full shrink-0 rounded-xl border border-slate-300 dark:border-slate-700/80 bg-slate-900 dark:bg-[#0B1220] px-3.5 py-2 flex items-center justify-between shadow-inner"
      >
        <span className="text-[11px] font-medium text-slate-400 tracking-wide">
          {odometerLabel}
        </span>
        <div className="flex items-baseline gap-1.5">
          <span className="font-mono-num text-xl sm:text-2xl font-bold tracking-[0.14em] text-amber-400">
            {odoFormatted}
          </span>
          <span className="font-mono-num text-xs font-semibold text-amber-500/80">km</span>
        </div>
      </div>
    </div>
  );
}
