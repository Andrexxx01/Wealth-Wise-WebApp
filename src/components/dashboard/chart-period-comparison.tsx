import { buildChartPeriodComparison } from "@/lib/finance-chart-comparison";
import type { ChartSummaryMonth } from "@/lib/finance-chart-summary";
import { formatCurrency } from "@/lib/formatters";
import type { UserCurrency } from "@/types/user-subscription";

export default function ChartPeriodComparison({ months, previousMonths, currency }: {
  months: ChartSummaryMonth[];
  previousMonths: ChartSummaryMonth[] | null;
  currency: UserCurrency;
}) {
  const rows = buildChartPeriodComparison(months, previousMonths);
  const range = (items: ChartSummaryMonth[]) => `${items[0].label} – ${items[items.length - 1].label}`;
  return (
    <section aria-label="Previous period comparison" className="mt-6 space-y-3 text-sm text-slate-600">
      <h3 className="font-semibold text-slate-900">Previous period comparison · {currency}</h3>
      {rows && previousMonths ? <>
        <p>Selected: {range(months)}. Previous: {range(previousMonths)}.</p>
        <p className="text-slate-500">Equal-length month ranges, using the same category and display currency rates. Percentage is unavailable when the previous total is zero. CSV exports the selected range only.</p>
        {rows.map((row) => <div key={row.label} className="rounded-2xl border border-slate-200 p-4">
          <h4 className="mb-3 font-semibold text-slate-900">{row.label}</h4>
          <dl className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <div><dt>Selected total</dt><dd className="mt-1 break-words font-semibold">{formatCurrency(row.current, currency)}</dd></div>
            <div><dt>Previous total</dt><dd className="mt-1 break-words font-semibold">{formatCurrency(row.previous, currency)}</dd></div>
            <div><dt>Change</dt><dd className="mt-1 break-words font-semibold">{row.difference > 0 ? "+" : ""}{formatCurrency(row.difference, currency)}</dd></div>
            <div><dt>Change (%)</dt><dd className="mt-1 font-semibold">{row.percentage === null ? "—" : `${row.percentage > 0 ? "+" : ""}${row.percentage.toFixed(2)}%`}</dd></div>
          </dl>
        </div>)}
      </> : <p role="status">Previous-period comparison unavailable. A valid preceding range and complete amounts and currency rates are required.</p>}
    </section>
  );
}
