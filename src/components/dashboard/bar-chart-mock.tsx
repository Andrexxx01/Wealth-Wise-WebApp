"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { chartHistoryHref, type ChartHistoryTarget } from "@/lib/finance-chart-history";
import { useState } from "react";
import ChartPeriodComparison from "@/components/dashboard/chart-period-comparison";
import ChartRangeSummary from "@/components/dashboard/chart-range-summary";
import { Button } from "@/components/ui/button";
import { buildMonthlyChartCsv, canExportMonthlyChart, monthlyChartCsvFilename } from "@/lib/finance-chart-csv";
import { formatCurrency } from "@/lib/formatters";
import type { UserCurrency } from "@/types/user-subscription";
import type { BarChartMockProps, GroupedBarChartMockProps } from "@/types/ui";

type Series = { label: string; height: number; amount?: number };
type Month = { month?: string; label: string; series: Series[] };

function MonthlyBars({ months, currency, previousMonths, historyTargets = [] }: { months: Month[]; currency: UserCurrency; previousMonths?: Month[] | null; historyTargets?: ChartHistoryTarget[] }) {
  const router = useRouter();
  const linksFor = (month: Month) => historyTargets.flatMap((target) => {
    const href = chartHistoryHref(month.month, target);
    return href ? [{ href, label: target.kind === "loans" ? "View payments" : target.kind === "investments" ? "View Buy/Open transactions" : `View ${target.kind} records` }] : [];
  });
  const [selectedLabel, setSelectedLabel] = useState<string | null>(null);
  const [exportMessage, setExportMessage] = useState("");
  const [exportError, setExportError] = useState("");
  const exportReady = canExportMonthlyChart(months);

  function downloadCsv() {
    setExportMessage("");
    setExportError("");
    try {
      const blob = new Blob([buildMonthlyChartCsv(months, currency)], { type: "text/csv;charset=utf-8" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      try {
        link.href = url;
        link.download = monthlyChartCsvFilename(months, currency);
        document.body.appendChild(link);
        link.click();
      } finally {
        link.remove();
        window.setTimeout(() => URL.revokeObjectURL(url), 60000);
      }
      setExportMessage("Download requested. Check your browser downloads.");
    } catch {
      setExportError("Unable to export this chart. Please try again.");
    }
  }

  const selected = months.find((month) => month.label === selectedLabel);
  const describe = (month: Month) => `${month.label}: ${month.series.map((series) =>
    `${series.label} ${series.amount === undefined ? "Unavailable" : `${formatCurrency(series.amount, currency)} ${currency}`}`,
  ).join(", ")}`;

  return (
    <div className="rounded-[28px] bg-slate-50 p-6">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-slate-500">{historyTargets.length === 1 ? "Hover or focus for amounts. Click a month to open matching history." : "Select a month for amounts and matching history links."}</p>
        <Button type="button" variant="outline" onClick={downloadCsv} disabled={!exportReady}>Export chart CSV</Button>
      </div>
      <p className="mb-4 text-sm text-slate-500">CSV includes all months in the displayed range, including zero values. Amounts use {currency}.</p>
      {exportMessage && <p role="status" className="mb-4 text-sm text-emerald-600">{exportMessage}</p>}
      {exportError && <p role="alert" className="mb-4 text-sm text-red-600">{exportError}</p>}
      <div className="overflow-x-auto pb-2">
        <div className="flex h-72 gap-4" style={{ minWidth: months.length > 6 ? months.length * 72 : undefined }}>
          {months.map((month) => (
            <button
              key={month.label}
              type="button"
              aria-label={describe(month) + (historyTargets.length === 1 ? ". Open matching history" : "")}
              aria-pressed={selected?.label === month.label}
              onMouseEnter={() => setSelectedLabel(month.label)}
              onFocus={() => setSelectedLabel(month.label)}
              onClick={() => { setSelectedLabel(month.label); const links = linksFor(month); if (links.length === 1) router.push(links[0].href); }}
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
          <div className="mt-2 flex flex-wrap gap-3">{linksFor(selected).map((link) => <Link key={link.href} href={link.href} prefetch={false} className="font-semibold text-emerald-700 underline underline-offset-4">{link.label}</Link>)}</div>
        </> : <p>Select a month to see its values.</p>}
      </div>
      <ChartRangeSummary months={months} currency={currency} />
      {previousMonths !== undefined && <ChartPeriodComparison months={months} previousMonths={previousMonths} currency={currency} />}
      {months[0]?.series.length > 1 && <div className="mt-6 flex flex-wrap items-center gap-6 text-sm text-slate-600">
        {months[0].series.map((series, index) => <div key={series.label} className="flex items-center gap-2"><span className={`h-3 w-3 rounded-full ${index === 0 ? "bg-emerald-500" : "bg-slate-300"}`} />{series.label}</div>)}
      </div>}
    </div>
  );
}

export function BarChartMock({ data, previousData, historyTargets, currency = "USD", label = "Amount" }: BarChartMockProps) {
  const toMonths = (items: typeof data) => items.map((item) => ({ month: item.month, label: item.label, series: [{ label, height: item.value, amount: item.amount }] }));
  return <MonthlyBars historyTargets={historyTargets} currency={currency} months={toMonths(data)} previousMonths={previousData == null ? previousData : toMonths(previousData)} />;
}

export function GroupedBarChartMock({ data, previousData, historyTargets, currency = "USD", primaryLabel = "Income", secondaryLabel = "Expense" }: GroupedBarChartMockProps) {
  const toMonths = (items: typeof data) => items.map((item) => ({ month: item.month, label: item.label, series: [
    { label: primaryLabel, height: item.primaryValue, amount: item.primaryAmount },
    { label: secondaryLabel, height: item.secondaryValue, amount: item.secondaryAmount },
  ] }));
  return <MonthlyBars historyTargets={historyTargets} currency={currency} months={toMonths(data)} previousMonths={previousData == null ? previousData : toMonths(previousData)} />;
}
