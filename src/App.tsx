import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Bluetooth,
  Clock,
  Monitor,
  Moon,
  Settings,
  Sun,
  VolumeX,
  Wifi,
  Wrench,
} from 'lucide-react';
import { CoolantFanCard } from './components/CoolantFanCard';
import { RoadCarCanvas } from './components/RoadCarCanvas';
import { RpmGaugeCanvas } from './components/RpmGaugeCanvas';
import { ScanView } from './components/ScanView';
import { SensorGrid } from './components/SensorGrid';
import { SettingsModal } from './components/SettingsModal';
import { I18N } from './i18n';
import {
  DEFAULT_SETTINGS,
  type AppSettings,
  type ConnectionMode,
  type ElmStatus,
  type LogEntry,
  type SimScenario,
  type TelemetryData,
  type ThemeMode,
} from './types';
import { playWarningSound } from './utils/audioAlerts';

const STORAGE_KEY = 'duster_obd_scan_settings_v1';

function loadSettings(): AppSettings {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    const parsed = JSON.parse(raw) as Partial<AppSettings>;
    return {
      ...DEFAULT_SETTINGS,
      ...parsed,
      gearRatios:
        Array.isArray(parsed.gearRatios) && parsed.gearRatios.length === 5
          ? (parsed.gearRatios as [number, number, number, number, number])
          : DEFAULT_SETTINGS.gearRatios,
      visibleExtras: Array.isArray(parsed.visibleExtras)
        ? parsed.visibleExtras
        : DEFAULT_SETTINGS.visibleExtras,
    };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function App() {
  const [settings, setSettings] = useState<AppSettings>(loadSettings);
  const [view, setView] = useState<'drive' | 'scan'>('drive');
  const [settingsOpen, setSettingsOpen] = useState(false);

  const [data, setData] = useState<TelemetryData>({});
  const [status, setStatus] = useState<ElmStatus>({
    code: 'connecting',
    detail: `${settings.wifiHost}:${settings.wifiPort}`,
    mode: settings.connectionMode,
  });
  const [codes, setCodes] = useState<{ stored: string; pending: string } | null>(null);
  const [scanning, setScanning] = useState(false);
  const [logs, setLogs] = useState<LogEntry[]>([]);
  const [simScenario, setSimScenario] = useState<SimScenario>('normal');

  // System dark mode detection for 'auto' theme
  const [systemDark, setSystemDark] = useState<boolean>(() =>
    typeof window !== 'undefined' && window.matchMedia
      ? window.matchMedia('(prefers-color-scheme: dark)').matches
      : true,
  );

  // Real-time Date & Clock
  const [now, setNow] = useState<Date>(() => new Date());

  // Hysteresis state for radiator fan (ON >= 99, OFF <= 95)
  const [fanRunning, setFanRunning] = useState(false);
  const fanPrevRef = useRef(false);

  // Audio alert cooldown & 30s mute
  const lastAudioAtRef = useRef(0);
  const [mutedUntil, setMutedUntil] = useState(0);

  // Optional browser Web Serial / Bluetooth state
  const [btConnected, setBtConnected] = useState(false);
  const [btMessage, setBtMessage] = useState<string | null>(null);
  const btPortRef = useRef<{ close?: () => Promise<void> } | null>(null);
  const clientLogSeqRef = useRef(100000);

  const appendClientLog = useCallback((level: LogEntry['level'], msg: string) => {
    setLogs((prev) => [
      ...prev.slice(-149),
      {
        id: clientLogSeqRef.current++,
        ts: new Date().toISOString(),
        level,
        msg,
      },
    ]);
  }, []);

  // Persist settings
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
    } catch {
      // ignore storage errors
    }
  }, [settings]);

  // Language & direction on <html>
  useEffect(() => {
    document.documentElement.lang = settings.language;
    document.documentElement.dir = settings.language === 'ar' ? 'rtl' : 'ltr';
  }, [settings.language]);

  // Media query listener for Auto theme
  useEffect(() => {
    if (!window.matchMedia) return;
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const handler = (e: MediaQueryListEvent) => setSystemDark(e.matches);
    mq.addEventListener('change', handler);
    return () => mq.removeEventListener('change', handler);
  }, []);

  const isDark =
    settings.theme === 'dark' || (settings.theme === 'auto' && systemDark);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', isDark);
  }, [isDark]);

  // Live clock tick (1s)
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(id);
  }, []);

  // Sync initial server config once
  useEffect(() => {
    fetch('/api/config')
      .then((r) => r.json())
      .then((cfg: { simScenario?: SimScenario }) => {
        if (cfg.simScenario) setSimScenario(cfg.simScenario);
      })
      .catch(() => {});
  }, []);

  // Subscribe to SSE telemetry, status, codes, and server debug logs
  useEffect(() => {
    const es = new EventSource('/api/stream');

    es.addEventListener('status', (e) => {
      try {
        const s = JSON.parse((e as MessageEvent).data) as ElmStatus;
        setStatus(s);
      } catch {
        // ignore malformed event
      }
    });

    es.addEventListener('data', (e) => {
      try {
        const d = JSON.parse((e as MessageEvent).data) as TelemetryData;
        setData((prev) => ({ ...prev, ...d }));
      } catch {
        // ignore
      }
    });

    es.addEventListener('codes', (e) => {
      try {
        const c = JSON.parse((e as MessageEvent).data) as { stored: string; pending: string };
        setCodes(c);
        setScanning(false);
      } catch {
        // ignore
      }
    });

    es.addEventListener('log', (e) => {
      try {
        const entry = JSON.parse((e as MessageEvent).data) as LogEntry;
        setLogs((prev) => {
          if (prev.some((x) => x.id === entry.id)) return prev;
          return [...prev.slice(-149), entry];
        });
      } catch {
        // ignore
      }
    });

    return () => es.close();
  }, []);

  const t = I18N[settings.language];

  // Radiator fan hysteresis logic
  useEffect(() => {
    const cool = data.cool;
    if (cool == null || !Number.isFinite(cool)) return;
    setFanRunning((prev) => {
      let next = prev;
      if (cool >= settings.fanOnTemp) next = true;
      else if (cool <= settings.fanOffTemp) next = false;

      if (next !== fanPrevRef.current) {
        fanPrevRef.current = next;
        appendClientLog(
          'info',
          `Radiator fan ${next ? 'STARTED' : 'STOPPED'} at ${cool.toFixed(1)}°C (ON≥${settings.fanOnTemp}°C, OFF≤${settings.fanOffTemp}°C)`,
        );
      }
      return next;
    });
  }, [data.cool, settings.fanOnTemp, settings.fanOffTemp, appendClientLog]);

  // Active safety alerts evaluation
  const activeAlerts = useMemo(() => {
    const list: string[] = [];
    const cool = data.cool;
    const bat = data.bat;
    const map = data.map;
    const rpm = data.rpm ?? 0;
    const spd = data.speed ?? 0;

    if (cool != null && cool > settings.coolWarnTemp) {
      list.push(t.alertOverheat(cool, settings.coolWarnTemp));
    }
    if (bat != null && bat < settings.batMinVoltage) {
      list.push(t.alertBattery(bat, settings.batMinVoltage));
    }
    if (map != null && map < settings.mapMinKpa && (rpm > 300 || map < settings.mapMinKpa)) {
      list.push(t.alertMap(map, settings.mapMinKpa));
    }
    if (settings.speedAlertEnabled && spd > settings.speedLimitKmh) {
      list.push(t.alertOverspeed(spd, settings.speedLimitKmh));
    }
    return list;
  }, [data, settings, t]);

  const speedAlertActive =
    settings.speedAlertEnabled && (data.speed ?? 0) > settings.speedLimitKmh;

  // Audio warning dispatch with cooldown
  useEffect(() => {
    if (activeAlerts.length === 0 || !settings.soundEnabled) return;
    const nowMs = Date.now();
    if (nowMs < mutedUntil) return;
    if (nowMs - lastAudioAtRef.current < 4000) return;

    lastAudioAtRef.current = nowMs;
    playWarningSound(settings.soundId, settings.soundVolume);
    appendClientLog('warn', `Audio alert #${settings.soundId}: ${activeAlerts[0]}`);
  }, [activeAlerts, settings.soundEnabled, settings.soundId, settings.soundVolume, mutedUntil, appendClientLog]);

  const updateSettings = (patch: Partial<AppSettings>) => {
    setSettings((prev) => ({ ...prev, ...patch }));
  };

  const handleApplyConnection = async (mode: ConnectionMode, wifiHost: string, wifiPort: number) => {
    updateSettings({ connectionMode: mode, wifiHost, wifiPort });
    await fetch('/api/config', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ mode, wifiHost, wifiPort }),
    });
  };

  const handleReconnect = async () => {
    await fetch('/api/reconnect', { method: 'POST' });
  };

  const handleReadCodes = () => {
    setScanning(true);
    fetch('/api/codes', { method: 'POST' }).catch(() => setScanning(false));
  };

  const handleSetSimScenario = async (scenario: SimScenario) => {
    setSimScenario(scenario);
    await fetch('/api/sim-scenario', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ scenario }),
    });
  };

  const handleConnectBluetooth = async () => {
    const nav = navigator as unknown as {
      serial?: { requestPort: () => Promise<{ open: (opts: { baudRate: number }) => Promise<void>; close: () => Promise<void> }> };
    };
    if (!nav.serial) {
      setBtMessage(t.btUnsupported);
      appendClientLog('warn', 'Web Serial/Bluetooth API not available in current browser context');
      return;
    }
    try {
      const port = await nav.serial.requestPort();
      await port.open({ baudRate: 38400 });
      btPortRef.current = port;
      setBtConnected(true);
      setBtMessage(t.statusMap.bluetooth_connected);
      appendClientLog('elm', 'Bluetooth SPP serial port opened at 38400 baud');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Bluetooth pairing cancelled';
      setBtMessage(msg);
      appendClientLog('error', `Bluetooth pairing failed: ${msg}`);
    }
  };

  const handleDisconnectBluetooth = () => {
    void btPortRef.current?.close?.().catch(() => {});
    btPortRef.current = null;
    setBtConnected(false);
    setBtMessage(null);
    appendClientLog('info', 'Bluetooth serial port closed');
  };

  const localeStr =
    settings.language === 'ar' ? 'ar-DZ' : settings.language === 'fr' ? 'fr-FR' : 'en-GB';
  const dateFormatted = now.toLocaleDateString(localeStr, {
    weekday: 'short',
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
  const timeFormatted = now.toLocaleTimeString('en-GB', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  });

  const effectiveStatusCode = btConnected ? 'bluetooth_connected' : status.code;
  const isLiveHardware =
    effectiveStatusCode === 'connected' || effectiveStatusCode === 'bluetooth_connected';

  return (
    <div
      className={`${
        view === 'drive' ? 'h-dvh overflow-hidden' : 'min-h-dvh'
      } flex flex-col bg-slate-100 text-slate-900 dark:bg-[#070B12] dark:text-slate-100 transition-colors`}
    >
      {/* Top Bar */}
      <header className="shrink-0 border-b border-slate-200 dark:border-slate-800 bg-white/95 dark:bg-[#0B1220]/95 backdrop-blur-xs sticky top-0 z-30">
        <div className="max-w-[1400px] mx-auto px-3 sm:px-4 py-1.5 flex items-center justify-between gap-2">
          {/* App Icon + Name */}
          <div className="flex items-center gap-2.5 shrink-0">
            <img
              src="/assets/aistudio/1000063947_092c0818.jpg"
              alt={t.appName}
              className="w-8 h-8 sm:w-9 sm:h-9 rounded-lg object-cover border border-slate-300 dark:border-slate-700 shadow-xs"
            />
            <div className="leading-tight">
              <h1 className="text-xs sm:text-sm font-bold tracking-wide whitespace-nowrap">
                {t.appName}
              </h1>
              <div className="text-[10px] text-slate-500 dark:text-slate-400 hidden sm:block">
                {t.subtitle}
              </div>
            </div>
          </div>

          {/* Live Date & Clock + ELM Connection Info */}
          <div className="flex items-center gap-3 text-xs min-w-0">
            <div className="flex items-center gap-1.5 text-slate-700 dark:text-slate-200 shrink-0">
              <Clock className="w-3.5 h-3.5 text-cyan-600 dark:text-cyan-400 shrink-0" />
              <span dir="ltr" className="font-mono-num text-xs sm:text-sm font-bold">
                {timeFormatted}
              </span>
              <span className="text-slate-400 hidden md:inline" aria-hidden="true">
                ·
              </span>
              <span className="text-slate-600 dark:text-slate-300 whitespace-nowrap hidden md:inline">
                {dateFormatted}
              </span>
            </div>

            <div className="hidden sm:block h-4 w-px bg-slate-200 dark:bg-slate-800" />

            {/* Real ELM Connection Telemetry */}
            <button
              type="button"
              onClick={() => setSettingsOpen(true)}
              className="hidden sm:flex items-center gap-1.5 text-start hover:opacity-80 transition-opacity cursor-pointer min-w-0"
              title={t.elmInfo}
            >
              {status.mode === 'bluetooth' || btConnected ? (
                <Bluetooth className="w-3.5 h-3.5 text-blue-500 shrink-0" />
              ) : (
                <Wifi
                  className={`w-3.5 h-3.5 shrink-0 ${
                    isLiveHardware
                      ? 'text-emerald-500'
                      : status.code === 'simulation'
                        ? 'text-amber-500'
                        : 'text-slate-400'
                  }`}
                />
              )}
              <span
                className={`font-semibold whitespace-nowrap truncate max-w-[190px] lg:max-w-none ${
                  isLiveHardware
                    ? 'text-emerald-600 dark:text-emerald-400'
                    : status.code === 'ecu_silent'
                      ? 'text-red-600 dark:text-red-400'
                      : 'text-amber-600 dark:text-amber-400'
                }`}
              >
                {t.statusMap[effectiveStatusCode]}
              </span>
              <span dir="ltr" className="hidden xl:inline font-mono-num text-[11px] text-slate-400">
                ({status.detail})
              </span>
            </button>
          </div>

          {/* Right Controls: Day/Night/Auto Switcher, Drive/Scan Switch, Settings Icon */}
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            {/* Theme Segmented Control (Day / Night / Auto) */}
            <div
              className="flex items-center p-0.5 rounded-lg bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800"
              role="group"
              aria-label={t.themeLabel}
            >
              {(
                [
                  ['light', t.themeLight, Sun],
                  ['dark', t.themeDark, Moon],
                  ['auto', t.themeAuto, Monitor],
                ] as [ThemeMode, string, typeof Sun][]
              ).map(([mode, label, Icon]) => {
                const active = settings.theme === mode;
                return (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => updateSettings({ theme: mode })}
                    className={`inline-flex items-center gap-1 px-2 py-1 rounded-md text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                      active
                        ? 'bg-white dark:bg-slate-800 text-cyan-700 dark:text-cyan-300 shadow-xs'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    <span className="hidden lg:inline">{label}</span>
                  </button>
                );
              })}
            </div>

            {/* Drive / Scan Toggle */}
            <button
              type="button"
              onClick={() => setView((v) => (v === 'drive' ? 'scan' : 'drive'))}
              className={`inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors cursor-pointer whitespace-nowrap ${
                view === 'scan'
                  ? 'bg-cyan-600 border-cyan-600 text-white'
                  : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800'
              }`}
            >
              <Wrench className="w-3.5 h-3.5" />
              <span>{view === 'drive' ? t.navScan : t.navDrive}</span>
            </button>

            {/* Settings Gear Button */}
            <button
              type="button"
              onClick={() => setSettingsOpen(true)}
              className="p-1.5 sm:p-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:border-cyan-500 hover:text-cyan-600 dark:hover:text-cyan-400 transition-colors cursor-pointer"
              aria-label={t.settings}
              title={t.settings}
            >
              <Settings className="w-4 h-4" />
            </button>
          </div>
        </div>
      </header>

      {/* Active Safety Warning Overlay (never pushes gauges off-screen) */}
      {activeAlerts.length > 0 && (
        <div className="fixed top-13 inset-x-0 z-40 flex justify-center px-3 pointer-events-none">
          <div className="pointer-events-auto max-w-3xl w-full rounded-xl bg-red-600/95 text-white px-3.5 py-2 shadow-lg border border-red-400 flex flex-wrap items-center justify-between gap-2 text-xs font-bold">
            <div className="flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>{activeAlerts.join('  ·  ')}</span>
            </div>
            <button
              type="button"
              onClick={() => setMutedUntil(Date.now() + 30000)}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-white/20 hover:bg-white/30 text-white cursor-pointer whitespace-nowrap"
            >
              <VolumeX className="w-3.5 h-3.5" />
              <span>{t.silenceAlerts}</span>
            </button>
          </div>
        </div>
      )}

      {/* Main Content */}
      <main className={view === 'drive' ? 'flex-1 min-h-0 overflow-hidden' : 'flex-1'}>
        {view === 'drive' ? (
          <div className="w-full h-full max-w-[1400px] mx-auto p-2 sm:p-3">
            <div className="w-full h-full grid grid-cols-2 grid-rows-[minmax(0,44%)_minmax(0,56%)] md:grid-cols-12 md:grid-rows-1 gap-2.5 sm:gap-3">
              {/* Left Column: RPM Tachometer + Estimated Gear */}
              <section className="col-span-1 md:col-span-4 h-full min-h-0 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F172A] p-2 sm:p-3 flex items-center justify-center overflow-hidden">
                <RpmGaugeCanvas
                  rpm={data.rpm ?? 0}
                  speed={data.speed ?? 0}
                  gearRatios={settings.gearRatios}
                  isDark={isDark}
                  rpmUnitLabel={t.rpmUnit}
                  gearLabel={t.estimatedGear}
                />
              </section>

              {/* Center Column: Speed + Road + Recolored Duster + Digital Odometer */}
              <section className="col-span-1 md:col-span-4 h-full min-h-0 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F172A] p-2 sm:p-3 flex flex-col items-center justify-between overflow-hidden">
                <RoadCarCanvas
                  speed={data.speed ?? 0}
                  odometer={data.odo}
                  carColor={settings.carColor}
                  isDark={isDark}
                  speedAlertActive={speedAlertActive}
                  speedLimitEnabled={settings.speedAlertEnabled}
                  speedLimitKmh={settings.speedLimitKmh}
                  odometerLabel={t.odometerLabel}
                  speedLimitTag={t.speedLimitTag}
                />
              </section>

              {/* Right Column: Coolant (0-70 Blue / 70-100 Green / 100-120 Red) + Fan + Battery / MAP / Air / Throttle */}
              <section className="col-span-2 md:col-span-4 h-full min-h-0 flex flex-col justify-between gap-2 overflow-hidden">
                <CoolantFanCard
                  coolantTemp={data.cool}
                  fanRunning={fanRunning}
                  fanOnTemp={settings.fanOnTemp}
                  fanOffTemp={settings.fanOffTemp}
                  coolWarnTemp={settings.coolWarnTemp}
                  t={t}
                />
                <SensorGrid
                  data={data}
                  batMinVoltage={settings.batMinVoltage}
                  mapMinKpa={settings.mapMinKpa}
                  visibleExtras={settings.visibleExtras}
                  t={t}
                />
              </section>
            </div>
          </div>
        ) : (
          <ScanView
            data={data}
            codes={codes}
            scanning={scanning}
            onReadCodes={handleReadCodes}
            t={t}
          />
        )}
      </main>

      {/* Settings Modal */}
      <SettingsModal
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        settings={settings}
        onUpdateSettings={updateSettings}
        onResetDefaults={() => setSettings(DEFAULT_SETTINGS)}
        onApplyConnection={handleApplyConnection}
        onReconnect={handleReconnect}
        onConnectBluetooth={handleConnectBluetooth}
        onDisconnectBluetooth={handleDisconnectBluetooth}
        btConnected={btConnected}
        btMessage={btMessage}
        logs={logs}
        onClearLogs={() => setLogs([])}
        simScenario={simScenario}
        onSetSimScenario={handleSetSimScenario}
        currentSpeed={data.speed ?? 0}
        currentRpm={data.rpm ?? 0}
        t={t}
      />
    </div>
  );
}
export default App;
