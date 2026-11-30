/**
 * All backend calls for the Universal Test Station live here.
 * USE_MOCK = true serves in-browser mock data; set it to false (or VITE_USE_MOCK_API=false)
 * once a backend implements these endpoints.
 */
export const USE_MOCK = import.meta.env["VITE_USE_MOCK_API"] !== "false";
const API_BASE = (import.meta.env["VITE_API_BASE"] as string | undefined) ?? "";

export type Verdict = "PASS" | "FAIL";
export type DeviceKind = "rf" | "power" | "control";

export interface Device {
  id: string;
  name: string;
  model: string;
  kind: DeviceKind;
  online: boolean;
  lastResult: Verdict | null;
  lastTestedAt: string | null;
}

export interface LogLine {
  t: number; // ms since start
  level: "INFO" | "WARN" | "ERROR" | "OK";
  text: string;
}

export interface TestStatus {
  id: string;
  deviceId: string;
  state: "running" | "completed" | "aborted";
  progress: number; // 0..1
  elapsedMs: number;
  step: string;
  logs: LogLine[];
}

export interface Measurement {
  name: string;
  value: number;
  unit: string;
  min: number;
  max: number;
  pass: boolean;
}

export interface TestResult {
  id: string;
  deviceId: string;
  deviceName: string;
  verdict: Verdict;
  operator: string;
  startedAt: string;
  finishedAt: string;
  durationMs: number;
  measurements: Measurement[];
}

export interface HistoryEntry {
  id: string;
  deviceId: string;
  deviceName: string;
  startedAt: string;
  verdict: Verdict;
  operator: string;
}

async function http<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    headers: { "Content-Type": "application/json" },
    ...init,
  });
  if (!res.ok) throw new Error(`API ${path} failed: ${res.status}`);
  return (await res.json()) as T;
}

/* ------------------------------ Public API ------------------------------ */

/** GET /api/devices */
export function getDevices(): Promise<Device[]> {
  return USE_MOCK ? mock.getDevices() : http("/api/devices");
}

/** POST /api/tests/start {deviceId} */
export function startTest(deviceId: string): Promise<{ testId: string }> {
  return USE_MOCK
    ? mock.startTest(deviceId)
    : http("/api/tests/start", { method: "POST", body: JSON.stringify({ deviceId }) });
}

/** GET /api/tests/{id}/status */
export function getTestStatus(id: string): Promise<TestStatus> {
  return USE_MOCK ? mock.getTestStatus(id) : http(`/api/tests/${encodeURIComponent(id)}/status`);
}

/** GET /api/tests/{id}/result */
export function getTestResult(id: string): Promise<TestResult> {
  return USE_MOCK ? mock.getTestResult(id) : http(`/api/tests/${encodeURIComponent(id)}/result`);
}

/** GET /api/tests/history */
export function getHistory(): Promise<HistoryEntry[]> {
  return USE_MOCK ? mock.getHistory() : http("/api/tests/history");
}

/** POST /api/tests/{id}/stop — extra endpoint needed by the Stop button */
export function stopTest(id: string): Promise<{ ok: boolean }> {
  return USE_MOCK
    ? mock.stopTest(id)
    : http(`/api/tests/${encodeURIComponent(id)}/stop`, { method: "POST" });
}

/** System health for the top bar (database connection). */
export function getSystemStatus(): Promise<{ database: boolean }> {
  return USE_MOCK ? Promise.resolve({ database: true }) : http("/api/system/status");
}

/* ------------------------------ Mock layer ------------------------------ */

export const OPERATOR = "王小明";
const TEST_DURATION_MS = 18000;

const DEVICES: Device[] = [
  { id: "dev-a", name: "Device A", model: "RF 收發模組 RX-210", kind: "rf", online: true, lastResult: "PASS", lastTestedAt: "2026-11-29T13:42:00+08:00" },
  { id: "dev-b", name: "Device B", model: "電源供應單元 PSU-48", kind: "power", online: true, lastResult: "FAIL", lastTestedAt: "2026-11-29T11:08:00+08:00" },
  { id: "dev-c", name: "Device C", model: "控制主板 CB-7", kind: "control", online: false, lastResult: "PASS", lastTestedAt: "2026-11-28T16:25:00+08:00" },
];

const SPECS: Record<DeviceKind, Omit<Measurement, "value" | "pass">[]> = {
  rf: [
    { name: "輸出功率", unit: "dBm", min: 27, max: 30 },
    { name: "中心頻率偏移", unit: "kHz", min: -5, max: 5 },
    { name: "駐波比 VSWR", unit: "", min: 1, max: 1.5 },
    { name: "接收靈敏度", unit: "dBm", min: -110, max: -98 },
    { name: "相位雜訊", unit: "dBc/Hz", min: -120, max: -95 },
  ],
  power: [
    { name: "輸出電壓", unit: "V", min: 47.5, max: 48.5 },
    { name: "漣波雜訊", unit: "mVpp", min: 0, max: 120 },
    { name: "轉換效率", unit: "%", min: 90, max: 100 },
    { name: "負載調整率", unit: "%", min: 0, max: 1 },
    { name: "溫升", unit: "°C", min: 0, max: 35 },
  ],
  control: [
    { name: "核心電壓", unit: "V", min: 1.14, max: 1.26 },
    { name: "時脈頻率", unit: "MHz", min: 99.9, max: 100.1 },
    { name: "CAN 通訊錯誤率", unit: "%", min: 0, max: 0.01 },
    { name: "待機電流", unit: "mA", min: 0, max: 85 },
    { name: "開機時間", unit: "ms", min: 0, max: 1200 },
  ],
};

const STEPS: { at: number; level: LogLine["level"]; text: string; step: string }[] = [
  { at: 0, level: "INFO", text: "初始化測試序列…", step: "初始化" },
  { at: 600, level: "INFO", text: "建立裝置連線 (VISA TCPIP0::192.168.10.21)", step: "初始化" },
  { at: 1500, level: "OK", text: "裝置識別碼確認", step: "初始化" },
  { at: 2500, level: "INFO", text: "載入測試規格 rev.4.2", step: "自我檢查" },
  { at: 3600, level: "INFO", text: "執行儀器自我校正…", step: "自我檢查" },
  { at: 5000, level: "OK", text: "校正完成，偏差 0.02%", step: "自我檢查" },
  { at: 6200, level: "INFO", text: "量測項目 1/5 開始", step: "量測" },
  { at: 7600, level: "INFO", text: "量測項目 2/5 開始", step: "量測" },
  { at: 9000, level: "WARN", text: "環境溫度 31.8°C，接近上限", step: "量測" },
  { at: 10200, level: "INFO", text: "量測項目 3/5 開始", step: "量測" },
  { at: 11800, level: "INFO", text: "量測項目 4/5 開始", step: "量測" },
  { at: 13400, level: "INFO", text: "量測項目 5/5 開始", step: "量測" },
  { at: 15000, level: "INFO", text: "比對規格界限…", step: "分析" },
  { at: 16500, level: "INFO", text: "產生測試報告", step: "分析" },
  { at: 17600, level: "INFO", text: "釋放裝置連線", step: "完成" },
];

interface Run {
  id: string;
  deviceId: string;
  startedAt: number;
  stoppedAt: number | null;
  verdict: Verdict;
}
const runs = new Map<string, Run>();

function hash(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
}
function rng(seed: number) {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function buildMeasurements(id: string, kind: DeviceKind, verdict: Verdict): Measurement[] {
  const r = rng(hash(id));
  const failIdx = verdict === "FAIL" ? Math.floor(r() * 5) : -1;
  return SPECS[kind].map((s, i) => {
    const span = s.max - s.min;
    const value = i === failIdx ? s.max + span * (0.05 + r() * 0.2) : s.min + span * (0.2 + r() * 0.6);
    const digits = span < 0.1 ? 4 : span < 2 ? 3 : 2;
    const v = Number(value.toFixed(digits));
    return { ...s, value: v, pass: v >= s.min && v <= s.max };
  });
}

const HISTORY_SEED: HistoryEntry[] = (() => {
  const ops = ["王小明", "陳怡君", "林志豪", "張雅婷"];
  const out: HistoryEntry[] = [];
  const base = Date.parse("2026-11-29T14:30:00+08:00");
  for (let i = 0; i < 28; i++) {
    const d = DEVICES[i % 3];
    if (!d) continue;
    const r = rng(i + 7);
    out.push({
      id: `T-2611-${String(1000 - i).padStart(4, "0")}`,
      deviceId: d.id,
      deviceName: d.name,
      startedAt: new Date(base - i * 2.7 * 3600_000 - Math.floor(r() * 40) * 60_000).toISOString(),
      verdict: r() < 0.22 ? "FAIL" : "PASS",
      operator: ops[i % ops.length] ?? OPERATOR,
    });
  }
  return out;
})();
const sessionHistory: HistoryEntry[] = [];

const delay = <T,>(v: T, ms = 150) => new Promise<T>((res) => setTimeout(() => res(v), ms));

const mock = {
  getDevices: () => delay(DEVICES.map((d) => ({ ...d }))),
  startTest(deviceId: string) {
    const d = DEVICES.find((x) => x.id === deviceId);
    if (!d) return Promise.reject(new Error("找不到裝置"));
    if (!d.online) return Promise.reject(new Error("裝置離線，無法開始測試"));
    const n = Math.floor(Date.now() / 1000) % 10000;
    const id = `T-${new Date().toISOString().slice(2, 7).replace("-", "")}-${String(n).padStart(4, "0")}-${crypto.randomUUID().slice(0, 4)}`;
    runs.set(id, { id, deviceId, startedAt: Date.now(), stoppedAt: null, verdict: Math.random() < 0.7 ? "PASS" : "FAIL" });
    return delay({ testId: id }, 300);
  },
  getTestStatus(id: string): Promise<TestStatus> {
    const run = runs.get(id);
    if (!run) return Promise.reject(new Error("找不到測試"));
    const now = run.stoppedAt ?? Date.now();
    const elapsedMs = Math.min(now - run.startedAt, TEST_DURATION_MS);
    const done = elapsedMs >= TEST_DURATION_MS;
    const shown = STEPS.filter((s) => s.at <= elapsedMs);
    const logs: LogLine[] = shown.map((s) => ({ t: s.at, level: s.level, text: s.text }));
    if (run.stoppedAt) logs.push({ t: elapsedMs, level: "ERROR", text: "操作員中止測試" });
    else if (done) logs.push({ t: TEST_DURATION_MS, level: run.verdict === "PASS" ? "OK" : "ERROR", text: `測試完成：${run.verdict}` });
    const state = run.stoppedAt ? "aborted" : done ? "completed" : "running";
    if (state === "completed") recordHistory(run);
    return delay({ id, deviceId: run.deviceId, state, progress: elapsedMs / TEST_DURATION_MS, elapsedMs, step: shown.at(-1)?.step ?? "初始化", logs }, 60);
  },
  getTestResult(id: string): Promise<TestResult> {
    const run = runs.get(id);
    if (run) {
      const d = DEVICES.find((x) => x.id === run.deviceId);
      if (!d) return Promise.reject(new Error("找不到裝置"));
      return delay({
        id, deviceId: d.id, deviceName: d.name, verdict: run.verdict, operator: OPERATOR,
        startedAt: new Date(run.startedAt).toISOString(),
        finishedAt: new Date(run.startedAt + TEST_DURATION_MS).toISOString(),
        durationMs: TEST_DURATION_MS,
        measurements: buildMeasurements(id, d.kind, run.verdict),
      });
    }
    const h = HISTORY_SEED.find((x) => x.id === id);
    if (!h) return Promise.reject(new Error("找不到測試結果"));
    const d = DEVICES.find((x) => x.id === h.deviceId);
    if (!d) return Promise.reject(new Error("找不到裝置"));
    return delay({
      ...h, durationMs: TEST_DURATION_MS,
      finishedAt: new Date(Date.parse(h.startedAt) + TEST_DURATION_MS).toISOString(),
      measurements: buildMeasurements(id, d.kind, h.verdict),
    });
  },
  getHistory: () => delay([...sessionHistory, ...HISTORY_SEED]),
  stopTest(id: string) {
    const run = runs.get(id);
    if (run && !run.stoppedAt) run.stoppedAt = Date.now();
    return delay({ ok: true });
  },
};

function recordHistory(run: Run) {
  if (sessionHistory.some((h) => h.id === run.id)) return;
  const d = DEVICES.find((x) => x.id === run.deviceId);
  if (!d) return;
  d.lastResult = run.verdict;
  d.lastTestedAt = new Date(run.startedAt + TEST_DURATION_MS).toISOString();
  sessionHistory.unshift({ id: run.id, deviceId: d.id, deviceName: d.name, startedAt: new Date(run.startedAt).toISOString(), verdict: run.verdict, operator: OPERATOR });
}
