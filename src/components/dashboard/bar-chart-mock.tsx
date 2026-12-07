"use client";

import { useState } from "react";
import { formatCurrency } from "@/lib/formatters";
import type { UserCurrency } from "@/types/user-subscription";
import type { BarChartMockProps, GroupedBarChartMockProps } from "@/types/ui";

type Series = { label: string; height: number; amount?: number };
type Month = { label: string; series: Series[] };

function MonthlyBars({ months, currency }: { months: Month[]; currency: UserCurrency }) {
  const [selectedLabel, setSelectedLabel] = useState<string | null>(null);
  const selected = months.find((month) => month.label === selectedLabel);
  const describe = (month: Month) => `${month.label}: ${month.series.map((series) =>
    `${series.label} ${series.amount === undefined ? "Unavailable" : `${formatCurrency(series.amount, currency)} ${currency}`}`,
  ).join(", ")}`;

  return (
    <div className="rounded-[28px] bg-slate-50 p-6">
      <p className="mb-4 text-sm text-slate-500">Hover, tap, or focus a month to view its amounts.</p>
      <div className="overflow-x-auto pb-2">
        <div className="flex h-72 gap-4" style={{ minWidth: months.length > 6 ? months.length * 72 : undefined }}>
          {months.map((month) => (
            <button
              key={month.label}
              type="button"
              aria-label={describe(month)}
              aria-pressed={selected?.label === month.label}
              onMouseEnter={() => setSelectedLabel(month.label)}
              onFocus={() => setSelectedLabel(month.label)}
              onClick={() => setSelectedLabel(month.label)}
              onKeyDown={(event) => { if (event.key === "Escape") setSelectedLabel(null); }}
              className="flex h-full min-w-0 flex-1 flex-col items-center gap-3 rounded-lg outline-offset-4 focus-visible:outline-2 focus-visible:outline-emerald-500"
            >
              <span className="flex min-h-0 w-full flex-1 items-end justify-center gap-1">
                {month.series.map((series, index) => (
                  <span key={series.label} className={`w-full rounded-t-2xl ${index === 0 ? "bg-emerald-500" : "bg-slate-300"}`} style={{ height: `${series.height}%` }} />
                ))}
              </span>
              <span className="shrink-0 whitespace-nowrap text-sm font-medium text-slate-500">{month.label}</span>
            </button>
          ))}
        </div>
      </div>
      <div aria-live="polite" aria-atomic="true" className="mt-4 min-h-20 rounded-2xl border border-slate-200 p-3 text-sm text-slate-600">
        {selected ? <>
          <p className="font-semibold">{selected.label}</p>
          {selected.series.map((series) => <p key={series.label}>{series.label}: {series.amount === undefined ? "Unavailable" : `${formatCurrency(series.amount, currency)} ${currency}`}</p>)}
        </> : <p>Select a month to see its values.</p>}
      </div>
      {months[0]?.series.length > 1 && <div className="mt-6 flex flex-wrap items-center gap-6 text-sm text-slate-600">
        {months[0].series.map((series, index) => <div key={series.label} className="flex items-center gap-2"><span className={`h-3 w-3 rounded-full ${index === 0 ? "bg-emerald-500" : "bg-slate-300"}`} />{series.label}</div>)}
      </div>}
    </div>
  );
}

export function BarChartMock({ data, currency = "USD", label = "Amount" }: BarChartMockProps) {
  return <MonthlyBars currency={currency} months={data.map((item) => ({ label: item.label, series: [{ label, height: item.value, amount: item.amount }] }))} />;
}

export function GroupedBarChartMock({ data, currency = "USD", primaryLabel = "Income", secondaryLabel = "Expense" }: GroupedBarChartMockProps) {
  return <MonthlyBars currency={currency} months={data.map((item) => ({ label: item.label, series: [
    { label: primaryLabel, height: item.primaryValue, amount: item.primaryAmount },
    { label: secondaryLabel, height: item.secondaryValue, amount: item.secondaryAmount },
  ] }))} />;
}
