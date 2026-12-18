export type Language = 'ar' | 'fr' | 'en';
export type ThemeMode = 'light' | 'dark' | 'auto';
export type ConnectionMode = 'auto' | 'wifi' | 'bluetooth';
export type CarColorId = 'white' | 'navy' | 'silver' | 'black' | 'mahogany' | 'olive';
export type WarningSoundId = 1 | 2 | 3 | 4;
export type ExtraMetricId = 'torque' | 'fuel' | 'load' | 'oil' | 'ac' | 'o2' | 'atm';
export type SimScenario = 'normal' | 'overheat' | 'low_bat' | 'low_map' | 'overspeed';

export interface TelemetryData {
  rpm?: number | null;
  speed?: number | null;
  thr?: number | null;
  map?: number | null;
  load?: number | null;
  cool?: number | null;
  air?: number | null;
  o2a?: number | null;
  o2b?: number | null;
  oil?: number | null;
  atm?: number | null;
  odo?: number | null;
  ped1?: number | null;
  ped2?: number | null;
  tps2?: number | null;
  ac?: number | null;
  k1?: number | null;
  k2?: number | null;
  k3?: number | null;
  k4?: number | null;
  sync?: number | null;
  bat?: number | null;
}

export type ElmStatusCode =
  | 'connecting'
  | 'connected'
  | 'ecu_silent'
  | 'simulation'
  | 'bluetooth_ready'
  | 'bluetooth_connected';

export interface ElmStatus {
  code: ElmStatusCode;
  detail: string;
  mode: ConnectionMode;
}

export interface LogEntry {
  id: number;
  ts: string;
  level: 'info' | 'warn' | 'error' | 'elm';
  msg: string;
}

export interface AppSettings {
  language: Language;
  theme: ThemeMode;
  connectionMode: ConnectionMode;
  wifiHost: string;
  wifiPort: number;
  carColor: CarColorId;
  visibleExtras: ExtraMetricId[];
  fanOnTemp: number;
  fanOffTemp: number;
  coolWarnTemp: number;
  batMinVoltage: number;
  mapMinKpa: number;
  soundEnabled: boolean;
  soundId: WarningSoundId;
  soundVolume: number;
  speedAlertEnabled: boolean;
  speedLimitKmh: number;
  gearRatios: [number, number, number, number, number];
}

export const DEFAULT_GEAR_RATIOS: [number, number, number, number, number] = [
  7.5, 13.5, 19.5, 26.0, 32.0,
];

export const DEFAULT_SETTINGS: AppSettings = {
  language: 'ar',
  theme: 'dark',
  connectionMode: 'auto',
  wifiHost: '192.168.0.10',
  wifiPort: 35000,
  carColor: 'silver',
  visibleExtras: ['torque', 'fuel'],
  fanOnTemp: 99,
  fanOffTemp: 95,
  coolWarnTemp: 104,
  batMinVoltage: 12.2,
  mapMinKpa: 22,
  soundEnabled: true,
  soundId: 1,
  soundVolume: 0.75,
  speedAlertEnabled: true,
  speedLimitKmh: 120,
  gearRatios: [...DEFAULT_GEAR_RATIOS],
};

export interface CarColorDef {
  id: CarColorId;
  swatch: string;
  rgb: [number, number, number];
  contrastBoost: number;
}

export const CAR_COLORS: CarColorDef[] = [
  { id: 'white', swatch: '#F1F5F9', rgb: [246, 249, 252], contrastBoost: 1.04 },
  { id: 'navy', swatch: '#1E3A5F', rgb: [28, 62, 114], contrastBoost: 1.12 },
  { id: 'silver', swatch: '#B8C2CC', rgb: [196, 204, 214], contrastBoost: 1.0 },
  { id: 'black', swatch: '#181B20', rgb: [34, 38, 46], contrastBoost: 1.18 },
  { id: 'mahogany', swatch: '#5E3023', rgb: [108, 52, 36], contrastBoost: 1.12 },
  { id: 'olive', swatch: '#535E4B', rgb: [92, 104, 82], contrastBoost: 1.08 },
];
