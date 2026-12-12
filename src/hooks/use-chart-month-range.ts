"use client";

import { useState } from "react";
import { buildPreviousChartMonthBuckets, buildChartMonthBuckets, chartMonthRangeError, defaultChartMonthRange, type ChartMonthRange } from "@/lib/finance-chart-range";

export default function useChartMonthRange() {
  const [range, setRange] = useState(defaultChartMonthRange);
  const [draft, setDraft] = useState(range);
  const [error, setError] = useState("");
  const monthBuckets = buildChartMonthBuckets(range);
  function apply() {
    const problem = chartMonthRangeError(draft);
    if (problem) { setError(problem); return; }
    setRange({ ...draft });
    setError("");
  }
  function reset() {
    const recent = defaultChartMonthRange();
    setRange(recent); setDraft(recent); setError("");
  }
  function change(next: ChartMonthRange) { setDraft(next); setError(""); }
  return { draft, change, apply, reset, error, monthBuckets, previousMonthBuckets: buildPreviousChartMonthBuckets(range),
    label: monthBuckets[0].label + " – " + monthBuckets[monthBuckets.length - 1].label };
}
