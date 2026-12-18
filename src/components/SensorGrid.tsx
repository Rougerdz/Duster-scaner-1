import { AlertTriangle, BatteryCharging, Gauge, Wind, SlidersHorizontal } from 'lucide-react';
import type { Translations } from '../i18n';
import type { ExtraMetricId, TelemetryData } from '../types';

interface SensorGridProps {
  data: TelemetryData;
  batMinVoltage: number;
  mapMinKpa: number;
  visibleExtras: ExtraMetricId[];
  t: Translations;
}

export function SensorGrid({
  data,
  batMinVoltage,
  mapMinKpa,
  visibleExtras,
  t,
}: SensorGridProps) {
  const bat = data.bat ?? null;
  const map = data.map ?? null;
  const air = data.air ?? null;
  const thr = data.thr ?? null;
  const rpm = data.rpm ?? 0;
  const speed = data.speed ?? 0;
  const load = data.load ?? null;

  const batLow = bat != null && bat < batMinVoltage;
  const mapLow = map != null && map < mapMinKpa && (rpm > 300 || map < mapMinKpa);

  const batPct = bat != null ? Math.max(4, Math.min(100, ((bat - 10.5) / (15.2 - 10.5)) * 100)) : 0;
  const mapPct = map != null ? Math.max(4, Math.min(100, ((map - 10) / (105 - 10)) * 100)) : 0;
  const airPct = air != null ? Math.max(4, Math.min(100, ((air + 10) / 85) * 100)) : 0;
  const thrPct = thr != null ? Math.max(2, Math.min(100, thr)) : 0;

  // Derived estimates for extra dashboard cards
  const estTorque = load != null ? (rpm > 300 ? (148 * load) / 100 : 0) : null;
  let estFuel: number | null = null;
  if (rpm > 300 && map != null) {
    // Speed-density estimate for 1.6L 16V K4M gasoline engine (L/h -> L/100km)
    const litersPerHour = Math.max(0.55, (rpm / 1000) * (map / 100) * 1.45);
    estFuel = speed > 8 ? Math.min(35, (litersPerHour / speed) * 100) : litersPerHour;
  }

  const extraValues: Record<ExtraMetricId, { val: string; unit: string }> = {
    torque: { val: estTorque != null ? estTorque.toFixed(0) : '—', unit: 'Nm' },
    fuel: {
      val: estFuel != null ? estFuel.toFixed(1) : '—',
      unit: speed > 8 ? 'L/100km' : 'L/h',
    },
    load: { val: load != null ? load.toFixed(0) : '—', unit: '%' },
    oil: { val: data.oil != null ? data.oil.toFixed(1) : '—', unit: '°C' },
    ac: { val: data.ac != null ? data.ac.toFixed(1) : '—', unit: 'bar' },
    o2: { val: data.o2a != null ? data.o2a.toFixed(3) : '—', unit: 'V' },
    atm: { val: data.atm != null ? String(Math.round(data.atm)) : '—', unit: 'mbar' },
  };

  return (
    <div className="flex-1 min-h-0 flex flex-col gap-2">
      {/* 4 Core Sensor Boxes below Coolant & Fan */}
      <div className="flex-1 min-h-0 grid grid-cols-2 grid-rows-2 gap-2">
        {/* Battery Voltage Box */}
        <div
          className={`rounded-xl border p-2.5 flex flex-col justify-between transition-colors ${
            batLow
              ? 'bg-red-50 border-red-500 dark:bg-red-950/60 dark:border-red-500'
              : 'bg-white border-slate-200 dark:bg-[#0F172A] dark:border-slate-800'
          }`}
        >
          <div className="flex items-center justify-between gap-1">
            <span className="text-[11px] font-semibold text-slate-700 dark:text-slate-200 truncate">
              {t.batteryTitle}
            </span>
            <BatteryCharging
              className={`w-4 h-4 shrink-0 ${
                batLow ? 'text-red-600 dark:text-red-400' : 'text-emerald-600 dark:text-emerald-400'
              }`}
            />
          </div>
          <div dir="ltr" className="my-0.5 flex items-baseline justify-center gap-1">
            <span
              className={`font-mono-num text-2xl sm:text-3xl font-bold ${
                batLow
                  ? 'text-red-600 dark:text-red-400'
                  : 'text-emerald-600 dark:text-emerald-400'
              }`}
            >
              {bat != null ? bat.toFixed(1) : '—'}
            </span>
            <span className="text-xs font-mono-num text-slate-500 dark:text-slate-400">V</span>
          </div>
          <div className="h-1.5 w-full rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
            <div
              className={`h-full rounded-full transition-all ${
                batLow ? 'bg-red-600 dark:bg-red-500' : 'bg-emerald-600 dark:bg-emerald-400'
              }`}
              style={{ width: `${batPct}%` }}
            />
          </div>
          <div
            className={`text-[10px] font-medium flex items-center gap-1 ${
              batLow ? 'text-red-600 dark:text-red-300' : 'text-slate-500 dark:text-slate-400'
            }`}
          >
            {batLow && <AlertTriangle className="w-3 h-3 shrink-0" />}
            <span className="truncate">{batLow ? t.batteryLowWarn : t.batteryNormal}</span>
          </div>
        </div>

        {/* Manifold Pressure (MAP) Box */}
        <div
          className={`rounded-xl border p-2.5 flex flex-col justify-between transition-colors ${
            mapLow
              ? 'bg-red-50 border-red-500 dark:bg-red-950/60 dark:border-red-500'
              : 'bg-white border-slate-200 dark:bg-[#0F172A] dark:border-slate-800'
          }`}
        >
          <div className="flex items-center justify-between gap-1">
            <span className="text-[11px] font-semibold text-slate-700 dark:text-slate-200 truncate">
              {t.mapTitle}
            </span>
            <Gauge
              className={`w-4 h-4 shrink-0 ${
                mapLow ? 'text-red-600 dark:text-red-400' : 'text-cyan-600 dark:text-cyan-400'
              }`}
            />
          </div>
          <div dir="ltr" className="my-0.5 flex items-baseline justify-center gap-1">
            <span
              className={`font-mono-num text-2xl sm:text-3xl font-bold ${
                mapLow ? 'text-red-600 dark:text-red-400' : 'text-slate-900 dark:text-slate-100'
              }`}
            >
              {map != null ? Math.round(map) : '—'}
            </span>
            <span className="text-xs font-mono-num text-slate-500 dark:text-slate-400">kPa</span>
          </div>
          <div className="h-1.5 w-full rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
            <div
              className={`h-full rounded-full transition-all ${
                mapLow ? 'bg-red-600 dark:bg-red-500' : 'bg-cyan-600 dark:bg-cyan-400'
              }`}
              style={{ width: `${mapPct}%` }}
            />
          </div>
          <div
            className={`text-[10px] font-medium flex items-center gap-1 ${
              mapLow ? 'text-red-600 dark:text-red-300' : 'text-slate-500 dark:text-slate-400'
            }`}
          >
            {mapLow && <AlertTriangle className="w-3 h-3 shrink-0" />}
            <span className="truncate">{mapLow ? t.mapLowWarn : t.mapNormal}</span>
          </div>
        </div>

        {/* Intake Air Temperature Box */}
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F172A] p-2.5 flex flex-col justify-between">
          <div className="flex items-center justify-between gap-1">
            <span className="text-[11px] font-semibold text-slate-700 dark:text-slate-200 truncate">
              {t.airTitle}
            </span>
            <Wind className="w-4 h-4 text-sky-600 dark:text-sky-400 shrink-0" />
          </div>
          <div dir="ltr" className="my-0.5 flex items-baseline justify-center gap-1">
            <span className="font-mono-num text-2xl sm:text-3xl font-bold text-slate-900 dark:text-slate-100">
              {air != null ? Math.round(air) : '—'}
            </span>
            <span className="text-xs font-mono-num text-slate-500 dark:text-slate-400">°C</span>
          </div>
          <div className="h-1.5 w-full rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
            <div
              className="h-full rounded-full bg-sky-600 dark:bg-sky-400 transition-all"
              style={{ width: `${airPct}%` }}
            />
          </div>
        </div>

        {/* Throttle Position Box */}
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F172A] p-2.5 flex flex-col justify-between">
          <div className="flex items-center justify-between gap-1">
            <span className="text-[11px] font-semibold text-slate-700 dark:text-slate-200 truncate">
              {t.throttleTitle}
            </span>
            <SlidersHorizontal className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
          </div>
          <div dir="ltr" className="my-0.5 flex items-baseline justify-center gap-1">
            <span className="font-mono-num text-2xl sm:text-3xl font-bold text-slate-900 dark:text-slate-100">
              {thr != null ? thr.toFixed(1) : '—'}
            </span>
            <span className="text-xs font-mono-num text-slate-500 dark:text-slate-400">%</span>
          </div>
          <div className="h-1.5 w-full rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
            <div
              className="h-full rounded-full bg-amber-500 dark:bg-amber-400 transition-all"
              style={{ width: `${thrPct}%` }}
            />
          </div>
        </div>
      </div>

      {/* Optional Additional Readings enabled in Settings */}
      {visibleExtras.length > 0 && (
        <div className="grid grid-cols-2 gap-1.5 shrink-0">
          {visibleExtras.map((id) => {
            const meta = t.extras[id];
            const item = extraValues[id];
            return (
              <div
                key={id}
                className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0B1220] px-2.5 py-1.5 flex items-center justify-between gap-2"
              >
                <span className="text-[11px] font-medium text-slate-600 dark:text-slate-300 truncate">
                  {meta.label}
                </span>
                <div dir="ltr" className="font-mono-num text-xs font-bold text-slate-900 dark:text-slate-100 shrink-0">
                  {item.val}{' '}
                  <span className="text-[10px] font-normal text-slate-500 dark:text-slate-400">
                    {item.unit}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
