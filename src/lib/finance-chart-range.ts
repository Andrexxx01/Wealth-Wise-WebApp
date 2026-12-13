import { buildRecentFinanceMonthBuckets, type FinanceMonthBucket } from "@/lib/finance-period";

export type ChartMonthRange = { start: string; end: string };
export const MAX_CHART_MONTHS = 120;

function monthIndex(value: string): number | null {
  if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(value) || value.startsWith("0000")) return null;
  return Number(value.slice(0, 4)) * 12 + Number(value.slice(5)) - 1;
}

export function chartMonthRangeError(range: ChartMonthRange): string | null {
  const start = monthIndex(range.start), end = monthIndex(range.end);
  if (start === null || end === null) return "Choose a valid start and end month.";
  if (start > end) return "Start month must not be after end month.";
  if (end - start + 1 > MAX_CHART_MONTHS) return "Choose up to 120 months per chart.";
  return null;
}

export function defaultChartMonthRange(referenceDate = new Date()): ChartMonthRange {
  const buckets = buildRecentFinanceMonthBuckets(referenceDate);
  return { start: buckets[0].key, end: buckets[buckets.length - 1].key };
}

export function buildChartMonthBuckets(range: ChartMonthRange): FinanceMonthBucket[] {
  const error = chartMonthRangeError(range);
  if (error) throw new Error(error);
  const start = monthIndex(range.start)!, end = monthIndex(range.end)!;
  return Array.from({ length: end - start + 1 }, (_, offset) => {
    const index = start + offset, year = Math.floor(index / 12), month = index % 12;
    const date = new Date(0);
    date.setUTCFullYear(year, month, 1);
    const label = date.toLocaleString("en-US", { month: "short", timeZone: "UTC" });
    return { key: String(year).padStart(4, "0") + "-" + String(month + 1).padStart(2, "0"), label: label + " '" + String(year).padStart(4, "0").slice(-2) };
  });
}

export function buildPreviousChartMonthBuckets(range: ChartMonthRange): FinanceMonthBucket[] {
  if (chartMonthRangeError(range)) return [];
  const start = monthIndex(range.start)!, end = monthIndex(range.end)!;
  const count = end - start + 1;
  if (start - count < 12) return [];
  const key = (index: number) => `${String(Math.floor(index / 12)).padStart(4, "0")}-${String(index % 12 + 1).padStart(2, "0")}`;
  return buildChartMonthBuckets({ start: key(start - count), end: key(start - 1) });
}

export const CHART_MONTH_PRESETS = [
  { value: "THIS_MONTH", label: "This month" },
  { value: "LAST_3", label: "Last 3 months" },
  { value: "LAST_6", label: "Last 6 months" },
  { value: "LAST_12", label: "Last 12 months" },
  { value: "THIS_YEAR", label: "This year" },
] as const;

export type ChartMonthPreset = (typeof CHART_MONTH_PRESETS)[number]["value"];

export function buildChartMonthPreset(preset: ChartMonthPreset, referenceDate = new Date()): ChartMonthRange {
  if (!CHART_MONTH_PRESETS.some((item) => item.value === preset) || Number.isNaN(referenceDate.getTime())) {
    throw new Error("Choose a valid chart preset and reference date.");
  }
  const end = referenceDate.getFullYear() * 12 + referenceDate.getMonth();
  const count = preset === "LAST_3" ? 3 : preset === "LAST_6" ? 6 : preset === "LAST_12" ? 12 : 1;
  const start = preset === "THIS_YEAR" ? referenceDate.getFullYear() * 12 : end - count + 1;
  const key = (index: number) => `${String(Math.floor(index / 12)).padStart(4, "0")}-${String(index % 12 + 1).padStart(2, "0")}`;
  const range = { start: key(start), end: key(end) };
  const error = chartMonthRangeError(range);
  if (error) throw new Error(error);
  return range;
}
