import { AlertTriangle, Fan, Thermometer } from 'lucide-react';
import type { Translations } from '../i18n';

interface CoolantFanCardProps {
  coolantTemp: number | null | undefined;
  fanRunning: boolean;
  fanOnTemp: number;
  fanOffTemp: number;
  coolWarnTemp: number;
  t: Translations;
}

export function CoolantFanCard({
  coolantTemp,
  fanRunning,
  fanOnTemp,
  fanOffTemp,
  coolWarnTemp,
  t,
}: CoolantFanCardProps) {
  const val = coolantTemp != null && Number.isFinite(coolantTemp) ? coolantTemp : null;
  const clamped = val == null ? 0 : Math.max(0, Math.min(120, val));
  const pct = (clamped / 120) * 100;

  // Color zone rules:
  // 0..70 -> Blue, 70..100 -> Green, 100..120 -> Red
  let zone: 'cold' | 'optimal' | 'hot' = 'cold';
  if (val != null) {
    if (val >= 100) zone = 'hot';
    else if (val >= 70) zone = 'optimal';
    else zone = 'cold';
  }

  const isOverheatAlert = val != null && val > coolWarnTemp;

  const valueColorClass =
    val == null
      ? 'text-slate-400'
      : zone === 'cold'
        ? 'text-blue-600 dark:text-sky-400'
        : zone === 'optimal'
          ? 'text-emerald-600 dark:text-emerald-400'
          : 'text-red-600 dark:text-red-400';

  const statusText =
    val == null
      ? '—'
      : zone === 'cold'
        ? t.coolantCold
        : zone === 'optimal'
          ? t.coolantOptimal
          : t.coolantHot;

  return (
    <div className="flex flex-col gap-2 shrink-0">
      {/* Digital Coolant Temperature Gauge (0-70 Blue | 70-100 Green | 100-120 Red) */}
      <div
        className={`rounded-xl border p-2.5 sm:p-3 transition-colors ${
          isOverheatAlert
            ? 'bg-red-50 border-red-500 dark:bg-red-950/50 dark:border-red-500'
            : 'bg-white border-slate-200 dark:bg-[#0F172A] dark:border-slate-800'
        }`}
      >
        <div className="flex items-center justify-between gap-2 mb-1">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200">
            <Thermometer className="w-3.5 h-3.5 text-cyan-600 dark:text-cyan-400 shrink-0" />
            <span>{t.coolantTitle}</span>
          </div>
          <span
            className={`text-[11px] font-semibold inline-flex items-center gap-1 ${valueColorClass}`}
          >
            {isOverheatAlert && <AlertTriangle className="w-3 h-3" />}
            {statusText}
          </span>
        </div>

        <div className="flex items-baseline justify-between gap-3 mb-1.5">
          <div dir="ltr" className={`font-mono-num text-2xl sm:text-3xl font-bold ${valueColorClass}`}>
            {val != null ? val.toFixed(1) : '—'}
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400 ml-1">°C</span>
          </div>
          <span dir="ltr" className="font-mono-num text-[11px] text-slate-500 dark:text-slate-400">
            0 — 120 °C
          </span>
        </div>

        {/* 3-Zone Calibrated Scale (0-70 = 58.33%, 70-100 = 25%, 100-120 = 16.67%) */}
        <div dir="ltr" className="relative pt-1 pb-3.5">
          <div className="h-2.5 w-full rounded-full overflow-hidden flex bg-slate-200 dark:bg-slate-800">
            <div
              className="h-full bg-blue-500/30 dark:bg-sky-500/25 border-r border-white/60 dark:border-slate-900"
              style={{ width: '58.333%' }}
            />
            <div
              className="h-full bg-emerald-500/35 dark:bg-emerald-500/30 border-r border-white/60 dark:border-slate-900"
              style={{ width: '25%' }}
            />
            <div className="h-full bg-red-500/40 dark:bg-red-500/35" style={{ width: '16.667%' }} />
          </div>

          {/* Active fill segments up to current temperature */}
          <div
            className="absolute top-1 left-0 h-2.5 rounded-l-full overflow-hidden pointer-events-none flex"
            style={{ width: `${pct}%` }}
          >
            <div
              className="h-full shrink-0 bg-blue-600 dark:bg-sky-400"
              style={{ width: `${pct > 0 ? Math.min(100, (58.333 / pct) * 100) : 0}%` }}
            />
            {pct > 58.333 && (
              <div
                className="h-full shrink-0 bg-emerald-600 dark:bg-emerald-400"
                style={{
                  width: `${Math.min(100, ((Math.min(pct, 83.333) - 58.333) / pct) * 100)}%`,
                }}
              />
            )}
            {pct > 83.333 && (
              <div
                className="h-full shrink-0 bg-red-600 dark:bg-red-500"
                style={{ width: `${((pct - 83.333) / pct) * 100}%` }}
              />
            )}
          </div>

          {/* Pointer needle */}
          {val != null && (
            <div
              className="absolute top-0 w-1 h-4 rounded-full bg-slate-900 dark:bg-white shadow -translate-x-1/2 transition-all duration-200"
              style={{ left: `${pct}%` }}
            />
          )}

          {/* Scale labels */}
          <div className="absolute inset-x-0 bottom-0 flex justify-between font-mono-num text-[10px] text-slate-500 dark:text-slate-400">
            <span>0</span>
            <span className="absolute left-[58.33%] -translate-x-1/2 text-blue-600 dark:text-sky-400 font-semibold">
              70
            </span>
            <span className="absolute left-[83.33%] -translate-x-1/2 text-emerald-600 dark:text-emerald-400 font-semibold">
              100
            </span>
            <span className="text-red-600 dark:text-red-400 font-semibold">120</span>
          </div>
        </div>
      </div>

      {/* Radiator Cooling Fan Box directly below Coolant Gauge */}
      <div
        className={`rounded-xl border px-3 py-2 flex items-center justify-between gap-2.5 transition-colors ${
          fanRunning
            ? 'bg-cyan-50/90 border-cyan-500 dark:bg-cyan-950/35 dark:border-cyan-500/70'
            : 'bg-white border-slate-200 dark:bg-[#0F172A] dark:border-slate-800'
        }`}
      >
        <div className="flex items-center gap-2.5">
          <div
            className={`w-9 h-9 rounded-lg flex items-center justify-center border shrink-0 ${
              fanRunning
                ? 'bg-cyan-500/15 border-cyan-500/40 text-cyan-600 dark:text-cyan-400'
                : 'bg-slate-100 border-slate-200 text-slate-400 dark:bg-slate-800/80 dark:border-slate-700 dark:text-slate-500'
            }`}
          >
            <Fan className={`w-5 h-5 ${fanRunning ? 'animate-fan-spin' : ''}`} />
          </div>
          <div>
            <div className="text-[11px] font-semibold text-slate-700 dark:text-slate-200">
              {t.fanTitle}
            </div>
            <div
              className={`text-xs font-bold ${
                fanRunning
                  ? 'text-cyan-700 dark:text-cyan-300'
                  : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              {fanRunning ? t.fanRunning : t.fanStopped}
            </div>
          </div>
        </div>

        <div className="text-end font-mono-num text-[10px] text-slate-500 dark:text-slate-400">
          {t.fanRule(fanOnTemp, fanOffTemp)}
        </div>
      </div>
    </div>
  );
}
