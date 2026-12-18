import express from 'express';
import net from 'node:net';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createServer as createViteServer } from 'vite';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT || 3000);
const IS_PROD = process.env.NODE_ENV === 'production';

type TelemetryPayload = Record<string, number | null>;
type ConnectionMode = 'auto' | 'wifi' | 'bluetooth';
type SimScenario = 'normal' | 'overheat' | 'low_bat' | 'low_map' | 'overspeed';

interface ElmConfig {
  mode: ConnectionMode;
  wifiHost: string;
  wifiPort: number;
}

interface LogEntry {
  id: number;
  ts: string;
  level: 'info' | 'warn' | 'error' | 'elm';
  msg: string;
}

interface LiveItem {
  key: string;
  cmd: string;
  convert: (raw: number) => number;
}

const FAST_PIDS: LiveItem[] = [
  { key: 'rpm', cmd: '010C', convert: (v) => v / 4.0 },
  { key: 'speed', cmd: '010D', convert: (v) => v },
  { key: 'thr', cmd: '0111', convert: (v) => (v * 100.0) / 255 },
  { key: 'map', cmd: '010B', convert: (v) => v },
];

const SLOW_PIDS: LiveItem[] = [
  { key: 'load', cmd: '0104', convert: (v) => (v * 100.0) / 255 },
  { key: 'cool', cmd: '0105', convert: (v) => v - 40.0 },
  { key: 'air', cmd: '010F', convert: (v) => v - 40.0 },
  { key: 'o2a', cmd: '0114', convert: (v) => (v >> 8) * 0.005 },
  { key: 'o2b', cmd: '0115', convert: (v) => (v >> 8) * 0.005 },
  { key: 'oil', cmd: '222007', convert: (v) => v / 10.0 - 273 },
  { key: 'atm', cmd: '222401', convert: (v) => v },
  { key: 'odo', cmd: '222006', convert: (v) => v },
  { key: 'ped1', cmd: '22200B', convert: (v) => v },
  { key: 'ped2', cmd: '22200C', convert: (v) => v },
  { key: 'tps2', cmd: '222419', convert: (v) => v },
  { key: 'ac', cmd: '22240B', convert: (v) => v / 100.0 },
  { key: 'k1', cmd: '222847', convert: (v) => v },
  { key: 'k2', cmd: '222848', convert: (v) => v },
  { key: 'k3', cmd: '222849', convert: (v) => v },
  { key: 'k4', cmd: '22284A', convert: (v) => v },
  { key: 'sync', cmd: '222162', convert: (v) => v },
];

const READ_ONLY_MODES = new Set([
  '01', '02', '03', '06', '07', '09', '0A', '17', '19', '21', '22',
]);

function isReadOnly(cmd: string): boolean {
  if (cmd.startsWith('AT')) return true;
  if (cmd.startsWith('10')) return cmd === '10C0' || cmd === '1003';
  return READ_ONLY_MODES.has(cmd.slice(0, 2));
}

class ElmClient {
  private socket: net.Socket;
  private buffer = '';
  private closed = false;

  private constructor(socket: net.Socket) {
    this.socket = socket;
    this.socket.on('close', () => {
      this.closed = true;
    });
  }

  static connect(host: string, port: number, connectTimeoutMs = 1500): Promise<ElmClient> {
    return new Promise((resolve, reject) => {
      const socket = new net.Socket();
      let settled = false;

      const timer = setTimeout(() => {
        if (!settled) {
          settled = true;
          socket.destroy();
          reject(new Error('ELM connection timeout'));
        }
      }, connectTimeoutMs);

      socket.once('error', (err) => {
        if (!settled) {
          settled = true;
          clearTimeout(timer);
          socket.destroy();
          reject(err);
        }
      });

      socket.connect(port, host, () => {
        if (!settled) {
          settled = true;
          clearTimeout(timer);
          resolve(new ElmClient(socket));
        }
      });
    });
  }

  send(cmd: string, timeoutMs = 10000): Promise<string> {
    if (!isReadOnly(cmd)) {
      return Promise.reject(new Error(`Blocked non-read-only command: ${cmd}`));
    }
    if (this.closed) {
      return Promise.reject(new Error('Adapter socket closed'));
    }

    this.buffer = '';

    return new Promise((resolve, reject) => {
      let done = false;

      const cleanup = () => {
        clearTimeout(timer);
        this.socket.off('data', onData);
        this.socket.off('error', onError);
        this.socket.off('close', onClose);
      };

      const onData = (chunk: Buffer) => {
        for (const byte of chunk) {
          if (byte === 0x3e) {
            if (!done) {
              done = true;
              cleanup();
              resolve(this.buffer.trim().replace(/\r/g, '\n'));
            }
            return;
          }
          if (byte !== 0) {
            this.buffer += String.fromCharCode(byte);
          }
        }
      };

      const onError = (err: Error) => {
        if (!done) {
          done = true;
          cleanup();
          reject(err);
        }
      };

      const onClose = () => {
        if (!done) {
          done = true;
          cleanup();
          reject(new Error('Adapter socket closed'));
        }
      };

      const timer = setTimeout(() => {
        if (!done) {
          done = true;
          cleanup();
          resolve(this.buffer.trim() + ' [TIMEOUT]');
        }
      }, timeoutMs);

      this.socket.on('data', onData);
      this.socket.on('error', onError);
      this.socket.on('close', onClose);
      this.socket.write(`${cmd}\r`);
    });
  }

  close(): void {
    this.closed = true;
    this.socket.destroy();
  }
}

class LiveReader {
  constructor(private readonly elm: ElmClient) {}

  async init(): Promise<void> {
    await this.elm.send('ATZ', 5000);
    const cmds = [
      'ATE0', 'ATL0', 'ATS0', 'ATH1', 'ATAT1', 'ATSP6',
      'ATSH7E0', 'ATCRA7E8', 'ATFCSH7E0', 'ATFCSD300000', 'ATFCSM1',
    ];
    for (const cmd of cmds) {
      await this.elm.send(cmd);
    }
  }

  async bytes(cmd: string): Promise<number | null> {
    const modeByte = parseInt(cmd.slice(0, 2), 16) + 0x40;
    const prefix = modeByte.toString(16).toUpperCase().padStart(2, '0') + cmd.slice(2).toUpperCase();
    const reply = await this.elm.send(cmd, 1500);
    for (const raw of reply.split('\n')) {
      const line = raw.replace(/\s+/g, '');
      if (line.length < 5 || !line.startsWith('7E80')) continue;
      const len = parseInt(line.slice(3, 5), 16);
      if (Number.isNaN(len) || line.length < 5 + len * 2) continue;
      const body = line.slice(5, 5 + len * 2);
      if (body.startsWith(prefix) && body.length > prefix.length) {
        const parsed = parseInt(body.slice(prefix.length), 16);
        if (!Number.isNaN(parsed)) return parsed;
      }
    }
    return null;
  }

  async voltage(): Promise<number | null> {
    const reply = await this.elm.send('ATRV');
    const cleaned = reply.trim().replace(/V$/i, '');
    const val = Number(cleaned);
    return Number.isFinite(val) ? val : null;
  }

  async codes(mode: string): Promise<string> {
    const reply = await this.elm.send(mode, 4000);
    let data = '';
    for (const raw of reply.split('\n')) {
      const l = raw.replace(/\s+/g, '');
      if (!l.startsWith('7E8') || l.length < 5) continue;
      const pci = l[3];
      if (pci === '0') {
        const frameLen = parseInt(l[4], 16);
        const end = Math.min(l.length, 5 + (Number.isNaN(frameLen) ? 0 : frameLen) * 2);
        data += l.slice(5, end);
      } else if (pci === '1') {
        data += l.slice(7);
      } else if (pci === '2') {
        data += l.slice(5);
      }
    }

    const ok = (parseInt(mode, 16) + 0x40).toString(16).toUpperCase().padStart(2, '0');
    if (!data.startsWith(ok) || data.length < 4) return 'UNABLE_TO_READ';
    const count = parseInt(data.slice(2, 4), 16);
    if (Number.isNaN(count) || count === 0) return 'NONE';

    const decoded: string[] = [];
    const payload = data.slice(4);
    for (let i = 0; i + 4 <= payload.length && decoded.length < count; i += 4) {
      const chunk = payload.slice(i, i + 4);
      const first = parseInt(chunk[0], 16);
      if (Number.isNaN(first)) continue;
      const prefix = 'PCBU'[first >> 2] ?? 'P';
      decoded.push(`${prefix}${first & 3}${chunk.slice(1)}`);
    }
    return decoded.length ? decoded.join(' · ') : 'NONE';
  }
}

const elmConfig: ElmConfig = {
  mode: 'auto',
  wifiHost: process.env.ELM_HOST || '192.168.0.10',
  wifiPort: Number(process.env.ELM_PORT || 35000),
};

const isBluetoothMode = (): boolean => elmConfig.mode === 'bluetooth';

let simScenario: SimScenario = 'normal';
let reconnectRequested = false;

const clients = new Set<express.Response>();
let lastStatusCode: 'connecting' | 'connected' | 'ecu_silent' | 'simulation' | 'bluetooth_ready' = 'connecting';
let lastStatusDetail = `${elmConfig.wifiHost}:${elmConfig.wifiPort}`;
let wantCodes = false;
let latestValues: TelemetryPayload = {};
let logSeq = 1;
const recentLogs: LogEntry[] = [];

function broadcast(event: string, data: unknown): void {
  const payload = `event: ${event}\ndata: ${JSON.stringify(data)}\n\n`;
  for (const res of clients) {
    res.write(payload);
  }
}

function pushLog(level: LogEntry['level'], msg: string): void {
  const entry: LogEntry = {
    id: logSeq++,
    ts: new Date().toISOString(),
    level,
    msg,
  };
  recentLogs.push(entry);
  if (recentLogs.length > 150) recentLogs.shift();
  broadcast('log', entry);
}

function emitStatus(
  code: typeof lastStatusCode,
  detail = `${elmConfig.wifiHost}:${elmConfig.wifiPort}`,
): void {
  const changed = lastStatusCode !== code || lastStatusDetail !== detail;
  lastStatusCode = code;
  lastStatusDetail = detail;
  if (changed) {
    broadcast('status', { code, detail, mode: elmConfig.mode });
  }
}

function emitData(payload: TelemetryPayload): void {
  Object.assign(latestValues, payload);
  broadcast('data', payload);
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function simulatedStep(t: number, odoKm: number): TelemetryPayload {
  const cycle = t % 28;
  let speed = 0;
  let rpm = 760;
  let thr = 11.8;

  if (cycle < 4) {
    rpm = 760 + Math.sin(t * 3) * 18;
    speed = 0;
    thr = 11.8;
  } else if (cycle < 12) {
    const p = (cycle - 4) / 8;
    speed = p * 74;
    const gearRatio = speed < 18 ? 7.5 : speed < 36 ? 13.5 : speed < 56 ? 19.5 : 26;
    rpm = Math.min(4200, Math.max(1200, (speed / gearRatio) * 1000 + 350));
    thr = 22 + p * 26;
  } else if (cycle < 20) {
    speed = 74 + Math.sin((cycle - 12) * 0.8) * 6;
    rpm = (speed / 26) * 1000;
    thr = 24 + Math.sin(t * 1.4) * 3;
  } else {
    const p = 1 - (cycle - 20) / 8;
    speed = Math.max(0, p * 74);
    const gearRatio = speed < 18 ? 7.5 : speed < 36 ? 13.5 : speed < 56 ? 19.5 : 26;
    rpm = speed > 2 ? Math.max(950, (speed / gearRatio) * 1000) : 760;
    thr = speed > 2 ? 13.5 : 11.8;
  }

  const load = Math.min(92, Math.max(18, thr * 1.45 + (rpm / 6500) * 20));
  let map = speed < 1 ? 35 + Math.sin(t * 2) * 1.5 : 38 + (thr / 100) * 58;
  let cool = 89 + Math.sin(t * 0.15) * 4.5 + (Math.sin(t * 0.08) > 0.3 ? 8 : 0);
  let bat = 14.2 + Math.sin(t * 0.5) * 0.1;

  if (simScenario === 'overheat') {
    cool = 105.6 + Math.sin(t * 1.5) * 1.2;
  } else if (simScenario === 'low_bat') {
    bat = 11.6 + Math.sin(t * 2) * 0.1;
  } else if (simScenario === 'low_map') {
    map = 17 + Math.sin(t * 2) * 1.2;
  } else if (simScenario === 'overspeed') {
    speed = 132 + Math.sin(t * 0.9) * 5;
    rpm = (speed / 32) * 1000;
    thr = 54;
  }

  return {
    rpm: Math.round(rpm),
    speed: Math.round(speed),
    thr: Number(thr.toFixed(1)),
    map: Math.round(map),
    load: Number(load.toFixed(1)),
    cool: Number(cool.toFixed(1)),
    air: Number((34 + Math.sin(t * 0.1) * 2).toFixed(1)),
    o2a: Number((0.45 + Math.sin(t * 4.5) * 0.35).toFixed(3)),
    o2b: Number((0.68 + Math.sin(t * 0.6) * 0.04).toFixed(3)),
    oil: Number((92 + Math.sin(t * 0.12) * 2).toFixed(1)),
    atm: 998,
    odo: Math.floor(odoKm),
    ped1: Math.round(780 + thr * 28),
    ped2: Math.round(390 + thr * 14),
    tps2: Math.round(4150 - thr * 26),
    ac: Number((12.4 + Math.sin(t * 0.25) * 0.8).toFixed(2)),
    k1: 0,
    k2: 0,
    k3: 0,
    k4: 0,
    sync: 0,
    bat: Number(bat.toFixed(1)),
  };
}

async function runTelemetryLoop(): Promise<void> {
  let simTime = 0;
  let simOdo = 142850;

  pushLog('info', `Telemetry engine initialized (Wi-Fi target ${elmConfig.wifiHost}:${elmConfig.wifiPort})`);

  while (true) {
    if (elmConfig.mode === 'bluetooth') {
      emitStatus('bluetooth_ready', 'Web Bluetooth / Serial SPP');
      pushLog('info', 'Transport set to Bluetooth mode; waiting for browser SPP link or simulation test');
      const start = Date.now();
      while (elmConfig.mode === 'bluetooth' && !reconnectRequested && Date.now() - start < 15000) {
        const dt = 0.25;
        simTime += dt;
        const step = simulatedStep(simTime, simOdo);
        simOdo += ((step.speed ?? 0) / 3600) * dt;
        emitData(step);
        if (wantCodes) {
          wantCodes = false;
          await sleep(250);
          broadcast('codes', { stored: 'NONE', pending: 'NONE' });
          pushLog('elm', 'DTC scan completed (Bluetooth/Sim): 0 stored, 0 pending');
        }
        await sleep(250);
      }
      reconnectRequested = false;
      continue;
    }

    let elm: ElmClient | null = null;
    try {
      reconnectRequested = false;
      emitStatus('connecting', `${elmConfig.wifiHost}:${elmConfig.wifiPort}`);
      pushLog('elm', `Probing ELM327 Wi-Fi TCP at ${elmConfig.wifiHost}:${elmConfig.wifiPort}...`);
      elm = await ElmClient.connect(elmConfig.wifiHost, elmConfig.wifiPort, 1500);
      const live = new LiveReader(elm);
      await live.init();
      pushLog('elm', 'ELM327 initialized (ATZ / ATSP6 / ISO 15765-4 CAN 11bit 500k)');

      let slow = 0;
      let silent = 0;

      while (!reconnectRequested && !isBluetoothMode()) {
        for (const item of FAST_PIDS) {
          const raw = await live.bytes(item.cmd);
          const v = raw === null ? null : item.convert(raw);
          silent = v === null ? silent + 1 : 0;
          emitData({ [item.key]: v });
        }

        const s = SLOW_PIDS[slow % SLOW_PIDS.length];
        const sRaw = await live.bytes(s.cmd);
        if (sRaw !== null) {
          emitData({ [s.key]: s.convert(sRaw) });
        }
        if (slow % 8 === 0) {
          emitData({ bat: await live.voltage() });
        }
        slow++;

        if (wantCodes) {
          wantCodes = false;
          const stored = await live.codes('03');
          const pending = await live.codes('07');
          broadcast('codes', { stored, pending });
          pushLog('elm', `DTC scan (03/07) -> stored: ${stored}, pending: ${pending}`);
        }

        emitStatus(
          silent > 8 ? 'ecu_silent' : 'connected',
          `${elmConfig.wifiHost}:${elmConfig.wifiPort}`,
        );
      }
      elm.close();
    } catch (err) {
      elm?.close();
      const reason = err instanceof Error ? err.message : 'TCP unreachable';
      pushLog('warn', `ELM327 Wi-Fi unavailable (${reason}); entering Duster 1.6 16V simulation`);
      emitStatus('simulation', `${elmConfig.wifiHost}:${elmConfig.wifiPort}`);

      const simStart = Date.now();
      while (Date.now() - simStart < 15000 && !reconnectRequested && !isBluetoothMode()) {
        const dt = 0.2;
        simTime += dt;
        const step = simulatedStep(simTime, simOdo);
        simOdo += ((step.speed ?? 0) / 3600) * dt;
        emitData(step);

        if (wantCodes) {
          wantCodes = false;
          await sleep(300);
          broadcast('codes', { stored: 'NONE', pending: 'NONE' });
          pushLog('elm', 'DTC scan (simulation): 0 stored, 0 pending');
        }

        await sleep(200);
      }
    }
  }
}

async function startServer(): Promise<void> {
  const app = express();
  app.use(express.json());

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, status: lastStatusCode, detail: lastStatusDetail, config: elmConfig });
  });

  app.get('/api/config', (_req, res) => {
    res.json({ ...elmConfig, simScenario });
  });

  app.post('/api/config', (req, res) => {
    const body = req.body as Partial<ElmConfig>;
    if (body.mode === 'auto' || body.mode === 'wifi' || body.mode === 'bluetooth') {
      elmConfig.mode = body.mode;
    }
    if (typeof body.wifiHost === 'string' && body.wifiHost.trim()) {
      elmConfig.wifiHost = body.wifiHost.trim().slice(0, 64);
    }
    const parsedPort = Number(body.wifiPort);
    if (Number.isInteger(parsedPort) && parsedPort > 0 && parsedPort <= 65535) {
      elmConfig.wifiPort = parsedPort;
    }
    reconnectRequested = true;
    pushLog(
      'info',
      `Connection config updated: mode=${elmConfig.mode}, wifi=${elmConfig.wifiHost}:${elmConfig.wifiPort}`,
    );
    broadcast('status', {
      code: lastStatusCode,
      detail: `${elmConfig.wifiHost}:${elmConfig.wifiPort}`,
      mode: elmConfig.mode,
    });
    res.json({ ok: true, config: elmConfig });
  });

  app.post('/api/reconnect', (_req, res) => {
    reconnectRequested = true;
    pushLog('info', 'Manual ELM327 reconnect requested');
    res.json({ ok: true });
  });

  app.post('/api/sim-scenario', (req, res) => {
    const { scenario } = req.body as { scenario?: SimScenario };
    const allowed: SimScenario[] = ['normal', 'overheat', 'low_bat', 'low_map', 'overspeed'];
    if (scenario && allowed.includes(scenario)) {
      simScenario = scenario;
      pushLog('warn', `Simulation test scenario switched to: ${scenario}`);
      res.json({ ok: true, simScenario });
      return;
    }
    res.status(400).json({ ok: false, error: 'Invalid scenario' });
  });

  app.get('/api/stream', (req, res) => {
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');
    res.flushHeaders();

    clients.add(res);
    res.write(
      `event: status\ndata: ${JSON.stringify({
        code: lastStatusCode,
        detail: lastStatusDetail,
        mode: elmConfig.mode,
      })}\n\n`,
    );
    if (Object.keys(latestValues).length > 0) {
      res.write(`event: data\ndata: ${JSON.stringify(latestValues)}\n\n`);
    }
    for (const entry of recentLogs.slice(-40)) {
      res.write(`event: log\ndata: ${JSON.stringify(entry)}\n\n`);
    }

    req.on('close', () => {
      clients.delete(res);
    });
  });

  app.post('/api/codes', (_req, res) => {
    wantCodes = true;
    pushLog('elm', 'Requested ECU diagnostic trouble codes (Mode 03 / 07)');
    res.json({ ok: true });
  });

  if (!IS_PROD) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.join(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('/{*splat}', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`DUSTER OBD SCAN running on http://0.0.0.0:${PORT}`);
    void runTelemetryLoop();
  });
}

void startServer();
