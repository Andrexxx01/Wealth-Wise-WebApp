"use client";

import { useState } from "react";
import { buildChartMonthPreset, type ChartMonthPreset, buildPreviousChartMonthBuckets, buildChartMonthBuckets, chartMonthRangeError, defaultChartMonthRange, type ChartMonthRange } from "@/lib/finance-chart-range";

export default function useChartMonthRange() {
  const [range, setRange] = useState(defaultChartMonthRange);
  const [draft, setDraft] = useState(range);
  const [error, setError] = useState("");
  const [activePreset, setActivePreset] = useState<ChartMonthPreset | null>("LAST_6");
  const monthBuckets = buildChartMonthBuckets(range);
  function apply() {
    const problem = chartMonthRangeError(draft);
    if (problem) { setError(problem); return; }
    setRange({ ...draft });
    setActivePreset(null);
    setError("");
  }
  function choosePreset(preset: ChartMonthPreset) {
    const selected = buildChartMonthPreset(preset);
    setRange(selected); setDraft(selected); setActivePreset(preset); setError("");
  }
  function reset() { choosePreset("LAST_6"); }
  function change(next: ChartMonthRange) { setDraft(next); setError(""); }
  return { draft, change, apply, reset, error, activePreset, choosePreset, monthBuckets, previousMonthBuckets: buildPreviousChartMonthBuckets(range),
    label: monthBuckets[0].label + " – " + monthBuckets[monthBuckets.length - 1].label };
}
