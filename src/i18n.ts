import type { CarColorId, ExtraMetricId, Language } from './types';

export interface Translations {
  appName: string;
  subtitle: string;
  navDrive: string;
  navScan: string;
  themeLight: string;
  themeDark: string;
  themeAuto: string;
  settings: string;
  elmInfo: string;
  reconnect: string;
  statusMap: Record<
    'connecting' | 'connected' | 'ecu_silent' | 'simulation' | 'bluetooth_ready' | 'bluetooth_connected',
    string
  >;
  rpmUnit: string;
  estimatedGear: string;
  odometerLabel: string;
  speedLimitTag: string;
  coolantTitle: string;
  coolantCold: string;
  coolantOptimal: string;
  coolantHot: string;
  fanTitle: string;
  fanRunning: string;
  fanStopped: string;
  fanRule: (on: number, off: number) => string;
  batteryTitle: string;
  batteryNormal: string;
  batteryLowWarn: string;
  mapTitle: string;
  mapNormal: string;
  mapLowWarn: string;
  airTitle: string;
  throttleTitle: string;
  alertOverheat: (temp: number, limit: number) => string;
  alertBattery: (v: number, min: number) => string;
  alertMap: (kpa: number, min: number) => string;
  alertOverspeed: (spd: number, limit: number) => string;
  silenceAlerts: string;
  extraReadingsHeading: string;
  extras: Record<ExtraMetricId, { label: string; unit: string; hint: string }>;
  carColors: Record<CarColorId, string>;
  settingsTabs: {
    connection: string;
    appearance: string;
    alerts: string;
    calibration: string;
    debug: string;
  };
  connModeLabel: string;
  connAuto: string;
  connWifi: string;
  connBluetooth: string;
  wifiHostLabel: string;
  wifiPortLabel: string;
  applyConnect: string;
  btConnectBtn: string;
  btDisconnectBtn: string;
  btUnsupported: string;
  languageLabel: string;
  themeLabel: string;
  carColorLabel: string;
  visibleReadingsLabel: string;
  tempThresholdsLabel: string;
  fanOnLabel: string;
  fanOffLabel: string;
  coolWarnLabel: string;
  batMinLabel: string;
  mapMinLabel: string;
  soundSectionLabel: string;
  soundEnableLabel: string;
  soundVolumeLabel: string;
  soundTest: string;
  soundNames: [string, string, string, string];
  speedAlertSection: string;
  speedAlertEnable: string;
  speedLimitInput: string;
  gearCalSection: string;
  gearCalHint: string;
  gearLabel: (g: number) => string;
  gearLearnCurrent: string;
  gearResetDefault: string;
  simTestSection: string;
  simScenarios: {
    normal: string;
    overheat: string;
    low_bat: string;
    low_map: string;
    overspeed: string;
  };
  debugClear: string;
  debugCopy: string;
  debugEmpty: string;
  scanReadCodes: string;
  scanReading: string;
  scanStored: string;
  scanPending: string;
  scanNoCodes: string;
  scanReadError: string;
  scanProBanner: string;
  saveClose: string;
  resetAll: string;
  pidNames: Record<string, [string, string]>;
}

const AR: Translations = {
  appName: 'DUSTER OBD SCAN',
  subtitle: 'Duster 1.6 16V',
  navDrive: 'لوحة القيادة',
  navScan: 'الفحص',
  themeLight: 'نهاري',
  themeDark: 'ليلي',
  themeAuto: 'تلقائي',
  settings: 'الإعدادات',
  elmInfo: 'اتصال ELM',
  reconnect: 'إعادة الاتصال',
  statusMap: {
    connecting: 'جارٍ الاتصال بـ ELM327…',
    connected: 'متصل بـ ELM327',
    ecu_silent: 'لا يرد الكمبيوتر · افتح الكونتاكت',
    simulation: 'وضع المحاكاة · لا يوجد محول ELM327',
    bluetooth_ready: 'بلوتوث جاهز · بانتظار الاقتران',
    bluetooth_connected: 'متصل عبر البلوتوث',
  },
  rpmUnit: 'دورة/د ×1000',
  estimatedGear: 'الغيار المقدّر',
  odometerLabel: 'المسافة المقطوعة',
  speedLimitTag: 'الحد',
  coolantTitle: 'حرارة سائل التبريد',
  coolantCold: 'محرك بارد',
  coolantOptimal: 'درجة التشغيل المثالية',
  coolantHot: 'خطر ارتفاع الحرارة!',
  fanTitle: 'مروحة التبريد',
  fanRunning: 'المروحة تدور',
  fanStopped: 'المروحة متوقفة',
  fanRule: (on, off) => `تشغيل ≥ ${on}°C · إيقاف ≤ ${off}°C`,
  batteryTitle: 'جهد البطارية',
  batteryNormal: 'شحن طبيعي',
  batteryLowWarn: 'انخفاض جهد البطارية!',
  mapTitle: 'ضغط المشعب (MAP)',
  mapNormal: 'سحب هواء طبيعي',
  mapLowWarn: 'انخفاض ضغط المشعب!',
  airTitle: 'حرارة الهواء',
  throttleTitle: 'فتحة البابيون',
  alertOverheat: (t, l) => `تحذير حرارة المحرك: ${t.toFixed(1)}°C تجاوزت ${l}°C`,
  alertBattery: (v, m) => `تحذير جهد البطارية: ${v.toFixed(1)}V أقل من ${m.toFixed(1)}V`,
  alertMap: (k, m) => `تحذير ضغط المشعب: ${Math.round(k)} kPa أقل من ${m} kPa`,
  alertOverspeed: (s, l) => `تنبيه تجاوز السرعة: ${Math.round(s)} كم/س (الحد ${l})`,
  silenceAlerts: 'كتم مؤقت',
  extraReadingsHeading: 'قراءات إضافية',
  extras: {
    torque: { label: 'العزم التقديري', unit: 'Nm', hint: 'محسوب من حمل المحرك' },
    fuel: { label: 'استهلاك الوقود', unit: 'L/100km', hint: 'تقدير لحظي من MAP و RPM' },
    load: { label: 'حمل المحرك', unit: '%', hint: 'نسبة التحميل الحالية' },
    oil: { label: 'حرارة الزيت', unit: '°C', hint: 'تقدير كمبيوتر المحرك' },
    ac: { label: 'ضغط غاز المكيف', unit: 'bar', hint: 'حساس دائرة التبريد' },
    o2: { label: 'حساس الأكسجين 1', unit: 'V', hint: 'تذبذب الخليط 0.1–0.9V' },
    atm: { label: 'الضغط الجوي', unit: 'mbar', hint: 'ضغط الهواء المحيط' },
  },
  carColors: {
    white: 'أبيض',
    navy: 'أزرق كحلي',
    silver: 'رمادي فضي',
    black: 'أسود',
    mahogany: 'بني ماهاجوني',
    olive: 'رمادي زيتوني',
  },
  settingsTabs: {
    connection: 'الاتصال',
    appearance: 'المظهر والسيارة',
    alerts: 'الحرارة والأصوات',
    calibration: 'السرعة والتروس',
    debug: 'سجل Debug',
  },
  connModeLabel: 'طريقة الاتصال بمحول ELM327',
  connAuto: 'تلقائي (Wi-Fi أو Bluetooth)',
  connWifi: 'Wi-Fi (TCP)',
  connBluetooth: 'Bluetooth (SPP)',
  wifiHostLabel: 'عنوان IP لمحول Wi-Fi',
  wifiPortLabel: 'المنفذ (Port)',
  applyConnect: 'حفظ والاتصال',
  btConnectBtn: 'اقتران بمحول Bluetooth',
  btDisconnectBtn: 'قطع اتصال Bluetooth',
  btUnsupported: 'الاقتران المباشر يتطلب متصفح Chrome/Edge عبر Serial أو Bluetooth خارج الإطار المقيد.',
  languageLabel: 'لغة التطبيق',
  themeLabel: 'المظهر (الثيم)',
  carColorLabel: 'لون سيارة دوستر',
  visibleReadingsLabel: 'القراءات الإضافية الظاهرة في لوحة القيادة',
  tempThresholdsLabel: 'درجات حرارة المروحة والتحذير',
  fanOnLabel: 'تشغيل المروحة عند (°C)',
  fanOffLabel: 'إيقاف المروحة عند (°C)',
  coolWarnLabel: 'تحذير صوتي للحرارة فوق (°C)',
  batMinLabel: 'حد انخفاض البطارية (V)',
  mapMinLabel: 'حد انخفاض ضغط المشعب (kPa)',
  soundSectionLabel: 'التنبيه الصوتي (4 أصوات تحذيرية)',
  soundEnableLabel: 'تفعيل التنبيهات الصوتية',
  soundVolumeLabel: 'مستوى الصوت',
  soundTest: 'تجربة',
  soundNames: [
    'رنين لوحة القيادة الكلاسيكي',
    'صفارة إنذار مزدوجة',
    'تنبيه حرج متصاعد',
    'نغمة رقمية هادئة',
  ],
  speedAlertSection: 'تنبيه تجاوز السرعة',
  speedAlertEnable: 'تفعيل تنبيه تجاوز السرعة',
  speedLimitInput: 'السرعة المحددة (km/h)',
  gearCalSection: 'معايرة تغيير ترس السرعة (km/h لكل 1000 RPM)',
  gearCalHint: 'تستخدم لحساب رقم الغيار بدقة حسب قياس العجلات وعلبة السرعة.',
  gearLabel: (g) => `الغيار ${g}`,
  gearLearnCurrent: 'معايرة من القراءة الحالية',
  gearResetDefault: 'استعادة القيم الافتراضية',
  simTestSection: 'محاكاة واختبار التنبيهات',
  simScenarios: {
    normal: 'سير طبيعي',
    overheat: 'تجربة حرارة +105°C',
    low_bat: 'تجربة بطارية منخفضة',
    low_map: 'تجربة ضغط مشعب منخفض',
    overspeed: 'تجربة تجاوز السرعة',
  },
  debugClear: 'مسح السجل',
  debugCopy: 'نسخ السجل',
  debugEmpty: 'لا توجد أحداث مسجلة بعد.',
  scanReadCodes: 'قراءة الأعطال',
  scanReading: 'جارٍ الفحص…',
  scanStored: 'الأعطال المخزنة (Mode 03)',
  scanPending: 'الأعطال المعلقة (Mode 07)',
  scanNoCodes: 'لا توجد أعطال مسجلة',
  scanReadError: 'تعذرت القراءة من الكمبيوتر',
  scanProBanner: 'لوحة الفحص الأساسية جاهزة — سيتم ترقيتها للوحة الفحص الاحترافي في المرحلة القادمة.',
  saveClose: 'إغلاق',
  resetAll: 'إعادة ضبط المصنع',
  pidNames: {
    oil: ['حرارة الزيت', '°C'],
    atm: ['الضغط الجوي', 'mbar'],
    odo: ['عداد المسافة', 'km'],
    map: ['ضغط المشعب MAP', 'kPa'],
    rpm: ['دورة المحرك', 'RPM'],
    speed: ['السرعة', 'km/h'],
    load: ['حمل المحرك', '%'],
    cool: ['حرارة الماء', '°C'],
    air: ['حرارة الهواء', '°C'],
    thr: ['فتحة البابيون', '%'],
    bat: ['البطارية', 'V'],
    o2a: ['حساس الأكسجين 1', 'V'],
    o2b: ['حساس الأكسجين 2', 'V'],
    ped1: ['دواسة الوقود 1', 'mV'],
    ped2: ['دواسة الوقود 2', 'mV'],
    tps2: ['البابيون مسار 2', 'mV'],
    ac: ['ضغط المكيف', 'bar'],
    k1: ['حساس الطرق 1', ''],
    k2: ['حساس الطرق 2', ''],
    k3: ['حساس الطرق 3', ''],
    k4: ['حساس الطرق 4', ''],
    sync: ['فقدان تزامن الكرنك', ''],
  },
};

const FR: Translations = {
  appName: 'DUSTER OBD SCAN',
  subtitle: 'Duster 1.6 16V',
  navDrive: 'Tableau de bord',
  navScan: 'Diagnostic',
  themeLight: 'Jour',
  themeDark: 'Nuit',
  themeAuto: 'Auto',
  settings: 'Paramètres',
  elmInfo: 'Connexion ELM',
  reconnect: 'Reconnecter',
  statusMap: {
    connecting: 'Connexion ELM327…',
    connected: 'Connecté à ELM327',
    ecu_silent: 'Calculateur muet · Mettre le contact',
    simulation: 'Mode simulation · Aucun adaptateur ELM327',
    bluetooth_ready: 'Bluetooth prêt · En attente',
    bluetooth_connected: 'Connecté via Bluetooth',
  },
  rpmUnit: 'TR/MIN ×1000',
  estimatedGear: 'Rapport estimé',
  odometerLabel: 'Kilométrage',
  speedLimitTag: 'Max',
  coolantTitle: 'Température moteur',
  coolantCold: 'Moteur froid',
  coolantOptimal: 'Plage normale',
  coolantHot: 'Surchauffe !',
  fanTitle: 'Ventilateur moteur',
  fanRunning: 'Ventilateur ACTIF',
  fanStopped: 'Ventilateur ARRÊTÉ',
  fanRule: (on, off) => `Marche ≥ ${on}°C · Arrêt ≤ ${off}°C`,
  batteryTitle: 'Tension batterie',
  batteryNormal: 'Charge normale',
  batteryLowWarn: 'Tension batterie faible !',
  mapTitle: 'Pression admission (MAP)',
  mapNormal: 'Pression nominale',
  mapLowWarn: 'Pression MAP basse !',
  airTitle: 'Temp. air admission',
  throttleTitle: 'Papillon des gaz',
  alertOverheat: (t, l) => `Alerte surchauffe : ${t.toFixed(1)}°C (> ${l}°C)`,
  alertBattery: (v, m) => `Alerte batterie : ${v.toFixed(1)}V (< ${m.toFixed(1)}V)`,
  alertMap: (k, m) => `Alerte MAP : ${Math.round(k)} kPa (< ${m} kPa)`,
  alertOverspeed: (s, l) => `Survitesse : ${Math.round(s)} km/h (limite ${l})`,
  silenceAlerts: 'Muet temp.',
  extraReadingsHeading: 'Mesures supplémentaires',
  extras: {
    torque: { label: 'Couple estimé', unit: 'Nm', hint: 'Calculé selon la charge' },
    fuel: { label: 'Consommation est.', unit: 'L/100km', hint: 'Estimation MAP / RPM' },
    load: { label: 'Charge moteur', unit: '%', hint: 'Taux de charge' },
    oil: { label: 'Temp. huile', unit: '°C', hint: 'Estimée par le calculateur' },
    ac: { label: 'Pression clim', unit: 'bar', hint: 'Circuit A/C' },
    o2: { label: 'Sonde lambda 1', unit: 'V', hint: 'Oscillation 0.1–0.9V' },
    atm: { label: 'Pression atm.', unit: 'mbar', hint: 'Pression ambiante' },
  },
  carColors: {
    white: 'Blanc Glacier',
    navy: 'Bleu Cosmos',
    silver: 'Gris Platine',
    black: 'Noir Nacré',
    mahogany: 'Brun Vision',
    olive: 'Gris Comète / Olive',
  },
  settingsTabs: {
    connection: 'Connexion',
    appearance: 'Apparence',
    alerts: 'Seuils & Audio',
    calibration: 'Vitesse & Boîte',
    debug: 'Debug Log',
  },
  connModeLabel: 'Méthode de connexion ELM327',
  connAuto: 'Automatique (Wi-Fi ou Bluetooth)',
  connWifi: 'Wi-Fi (TCP)',
  connBluetooth: 'Bluetooth (SPP)',
  wifiHostLabel: 'Adresse IP Wi-Fi',
  wifiPortLabel: 'Port TCP',
  applyConnect: 'Enregistrer et connecter',
  btConnectBtn: 'Associer Bluetooth',
  btDisconnectBtn: 'Déconnecter Bluetooth',
  btUnsupported: 'Web Serial / Bluetooth nécessite Chrome/Edge hors iframe restreint.',
  languageLabel: 'Langue',
  themeLabel: 'Thème d’affichage',
  carColorLabel: 'Couleur du Duster',
  visibleReadingsLabel: 'Mesures supplémentaires affichées',
  tempThresholdsLabel: 'Seuils ventilateur & alertes',
  fanOnLabel: 'Allumage ventilateur (°C)',
  fanOffLabel: 'Extinction ventilateur (°C)',
  coolWarnLabel: 'Alerte sonore surchauffe (°C)',
  batMinLabel: 'Seuil batterie faible (V)',
  mapMinLabel: 'Seuil MAP minimum (kPa)',
  soundSectionLabel: 'Alerte sonore (4 sons intégrés)',
  soundEnableLabel: 'Activer les alertes sonores',
  soundVolumeLabel: 'Volume',
  soundTest: 'Tester',
  soundNames: [
    'Carillon tableau de bord',
    'Double bip diagnostic',
    'Sirène critique',
    'Impulsion numérique douce',
  ],
  speedAlertSection: 'Alerte de survitesse',
  speedAlertEnable: 'Activer l’alerte de vitesse',
  speedLimitInput: 'Limite de vitesse (km/h)',
  gearCalSection: 'Calibration des rapports (km/h par 1000 tr/min)',
  gearCalHint: 'Ajuste le calcul du rapport affiché selon la boîte et les pneus.',
  gearLabel: (g) => `Rapport ${g}`,
  gearLearnCurrent: 'Calibrer sur valeur actuelle',
  gearResetDefault: 'Valeurs Duster par défaut',
  simTestSection: 'Tests de simulation',
  simScenarios: {
    normal: 'Conduite normale',
    overheat: 'Tester +105°C',
    low_bat: 'Tester batterie faible',
    low_map: 'Tester MAP bas',
    overspeed: 'Tester survitesse',
  },
  debugClear: 'Effacer',
  debugCopy: 'Copier',
  debugEmpty: 'Aucun événement enregistré.',
  scanReadCodes: 'Lire les défauts',
  scanReading: 'Lecture…',
  scanStored: 'Défauts mémorisés (Mode 03)',
  scanPending: 'Défauts en attente (Mode 07)',
  scanNoCodes: 'Aucun défaut détecté',
  scanReadError: 'Lecture impossible',
  scanProBanner: 'Mode diagnostic de base — la console professionnelle complète arrive à l’étape suivante.',
  saveClose: 'Fermer',
  resetAll: 'Réinitialiser',
  pidNames: {
    oil: ['Température huile', '°C'],
    atm: ['Pression atmosphérique', 'mbar'],
    odo: ['Kilométrage', 'km'],
    map: ['Pression admission', 'kPa'],
    rpm: ['Régime moteur', 'RPM'],
    speed: ['Vitesse', 'km/h'],
    load: ['Charge moteur', '%'],
    cool: ['Température eau', '°C'],
    air: ['Air admission', '°C'],
    thr: ['Papillon', '%'],
    bat: ['Batterie', 'V'],
    o2a: ['Sonde O2 amont', 'V'],
    o2b: ['Sonde O2 aval', 'V'],
    ped1: ['Pédale accélérateur 1', 'mV'],
    ped2: ['Pédale accélérateur 2', 'mV'],
    tps2: ['Papillon piste 2', 'mV'],
    ac: ['Pression climatisation', 'bar'],
    k1: ['Capteur cliquetis 1', ''],
    k2: ['Capteur cliquetis 2', ''],
    k3: ['Capteur cliquetis 3', ''],
    k4: ['Capteur cliquetis 4', ''],
    sync: ['Perte synchro vilebrequin', ''],
  },
};

const EN: Translations = {
  appName: 'DUSTER OBD SCAN',
  subtitle: 'Duster 1.6 16V',
  navDrive: 'Dashboard',
  navScan: 'Scan',
  themeLight: 'Day',
  themeDark: 'Night',
  themeAuto: 'Auto',
  settings: 'Settings',
  elmInfo: 'ELM Link',
  reconnect: 'Reconnect',
  statusMap: {
    connecting: 'Connecting to ELM327…',
    connected: 'ELM327 Connected',
    ecu_silent: 'ECU Silent · Turn ignition ON',
    simulation: 'Simulation Mode · No ELM327 adapter',
    bluetooth_ready: 'Bluetooth Ready · Waiting to pair',
    bluetooth_connected: 'Bluetooth Connected',
  },
  rpmUnit: 'RPM ×1000',
  estimatedGear: 'Estimated Gear',
  odometerLabel: 'Odometer',
  speedLimitTag: 'Limit',
  coolantTitle: 'Coolant Temperature',
  coolantCold: 'Engine Cold',
  coolantOptimal: 'Normal Operating Temp',
  coolantHot: 'Overheat Warning!',
  fanTitle: 'Radiator Fan',
  fanRunning: 'Fan RUNNING',
  fanStopped: 'Fan STOPPED',
  fanRule: (on, off) => `ON ≥ ${on}°C · OFF ≤ ${off}°C`,
  batteryTitle: 'Battery Voltage',
  batteryNormal: 'Charging Normal',
  batteryLowWarn: 'Low Battery Voltage!',
  mapTitle: 'Manifold Pressure (MAP)',
  mapNormal: 'Nominal Intake',
  mapLowWarn: 'Low MAP Pressure!',
  airTitle: 'Intake Air Temp',
  throttleTitle: 'Throttle Position',
  alertOverheat: (t, l) => `Coolant overheat: ${t.toFixed(1)}°C (above ${l}°C)`,
  alertBattery: (v, m) => `Low battery voltage: ${v.toFixed(1)}V (below ${m.toFixed(1)}V)`,
  alertMap: (k, m) => `Low MAP pressure: ${Math.round(k)} kPa (below ${m} kPa)`,
  alertOverspeed: (s, l) => `Overspeed warning: ${Math.round(s)} km/h (limit ${l})`,
  silenceAlerts: 'Mute 30s',
  extraReadingsHeading: 'Additional Readings',
  extras: {
    torque: { label: 'Estimated Torque', unit: 'Nm', hint: 'Derived from engine load' },
    fuel: { label: 'Fuel Consumption', unit: 'L/100km', hint: 'Instant MAP & RPM estimate' },
    load: { label: 'Engine Load', unit: '%', hint: 'Calculated load' },
    oil: { label: 'Oil Temperature', unit: '°C', hint: 'ECU estimated temp' },
    ac: { label: 'A/C Pressure', unit: 'bar', hint: 'Refrigerant line' },
    o2: { label: 'O2 Sensor 1', unit: 'V', hint: 'Lambda swing 0.1–0.9V' },
    atm: { label: 'Barometric Pressure', unit: 'mbar', hint: 'Ambient air' },
  },
  carColors: {
    white: 'Glacier White',
    navy: 'Navy Blue',
    silver: 'Silver Grey',
    black: 'Pearl Black',
    mahogany: 'Mahogany Brown',
    olive: 'Olive Grey',
  },
  settingsTabs: {
    connection: 'Connection',
    appearance: 'Appearance',
    alerts: 'Temp & Audio',
    calibration: 'Speed & Gears',
    debug: 'Debug Log',
  },
  connModeLabel: 'ELM327 Connection Method',
  connAuto: 'Auto (Wi-Fi or Bluetooth)',
  connWifi: 'Wi-Fi (TCP)',
  connBluetooth: 'Bluetooth (SPP)',
  wifiHostLabel: 'Wi-Fi Adapter IP',
  wifiPortLabel: 'TCP Port',
  applyConnect: 'Save & Connect',
  btConnectBtn: 'Pair Bluetooth ELM327',
  btDisconnectBtn: 'Disconnect Bluetooth',
  btUnsupported: 'Direct pairing requires Chrome/Edge Web Serial or Bluetooth permissions.',
  languageLabel: 'Language',
  themeLabel: 'Display Theme',
  carColorLabel: 'Duster Body Color',
  visibleReadingsLabel: 'Extra Dashboard Readings',
  tempThresholdsLabel: 'Fan & Warning Thresholds',
  fanOnLabel: 'Fan Turn-On Temp (°C)',
  fanOffLabel: 'Fan Turn-Off Temp (°C)',
  coolWarnLabel: 'Overheat Audio Alert (°C)',
  batMinLabel: 'Low Battery Threshold (V)',
  mapMinLabel: 'Low MAP Threshold (kPa)',
  soundSectionLabel: 'Audio Alert (4 Custom Warning Sounds)',
  soundEnableLabel: 'Enable Audio Warnings',
  soundVolumeLabel: 'Volume',
  soundTest: 'Test',
  soundNames: [
    'Classic Cluster Chime',
    'Dual Diagnostic Beep',
    'Critical Siren Pulse',
    'Soft Digital Cockpit Tone',
  ],
  speedAlertSection: 'Speed Limit Warning',
  speedAlertEnable: 'Enable Overspeed Alert',
  speedLimitInput: 'Speed Limit (km/h)',
  gearCalSection: 'Gear Ratio Calibration (km/h per 1000 RPM)',
  gearCalHint: 'Fine-tune gear detection for your Duster gearbox and tire circumference.',
  gearLabel: (g) => `Gear ${g}`,
  gearLearnCurrent: 'Learn Current Ratio',
  gearResetDefault: 'Reset Factory Ratios',
  simTestSection: 'Simulation Alert Tester',
  simScenarios: {
    normal: 'Normal Drive',
    overheat: 'Test +105°C Overheat',
    low_bat: 'Test Low Battery',
    low_map: 'Test Low MAP',
    overspeed: 'Test Overspeed',
  },
  debugClear: 'Clear Log',
  debugCopy: 'Copy Log',
  debugEmpty: 'No events logged yet.',
  scanReadCodes: 'Read Fault Codes',
  scanReading: 'Scanning…',
  scanStored: 'Stored DTCs (Mode 03)',
  scanPending: 'Pending DTCs (Mode 07)',
  scanNoCodes: 'No fault codes found',
  scanReadError: 'Unable to read ECU codes',
  scanProBanner: 'Standard scan active — full professional diagnostic suite will be designed in the next step.',
  saveClose: 'Done',
  resetAll: 'Reset Defaults',
  pidNames: {
    oil: ['Oil Temperature', '°C'],
    atm: ['Barometric Pressure', 'mbar'],
    odo: ['Odometer', 'km'],
    map: ['Manifold Pressure MAP', 'kPa'],
    rpm: ['Engine Speed', 'RPM'],
    speed: ['Vehicle Speed', 'km/h'],
    load: ['Engine Load', '%'],
    cool: ['Coolant Temp', '°C'],
    air: ['Intake Air Temp', '°C'],
    thr: ['Throttle Position', '%'],
    bat: ['Battery Voltage', 'V'],
    o2a: ['O2 Sensor 1', 'V'],
    o2b: ['O2 Sensor 2', 'V'],
    ped1: ['Accel Pedal Track 1', 'mV'],
    ped2: ['Accel Pedal Track 2', 'mV'],
    tps2: ['Throttle Track 2', 'mV'],
    ac: ['A/C Pressure', 'bar'],
    k1: ['Knock Sensor Cyl 1', ''],
    k2: ['Knock Sensor Cyl 2', ''],
    k3: ['Knock Sensor Cyl 3', ''],
    k4: ['Knock Sensor Cyl 4', ''],
    sync: ['Crank Sync Loss Count', ''],
  },
};

export const I18N: Record<Language, Translations> = { ar: AR, fr: FR, en: EN };
