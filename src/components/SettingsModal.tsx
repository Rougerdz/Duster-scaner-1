import { useState } from 'react';
import {
  Bluetooth,
  Check,
  Copy,
  Gauge,
  Palette,
  RefreshCw,
  RotateCcw,
  Terminal,
  Trash2,
  Volume2,
  Wifi,
  X,
} from 'lucide-react';
import type { Translations } from '../i18n';
import {
  CAR_COLORS,
  DEFAULT_GEAR_RATIOS,
  type AppSettings,
  type ConnectionMode,
  type ExtraMetricId,
  type Language,
  type LogEntry,
  type SimScenario,
  type ThemeMode,
  type WarningSoundId,
} from '../types';
import { playWarningSound } from '../utils/audioAlerts';

type SettingsTab = 'connection' | 'appearance' | 'alerts' | 'calibration' | 'debug';

interface SettingsModalProps {
  open: boolean;
  onClose: () => void;
  settings: AppSettings;
  onUpdateSettings: (patch: Partial<AppSettings>) => void;
  onResetDefaults: () => void;
  onApplyConnection: (mode: ConnectionMode, host: string, port: number) => Promise<void>;
  onReconnect: () => Promise<void>;
  onConnectBluetooth: () => Promise<void>;
  onDisconnectBluetooth: () => void;
  btConnected: boolean;
  btMessage: string | null;
  logs: LogEntry[];
  onClearLogs: () => void;
  simScenario: SimScenario;
  onSetSimScenario: (s: SimScenario) => Promise<void>;
  currentSpeed: number;
  currentRpm: number;
  t: Translations;
}

const ALL_EXTRA_METRICS: ExtraMetricId[] = ['torque', 'fuel', 'load', 'oil', 'ac', 'o2', 'atm'];

export function SettingsModal({
  open,
  onClose,
  settings,
  onUpdateSettings,
  onResetDefaults,
  onApplyConnection,
  onReconnect,
  onConnectBluetooth,
  onDisconnectBluetooth,
  btConnected,
  btMessage,
  logs,
  onClearLogs,
  simScenario,
  onSetSimScenario,
  currentSpeed,
  currentRpm,
  t,
}: SettingsModalProps) {
  const [tab, setTab] = useState<SettingsTab>('connection');
  const [hostDraft, setHostDraft] = useState(settings.wifiHost);
  const [portDraft, setPortDraft] = useState(String(settings.wifiPort));
  const [modeDraft, setModeDraft] = useState<ConnectionMode>(settings.connectionMode);
  const [savingConn, setSavingConn] = useState(false);
  const [copiedLog, setCopiedLog] = useState(false);

  if (!open) return null;

  const toggleExtra = (id: ExtraMetricId) => {
    const exists = settings.visibleExtras.includes(id);
    const next = exists
      ? settings.visibleExtras.filter((x) => x !== id)
      : [...settings.visibleExtras, id];
    onUpdateSettings({ visibleExtras: next });
  };

  const handleSaveConn = async () => {
    setSavingConn(true);
    try {
      const p = Math.max(1, Math.min(65535, Number(portDraft) || 35000));
      await onApplyConnection(modeDraft, hostDraft.trim() || '192.168.0.10', p);
    } finally {
      setSavingConn(false);
    }
  };

  const handleCopyLogs = async () => {
    const txt = logs.map((l) => `[${l.ts}] [${l.level.toUpperCase()}] ${l.msg}`).join('\n');
    try {
      await navigator.clipboard.writeText(txt);
      setCopiedLog(true);
      setTimeout(() => setCopiedLog(false), 1800);
    } catch {
      // ignore clipboard restrictions
    }
  };

  const learnGearRatio = (gearIdx: number) => {
    if (currentSpeed < 5 || currentRpm < 500) return;
    const ratio = Number(((currentSpeed / currentRpm) * 1000).toFixed(1));
    const next = [...settings.gearRatios] as [number, number, number, number, number];
    next[gearIdx] = Math.max(3, Math.min(50, ratio));
    onUpdateSettings({ gearRatios: next });
  };

  const tabs: { id: SettingsTab; label: string; icon: typeof Wifi }[] = [
    { id: 'connection', label: t.settingsTabs.connection, icon: Wifi },
    { id: 'appearance', label: t.settingsTabs.appearance, icon: Palette },
    { id: 'alerts', label: t.settingsTabs.alerts, icon: Volume2 },
    { id: 'calibration', label: t.settingsTabs.calibration, icon: Gauge },
    { id: 'debug', label: t.settingsTabs.debug, icon: Terminal },
  ];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 backdrop-blur-xs p-3 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label={t.settings}
    >
      <div className="w-full max-w-3xl max-h-[90vh] flex flex-col rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0F172A] text-slate-900 dark:text-slate-100 shadow-2xl overflow-hidden">
        {/* Modal Header */}
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-200 dark:border-slate-800">
          <div className="flex items-center gap-3">
            <img
              src="/assets/aistudio/1000063947_092c0818.jpg"
              alt={t.appName}
              className="w-8 h-8 rounded-lg object-cover border border-slate-300 dark:border-slate-700"
            />
            <h2 className="text-base font-bold">{t.settings}</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            aria-label={t.saveClose}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Navigation Tabs */}
        <div className="flex items-center gap-1 px-4 py-2 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0B1220] overflow-x-auto">
          {tabs.map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'bg-cyan-600 text-white'
                    : 'text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-800'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          {tab === 'connection' && (
            <div className="space-y-5">
              <div>
                <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-2">
                  {t.connModeLabel}
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  {(
                    [
                      ['auto', t.connAuto],
                      ['wifi', t.connWifi],
                      ['bluetooth', t.connBluetooth],
                    ] as [ConnectionMode, string][]
                  ).map(([val, label]) => (
                    <button
                      key={val}
                      type="button"
                      onClick={() => setModeDraft(val)}
                      className={`px-3 py-2.5 rounded-xl border text-xs font-semibold text-start transition-colors cursor-pointer ${
                        modeDraft === val
                          ? 'border-cyan-500 bg-cyan-50 dark:bg-cyan-950/40 text-cyan-700 dark:text-cyan-300'
                          : 'border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/60'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
                    {t.wifiHostLabel}
                  </label>
                  <input
                    dir="ltr"
                    type="text"
                    value={hostDraft}
                    onChange={(e) => setHostDraft(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm font-mono-num focus:outline-none focus:ring-2 focus:ring-cyan-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
                    {t.wifiPortLabel}
                  </label>
                  <input
                    dir="ltr"
                    type="number"
                    value={portDraft}
                    onChange={(e) => setPortDraft(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm font-mono-num focus:outline-none focus:ring-2 focus:ring-cyan-500"
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => void handleSaveConn()}
                  disabled={savingConn}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-semibold cursor-pointer disabled:opacity-60"
                >
                  <Check className="w-4 h-4" />
                  <span>{t.applyConnect}</span>
                </button>
                <button
                  type="button"
                  onClick={() => void onReconnect()}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-semibold cursor-pointer"
                >
                  <RefreshCw className="w-4 h-4" />
                  <span>{t.reconnect}</span>
                </button>
              </div>

              <div className="border-t border-slate-200 dark:border-slate-800 pt-4 space-y-2.5">
                <div className="flex flex-wrap items-center gap-3">
                  {!btConnected ? (
                    <button
                      type="button"
                      onClick={() => void onConnectBluetooth()}
                      className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-blue-500/40 bg-blue-50 dark:bg-blue-950/30 text-blue-700 dark:text-blue-300 text-xs font-semibold hover:bg-blue-100 dark:hover:bg-blue-900/40 cursor-pointer"
                    >
                      <Bluetooth className="w-4 h-4" />
                      <span>{t.btConnectBtn}</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={onDisconnectBluetooth}
                      className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-red-500/40 bg-red-50 dark:bg-red-950/30 text-red-700 dark:text-red-300 text-xs font-semibold cursor-pointer"
                    >
                      <Bluetooth className="w-4 h-4" />
                      <span>{t.btDisconnectBtn}</span>
                    </button>
                  )}
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {btMessage || t.btUnsupported}
                </p>
              </div>
            </div>
          )}

          {tab === 'appearance' && (
            <div className="space-y-5">
              {/* Language */}
              <div>
                <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-2">
                  {t.languageLabel}
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {(
                    [
                      ['ar', 'العربية'],
                      ['fr', 'Français'],
                      ['en', 'English'],
                    ] as [Language, string][]
                  ).map(([lang, label]) => (
                    <button
                      key={lang}
                      type="button"
                      onClick={() => onUpdateSettings({ language: lang })}
                      className={`px-3 py-2 rounded-xl border text-xs font-semibold cursor-pointer ${
                        settings.language === lang
                          ? 'border-cyan-500 bg-cyan-50 dark:bg-cyan-950/40 text-cyan-700 dark:text-cyan-300'
                          : 'border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/60'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Theme */}
              <div>
                <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-2">
                  {t.themeLabel}
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {(
                    [
                      ['light', t.themeLight],
                      ['dark', t.themeDark],
                      ['auto', t.themeAuto],
                    ] as [ThemeMode, string][]
                  ).map(([theme, label]) => (
                    <button
                      key={theme}
                      type="button"
                      onClick={() => onUpdateSettings({ theme })}
                      className={`px-3 py-2 rounded-xl border text-xs font-semibold cursor-pointer ${
                        settings.theme === theme
                          ? 'border-cyan-500 bg-cyan-50 dark:bg-cyan-950/40 text-cyan-700 dark:text-cyan-300'
                          : 'border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/60'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Car Color */}
              <div>
                <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-2">
                  {t.carColorLabel}
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {CAR_COLORS.map((c) => {
                    const active = settings.carColor === c.id;
                    return (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => onUpdateSettings({ carColor: c.id })}
                        className={`flex items-center gap-2.5 px-3 py-2 rounded-xl border text-xs font-semibold cursor-pointer ${
                          active
                            ? 'border-cyan-500 bg-cyan-50 dark:bg-cyan-950/40 text-cyan-700 dark:text-cyan-300'
                            : 'border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/60'
                        }`}
                      >
                        <span
                          className="w-5 h-5 rounded-full border border-slate-400/60 shrink-0"
                          style={{ backgroundColor: c.swatch }}
                        />
                        <span className="truncate">{t.carColors[c.id]}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Extra Dashboard Readings */}
              <div>
                <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-2">
                  {t.visibleReadingsLabel}
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {ALL_EXTRA_METRICS.map((id) => {
                    const checked = settings.visibleExtras.includes(id);
                    return (
                      <label
                        key={id}
                        className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-800 cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800/50"
                      >
                        <div>
                          <div className="text-xs font-semibold">{t.extras[id].label}</div>
                          <div className="text-[11px] text-slate-500 dark:text-slate-400">
                            {t.extras[id].hint}
                          </div>
                        </div>
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleExtra(id)}
                          className="w-4 h-4 accent-cyan-600 cursor-pointer"
                        />
                      </label>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {tab === 'alerts' && (
            <div className="space-y-5">
              <div>
                <div className="text-xs font-semibold text-slate-500 dark:text-slate-400 mb-2">
                  {t.tempThresholdsLabel}
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-xs font-medium mb-1">{t.fanOnLabel}</label>
                    <input
                      dir="ltr"
                      type="number"
                      min={70}
                      max={115}
                      value={settings.fanOnTemp}
                      onChange={(e) =>
                        onUpdateSettings({ fanOnTemp: Number(e.target.value) || 99 })
                      }
                      className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm font-mono-num"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium mb-1">{t.fanOffLabel}</label>
                    <input
                      dir="ltr"
                      type="number"
                      min={65}
                      max={110}
                      value={settings.fanOffTemp}
                      onChange={(e) =>
                        onUpdateSettings({ fanOffTemp: Number(e.target.value) || 95 })
                      }
                      className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm font-mono-num"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium mb-1">{t.coolWarnLabel}</label>
                    <input
                      dir="ltr"
                      type="number"
                      min={85}
                      max={120}
                      value={settings.coolWarnTemp}
                      onChange={(e) =>
                        onUpdateSettings({ coolWarnTemp: Number(e.target.value) || 104 })
                      }
                      className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm font-mono-num"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-3">
                  <div>
                    <label className="block text-xs font-medium mb-1">{t.batMinLabel}</label>
                    <input
                      dir="ltr"
                      type="number"
                      step="0.1"
                      min={10}
                      max={14}
                      value={settings.batMinVoltage}
                      onChange={(e) =>
                        onUpdateSettings({ batMinVoltage: Number(e.target.value) || 12.2 })
                      }
                      className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm font-mono-num"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium mb-1">{t.mapMinLabel}</label>
                    <input
                      dir="ltr"
                      type="number"
                      min={5}
                      max={60}
                      value={settings.mapMinKpa}
                      onChange={(e) =>
                        onUpdateSettings({ mapMinKpa: Number(e.target.value) || 22 })
                      }
                      className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm font-mono-num"
                    />
                  </div>
                </div>
              </div>

              {/* 4 Custom Audio Warning Sounds */}
              <div className="border-t border-slate-200 dark:border-slate-800 pt-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                    {t.soundSectionLabel}
                  </span>
                  <label className="inline-flex items-center gap-2 text-xs font-semibold cursor-pointer">
                    <input
                      type="checkbox"
                      checked={settings.soundEnabled}
                      onChange={(e) => onUpdateSettings({ soundEnabled: e.target.checked })}
                      className="w-4 h-4 accent-cyan-600"
                    />
                    <span>{t.soundEnableLabel}</span>
                  </label>
                </div>

                <div className="flex items-center gap-3">
                  <span className="text-xs text-slate-500 dark:text-slate-400 shrink-0">
                    {t.soundVolumeLabel}
                  </span>
                  <input
                    type="range"
                    min={0.1}
                    max={1}
                    step={0.05}
                    value={settings.soundVolume}
                    onChange={(e) => onUpdateSettings({ soundVolume: Number(e.target.value) })}
                    className="flex-1 accent-cyan-600 cursor-pointer"
                  />
                  <span dir="ltr" className="font-mono-num text-xs w-10 text-end">
                    {Math.round(settings.soundVolume * 100)}%
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {([1, 2, 3, 4] as WarningSoundId[]).map((sid, idx) => {
                    const active = settings.soundId === sid;
                    return (
                      <div
                        key={sid}
                        className={`flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl border ${
                          active
                            ? 'border-cyan-500 bg-cyan-50 dark:bg-cyan-950/40'
                            : 'border-slate-200 dark:border-slate-800'
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => {
                            onUpdateSettings({ soundId: sid });
                            playWarningSound(sid, settings.soundVolume);
                          }}
                          className="flex-1 text-start text-xs font-semibold cursor-pointer"
                        >
                          {idx + 1}. {t.soundNames[idx]}
                        </button>
                        <button
                          type="button"
                          onClick={() => playWarningSound(sid, settings.soundVolume)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-200/80 dark:bg-slate-800 hover:bg-cyan-600 hover:text-white text-[11px] font-semibold transition-colors cursor-pointer"
                        >
                          <Volume2 className="w-3 h-3" />
                          <span>{t.soundTest}</span>
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Simulation Alert Tester */}
              <div className="border-t border-slate-200 dark:border-slate-800 pt-4">
                <div className="text-xs font-semibold text-slate-500 dark:text-slate-400 mb-2">
                  {t.simTestSection}
                </div>
                <div className="flex flex-wrap gap-2">
                  {(['normal', 'overheat', 'low_bat', 'low_map', 'overspeed'] as SimScenario[]).map(
                    (sc) => (
                      <button
                        key={sc}
                        type="button"
                        onClick={() => void onSetSimScenario(sc)}
                        className={`px-3 py-1.5 rounded-lg border text-xs font-semibold cursor-pointer ${
                          simScenario === sc
                            ? 'border-amber-500 bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300'
                            : 'border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800'
                        }`}
                      >
                        {t.simScenarios[sc]}
                      </button>
                    ),
                  )}
                </div>
              </div>
            </div>
          )}

          {tab === 'calibration' && (
            <div className="space-y-5">
              {/* Overspeed Alert */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                    {t.speedAlertSection}
                  </span>
                  <label className="inline-flex items-center gap-2 text-xs font-semibold cursor-pointer">
                    <input
                      type="checkbox"
                      checked={settings.speedAlertEnabled}
                      onChange={(e) => onUpdateSettings({ speedAlertEnabled: e.target.checked })}
                      className="w-4 h-4 accent-cyan-600"
                    />
                    <span>{t.speedAlertEnable}</span>
                  </label>
                </div>
                <div className="flex items-center gap-3">
                  <label className="text-xs font-medium shrink-0">{t.speedLimitInput}</label>
                  <input
                    type="range"
                    min={30}
                    max={180}
                    step={5}
                    value={settings.speedLimitKmh}
                    onChange={(e) => onUpdateSettings({ speedLimitKmh: Number(e.target.value) })}
                    className="flex-1 accent-cyan-600 cursor-pointer"
                  />
                  <input
                    dir="ltr"
                    type="number"
                    min={30}
                    max={220}
                    value={settings.speedLimitKmh}
                    onChange={(e) =>
                      onUpdateSettings({ speedLimitKmh: Number(e.target.value) || 120 })
                    }
                    className="w-20 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1.5 text-sm font-mono-num text-center"
                  />
                </div>
              </div>

              {/* Gear Ratio Calibration */}
              <div className="border-t border-slate-200 dark:border-slate-800 pt-4 space-y-3">
                <div>
                  <div className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                    {t.gearCalSection}
                  </div>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                    {t.gearCalHint}
                  </p>
                </div>

                <div className="space-y-2">
                  {settings.gearRatios.map((ratio, idx) => (
                    <div
                      key={idx}
                      className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 dark:border-slate-800 px-3 py-2"
                    >
                      <span className="text-xs font-semibold w-20">{t.gearLabel(idx + 1)}</span>
                      <input
                        dir="ltr"
                        type="number"
                        step="0.1"
                        min={3}
                        max={50}
                        value={ratio}
                        onChange={(e) => {
                          const next = [...settings.gearRatios] as [
                            number,
                            number,
                            number,
                            number,
                            number,
                          ];
                          next[idx] = Number(e.target.value) || DEFAULT_GEAR_RATIOS[idx];
                          onUpdateSettings({ gearRatios: next });
                        }}
                        className="w-24 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1 text-sm font-mono-num text-center"
                      />
                      <button
                        type="button"
                        disabled={currentSpeed < 5 || currentRpm < 500}
                        onClick={() => learnGearRatio(idx)}
                        className="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-[11px] font-semibold hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40 cursor-pointer"
                      >
                        {t.gearLearnCurrent}
                      </button>
                    </div>
                  ))}
                </div>

                <button
                  type="button"
                  onClick={() => onUpdateSettings({ gearRatios: [...DEFAULT_GEAR_RATIOS] })}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-semibold hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>{t.gearResetDefault}</span>
                </button>
              </div>
            </div>
          )}

          {tab === 'debug' && (
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div className="text-xs font-mono-num text-slate-500 dark:text-slate-400">
                  {logs.length} events
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => void handleCopyLogs()}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-semibold hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                  >
                    {copiedLog ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{t.debugCopy}</span>
                  </button>
                  <button
                    type="button"
                    onClick={onClearLogs}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-semibold hover:bg-red-50 dark:hover:bg-red-950/30 hover:text-red-600 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>{t.debugClear}</span>
                  </button>
                </div>
              </div>

              <div
                dir="ltr"
                className="h-72 overflow-y-auto rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-950 text-slate-200 p-3 font-mono-num text-[11px] leading-relaxed space-y-1"
              >
                {logs.length === 0 ? (
                  <div className="text-slate-500">{t.debugEmpty}</div>
                ) : (
                  logs.map((entry) => (
                    <div key={entry.id} className="flex gap-2">
                      <span className="text-slate-500 shrink-0">
                        {entry.ts.slice(11, 19)}
                      </span>
                      <span
                        className={`shrink-0 font-bold uppercase ${
                          entry.level === 'error'
                            ? 'text-red-400'
                            : entry.level === 'warn'
                              ? 'text-amber-400'
                              : entry.level === 'elm'
                                ? 'text-cyan-400'
                                : 'text-emerald-400'
                        }`}
                      >
                        [{entry.level}]
                      </span>
                      <span className="break-all text-slate-200">{entry.msg}</span>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between gap-3 px-5 py-3 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0B1220]">
          <button
            type="button"
            onClick={onResetDefaults}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold text-slate-600 dark:text-slate-400 hover:text-red-600 dark:hover:text-red-400 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>{t.resetAll}</span>
          </button>
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-semibold cursor-pointer"
          >
            {t.saveClose}
          </button>
        </div>
      </div>
    </div>
  );
}
