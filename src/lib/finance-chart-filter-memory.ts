import { buildChartMonthPreset, CHART_MONTH_PRESETS, chartMonthRangeError, type ChartMonthPreset, type ChartMonthRange } from "@/lib/finance-chart-range";

export type ChartFilterMemory = { version: 1; range: ChartMonthRange; preset: ChartMonthPreset | null; category: string };
export type ChartCategoryOption = { value: string; label: string };

export function chartFilterMemoryKey(userId: string, pathname: string) {
  return `wealthwise:chart-filters:v1:${encodeURIComponent(userId)}:${encodeURIComponent(pathname)}`;
}

export function parseChartFilterMemory(raw: string, options: readonly ChartCategoryOption[], referenceDate = new Date()): ChartFilterMemory {
  const defaults: ChartFilterMemory = { version: 1, range: buildChartMonthPreset("LAST_6", referenceDate), preset: "LAST_6", category: "ALL" };
  try {
    const value: unknown = JSON.parse(raw);
    if (!value || typeof value !== "object" || !("version" in value) || value.version !== 1) return defaults;
    const record = value as Record<string, unknown>;
    const category = typeof record.category === "string" && options.some((option) => option.value === record.category) ? record.category : "ALL";
    const preset = CHART_MONTH_PRESETS.find((item) => item.value === record.preset)?.value;
    if (preset) return { version: 1, range: buildChartMonthPreset(preset, referenceDate), preset, category };
    if (record.preset !== null || !record.range || typeof record.range !== "object") return defaults;
    const range = record.range as Record<string, unknown>;
    if (typeof range.start !== "string" || typeof range.end !== "string") return defaults;
    const validated = { start: range.start, end: range.end };
    return chartMonthRangeError(validated) ? defaults : { version: 1, range: validated, preset: null, category };
  } catch {
    return defaults;
  }
}

const fallback = new Map<string, string>();
const listeners = new Map<string, Set<() => void>>();

export function readChartFilterMemory(key: string): string {
  if (typeof window === "undefined") return "";
  if (fallback.has(key)) return fallback.get(key)!;
  try { return window.localStorage.getItem(key) ?? ""; }
  catch { return fallback.get(key) ?? ""; }
}

export function writeChartFilterMemory(key: string, value: ChartFilterMemory | null) {
  if (typeof window === "undefined") return;
  const raw = value === null ? "" : JSON.stringify(value);
  try {
    if (raw) window.localStorage.setItem(key, raw); else window.localStorage.removeItem(key);
    fallback.delete(key);
  } catch { fallback.set(key, raw); }
  listeners.get(key)?.forEach((listener) => listener());
}

export function subscribeChartFilterMemory(key: string, listener: () => void) {
  const group = listeners.get(key) ?? new Set<() => void>();
  group.add(listener); listeners.set(key, group);
  const onStorage = (event: StorageEvent) => {
    if (event.key === key || event.key === null) { fallback.delete(key); listener(); }
  };
  window.addEventListener("storage", onStorage);
  return () => {
    group.delete(listener);
    if (group.size === 0) listeners.delete(key);
    window.removeEventListener("storage", onStorage);
  };
}
