import { SearchCode, Wrench } from 'lucide-react';
import type { Translations } from '../i18n';
import type { TelemetryData } from '../types';

interface ScanViewProps {
  data: TelemetryData;
  codes: { stored: string; pending: string } | null;
  scanning: boolean;
  onReadCodes: () => void;
  t: Translations;
}

export function ScanView({ data, codes, scanning, onReadCodes, t }: ScanViewProps) {
  const formatCodeResult = (raw: string | undefined) => {
    if (!raw || raw === 'NONE') return t.scanNoCodes;
    if (raw === 'UNABLE_TO_READ') return t.scanReadError;
    return raw;
  };

  return (
    <div className="w-full max-w-[1380px] mx-auto px-4 py-4 flex flex-col gap-4">
      <div className="rounded-xl border border-cyan-500/30 bg-cyan-50/70 dark:bg-cyan-950/25 px-4 py-2.5 flex items-center gap-2.5 text-xs font-medium text-cyan-800 dark:text-cyan-200">
        <Wrench className="w-4 h-4 shrink-0" />
        <span>{t.scanProBanner}</span>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* DTC Scanner Panel */}
        <div className="lg:col-span-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F172A] p-4 flex flex-col gap-4">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
              {t.navScan}
            </h2>
            <button
              type="button"
              onClick={onReadCodes}
              disabled={scanning}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold bg-cyan-600 hover:bg-cyan-500 disabled:opacity-60 text-white transition-colors cursor-pointer whitespace-nowrap"
            >
              <SearchCode className="w-4 h-4" />
              <span>{scanning ? t.scanReading : t.scanReadCodes}</span>
            </button>
          </div>

          <div className="flex flex-col gap-3">
            <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0B1220] p-3">
              <div className="text-xs font-semibold text-cyan-700 dark:text-cyan-400 mb-1">
                {t.scanStored}
              </div>
              <div dir="ltr" className="font-mono-num text-sm text-slate-800 dark:text-slate-200">
                {scanning ? t.scanReading : codes ? formatCodeResult(codes.stored) : '—'}
              </div>
            </div>

            <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0B1220] p-3">
              <div className="text-xs font-semibold text-amber-700 dark:text-amber-400 mb-1">
                {t.scanPending}
              </div>
              <div dir="ltr" className="font-mono-num text-sm text-slate-800 dark:text-slate-200">
                {scanning ? t.scanReading : codes ? formatCodeResult(codes.pending) : '—'}
              </div>
            </div>
          </div>
        </div>

        {/* All Live ECU PIDs Table */}
        <div className="lg:col-span-8 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F172A] p-4 overflow-x-auto">
          <table className="w-full text-sm border-collapse">
            <tbody>
              {Object.entries(t.pidNames).map(([key, [label, unit]]) => {
                const rawVal = data[key as keyof TelemetryData];
                const formatted =
                  rawVal == null ? '—' : String(Number(rawVal.toFixed(key.startsWith('o2') ? 3 : 2)));
                return (
                  <tr
                    key={key}
                    className="border-b border-slate-100 dark:border-slate-800/80 last:border-0"
                  >
                    <td className="py-2 px-2 font-medium text-slate-700 dark:text-slate-300">
                      {label}
                    </td>
                    <td
                      dir="ltr"
                      className="py-2 px-2 text-end font-mono-num font-bold text-slate-900 dark:text-slate-100"
                    >
                      {formatted}{' '}
                      <span className="text-xs font-normal text-slate-500 dark:text-slate-400">
                        {unit}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
