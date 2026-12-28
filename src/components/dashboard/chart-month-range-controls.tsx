"use client";

import { useId } from "react";
import { CHART_MONTH_PRESETS } from "@/lib/finance-chart-range";
import { Button } from "@/components/ui/button";
import type useChartMonthRange from "@/hooks/use-chart-month-range";

export default function ChartMonthRangeControls({ range }: { range: ReturnType<typeof useChartMonthRange> }) {
  const id = useId();
  return (
    <div className="ww-range-controls mb-5 space-y-3">
      <div role="group" aria-label="Quick chart ranges" className="flex flex-wrap gap-2">
        {CHART_MONTH_PRESETS.map((preset) => (
          <Button key={preset.value} type="button"
            variant={range.activePreset === preset.value ? "default" : "outline"}
            aria-pressed={range.activePreset === preset.value}
            onClick={() => range.choosePreset(preset.value)}>
            {preset.label}
          </Button>
        ))}
      </div>
      <details className="ww-chart-disclosure" open={range.error ? true : undefined}>
      <summary>Custom dates & filter options</summary>
      <div className="ww-disclosure-body">
      <div role="group" aria-label="Chart month range" className="flex flex-wrap items-end gap-3">
        <label className="text-sm font-semibold text-slate-900" htmlFor={id + "-start"}>From month
          <input id={id + "-start"} type="month" value={range.draft.start} onChange={(e) => range.change({ ...range.draft, start: e.target.value })} className="mt-2 block max-w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-slate-900" />
        </label>
        <label className="text-sm font-semibold text-slate-900" htmlFor={id + "-end"}>To month
          <input id={id + "-end"} type="month" value={range.draft.end} onChange={(e) => range.change({ ...range.draft, end: e.target.value })} className="mt-2 block max-w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-slate-900" />
        </label>
        <Button type="button" onClick={range.apply}>Apply</Button>
        <Button type="button" variant="outline" onClick={range.reset}>Reset filters</Button>
      </div>
      <p className="text-xs text-slate-500">Applied filters are remembered in this browser for your account and this page. Reset restores all categories and the last 6 months.</p>
      <p className="text-xs text-slate-500">Up to 120 months. Scroll the chart horizontally for longer ranges.</p>
      <p className="text-xs text-slate-500">Quick ranges apply immediately. Custom month changes require Apply; the current month may be incomplete.</p>
      </div></details>
      {range.error && <p role="alert" className="text-sm text-red-600">{range.error}</p>}
    </div>
  );
}
