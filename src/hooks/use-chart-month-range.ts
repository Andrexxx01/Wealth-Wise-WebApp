"use client";

import { useCallback, useState, useSyncExternalStore } from "react";
import { usePathname } from "next/navigation";
import { useCurrentUser } from "@/features/auth/components/current-user-provider";
import { buildChartMonthPreset, type ChartMonthPreset, buildPreviousChartMonthBuckets, buildChartMonthBuckets, chartMonthRangeError, type ChartMonthRange } from "@/lib/finance-chart-range";
import { chartFilterMemoryKey, parseChartFilterMemory, readChartFilterMemory, writeChartFilterMemory, subscribeChartFilterMemory, type ChartCategoryOption } from "@/lib/finance-chart-filter-memory";

const serverSnapshot = () => "";

export default function useChartMonthRange(categoryOptions: readonly ChartCategoryOption[] = []) {
  const { currentUser } = useCurrentUser();
  const pathname = usePathname();
  const key = chartFilterMemoryKey(currentUser.id, pathname);
  const subscribe = useCallback((listener: () => void) => subscribeChartFilterMemory(key, listener), [key]);
  const getSnapshot = useCallback(() => readChartFilterMemory(key), [key]);
  const raw = useSyncExternalStore(subscribe, getSnapshot, serverSnapshot);
  const applied = parseChartFilterMemory(raw, categoryOptions);
  const signature = `${key}:${applied.range.start}:${applied.range.end}:${applied.preset}`;
  const [editing, setEditing] = useState<{ signature: string; value: ChartMonthRange } | null>(null);
  const [problem, setProblem] = useState<{ key: string; message: string } | null>(null);
  const draft = editing?.signature === signature ? editing.value : applied.range;
  const error = problem?.key === key ? problem.message : "";
  const monthBuckets = buildChartMonthBuckets(applied.range);
  const current = () => parseChartFilterMemory(readChartFilterMemory(key), categoryOptions);

  function apply() {
    const message = chartMonthRangeError(draft);
    if (message) { setProblem({ key, message }); return; }
    writeChartFilterMemory(key, { ...current(), range: { ...draft }, preset: null });
    setEditing(null); setProblem(null);
  }
  function choosePreset(preset: ChartMonthPreset) {
    const range = buildChartMonthPreset(preset);
    writeChartFilterMemory(key, { ...current(), range, preset });
    setEditing(null); setProblem(null);
  }
  function changeCategory(category: string) {
    if (category !== "ALL" && !categoryOptions.some((option) => option.value === category)) return;
    writeChartFilterMemory(key, { ...current(), category });
  }
  function reset() {
    writeChartFilterMemory(key, null);
    setEditing(null); setProblem(null);
  }
  function change(value: ChartMonthRange) { setEditing({ signature, value }); setProblem(null); }
  return { draft, change, apply, reset, error, activePreset: applied.preset, choosePreset,
    category: applied.category, changeCategory, monthBuckets,
    previousMonthBuckets: buildPreviousChartMonthBuckets(applied.range),
    label: monthBuckets[0].label + " – " + monthBuckets[monthBuckets.length - 1].label };
}
