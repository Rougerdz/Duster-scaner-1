import { useEffect, useRef } from 'react';

interface RpmGaugeCanvasProps {
  rpm: number;
  speed: number;
  gearRatios: [number, number, number, number, number];
  isDark: boolean;
  rpmUnitLabel: string;
  gearLabel: string;
}

export function RpmGaugeCanvas({
  rpm,
  speed,
  gearRatios,
  isDark,
  rpmUnitLabel,
  gearLabel,
}: RpmGaugeCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const smoothedRpmRef = useRef(rpm);
  const latestRef = useRef({ rpm, speed, gearRatios, isDark, rpmUnitLabel, gearLabel });
  latestRef.current = { rpm, speed, gearRatios, isDark, rpmUnitLabel, gearLabel };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    let rafId = 0;

    const W = 340;
    const H = 430;

    const render = () => {
      const { rpm: targetRpm, speed: spd, gearRatios: ratios, isDark: dark, rpmUnitLabel: unitTxt, gearLabel: gTxt } =
        latestRef.current;

      smoothedRpmRef.current += (targetRpm - smoothedRpmRef.current) * 0.22;
      const curRpm = Math.max(0, Math.min(7000, smoothedRpmRef.current));

      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      if (canvas.width !== W * dpr || canvas.height !== H * dpr) {
        canvas.width = W * dpr;
        canvas.height = H * dpr;
      }

      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      ctx.save();
      ctx.scale(dpr, dpr);
      ctx.clearRect(0, 0, W, H);

      const cx = W / 2;
      const cy = 186;
      const R = 136;
      const A0 = Math.PI * 0.75;
      const SW = Math.PI * 1.5;
      const ang = (v: number) => A0 + (SW * v) / 7000;

      // Track background
      ctx.beginPath();
      ctx.arc(cx, cy, R, A0, A0 + SW);
      ctx.strokeStyle = dark ? '#162030' : '#E2E8F0';
      ctx.lineWidth = 18;
      ctx.lineCap = 'butt';
      ctx.stroke();

      // Redline zone (6000 - 7000)
      ctx.beginPath();
      ctx.arc(cx, cy, R + 14, ang(6000), ang(7000));
      ctx.strokeStyle = '#EF4444';
      ctx.lineWidth = 5;
      ctx.stroke();

      // Active RPM arc
      if (curRpm > 20) {
        const grad = ctx.createLinearGradient(cx - R, cy, cx + R, cy);
        grad.addColorStop(0, dark ? '#2563EB' : '#1D4ED8');
        grad.addColorStop(0.65, dark ? '#06B6D4' : '#0284C7');
        grad.addColorStop(1, curRpm > 5600 ? '#EF4444' : dark ? '#67E8F9' : '#0EA5E9');

        ctx.save();
        if (dark) {
          ctx.shadowColor = curRpm > 6000 ? '#EF4444' : '#06B6D4';
          ctx.shadowBlur = 14;
        }
        ctx.beginPath();
        ctx.arc(cx, cy, R, A0, ang(curRpm));
        ctx.strokeStyle = grad;
        ctx.lineWidth = 18;
        ctx.stroke();
        ctx.restore();
      }

      // Tick marks & numbers
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      for (let i = 0; i <= 70; i += 2) {
        const a = ang(i * 100);
        const major = i % 10 === 0;
        const c = Math.cos(a);
        const s = Math.sin(a);
        ctx.beginPath();
        ctx.moveTo(cx + c * (R - 14), cy + s * (R - 14));
        ctx.lineTo(cx + c * (R - (major ? 26 : 19)), cy + s * (R - (major ? 26 : 19)));
        ctx.strokeStyle = i >= 60 ? '#EF4444' : major ? (dark ? '#E2E8F0' : '#1E293B') : dark ? '#475569' : '#94A3B8';
        ctx.lineWidth = major ? 2.5 : 1.2;
        ctx.stroke();

        if (major) {
          ctx.fillStyle = i >= 60 ? '#EF4444' : dark ? '#94A3B8' : '#475569';
          ctx.font = '700 16px "JetBrains Mono", monospace';
          ctx.fillText(String(i / 10), cx + c * (R - 42), cy + s * (R - 42));
        }
      }

      // Needle
      const na = ang(curRpm);
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(na) * (R - 16), cy + Math.sin(na) * (R - 16));
      ctx.lineTo(cx + Math.cos(na) * (R + 12), cy + Math.sin(na) * (R + 12));
      ctx.strokeStyle = dark ? '#FFFFFF' : '#0F172A';
      ctx.lineWidth = 3.5;
      ctx.stroke();

      // Digital RPM center readout
      ctx.fillStyle = dark ? '#F8FAFC' : '#0F172A';
      ctx.font = '700 50px "JetBrains Mono", monospace';
      ctx.fillText(String(Math.round(curRpm / 10) * 10), cx, cy - 2);

      ctx.fillStyle = dark ? '#94A3B8' : '#64748B';
      ctx.font = '600 12px "Cairo", sans-serif';
      ctx.fillText(unitTxt, cx, cy + 34);

      // Estimated Gear box at bottom of RPM gauge
      let estGear = 'N';
      if (spd > 3 && curRpm > 350) {
        let best = 1;
        let minErr = Infinity;
        for (let g = 0; g < ratios.length; g++) {
          const expectedRpm = (spd / Math.max(1, ratios[g])) * 1000;
          const err = Math.abs(curRpm - expectedRpm);
          if (err < minErr) {
            minErr = err;
            best = g + 1;
          }
        }
        estGear = String(best);
      }

      // Subtle gear housing
      const boxW = 144;
      const boxH = 74;
      const bx = cx - boxW / 2;
      const by = 342;
      ctx.fillStyle = dark ? '#0F172A' : '#F8FAFC';
      ctx.strokeStyle = dark ? '#1E293B' : '#CBD5E1';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.roundRect(bx, by, boxW, boxH, 10);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = dark ? '#38BDF8' : '#0284C7';
      ctx.font = '700 38px "JetBrains Mono", monospace';
      ctx.fillText(estGear, cx, by + 29);

      ctx.fillStyle = dark ? '#94A3B8' : '#64748B';
      ctx.font = '600 12px "Cairo", sans-serif';
      ctx.fillText(gTxt, cx, by + 58);

      ctx.restore();
      rafId = requestAnimationFrame(render);
    };

    rafId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(rafId);
  }, []);

  return (
    <div className="flex items-center justify-center w-full h-full min-h-0 overflow-hidden">
      <canvas
        ref={canvasRef}
        className="w-full h-full max-w-[340px] max-h-full object-contain block"
        aria-label="RPM Tachometer"
      />
    </div>
  );
}
