import { buildMonthlyChartSummary, type ChartSummaryMonth } from "@/lib/finance-chart-summary";
import { formatCurrency } from "@/lib/formatters";
import type { UserCurrency } from "@/types/user-subscription";

function extremeMonths(months: string[]) {
  return months.length === 1 ? months[0] : `${months[0]} (+${months.length - 1} tied months)`;
}

export default function ChartRangeSummary({ months, currency }: {
  months: ChartSummaryMonth[];
  currency: UserCurrency;
}) {
  const summary = buildMonthlyChartSummary(months);
  if (!summary) return null;
  return (
    <section aria-label="Selected chart range summary" className="mt-6 space-y-4 text-sm text-slate-600">
      <div>
        <h3 className="font-semibold text-slate-900">Selected range summary · {currency}</h3>
        <p className="mt-1 text-slate-500">Based on {summary.monthCount} displayed {summary.monthCount === 1 ? "month" : "months"}. Averages include months with zero activity.</p>
      </div>
      {summary.series.map((series) => (
        <div key={series.label} className="rounded-2xl border border-slate-200 p-4">
          <h4 className="mb-3 font-semibold text-slate-900">{series.label}</h4>
          <dl className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <div><dt>Total</dt><dd className="mt-1 break-words font-semibold">{formatCurrency(series.total, currency)}</dd></div>
            <div><dt>Monthly average</dt><dd className="mt-1 break-words font-semibold">{formatCurrency(series.average, currency)}</dd></div>
            <div>
              <dt>Highest month</dt><dd className="mt-1 break-words font-semibold">{formatCurrency(series.highest.amount, currency)}</dd>
              <dd className="mt-1 text-slate-500">{extremeMonths(series.highest.months)}</dd>
            </div>
            <div>
              <dt>Lowest month</dt><dd className="mt-1 break-words font-semibold">{formatCurrency(series.lowest.amount, currency)}</dd>
              <dd className="mt-1 text-slate-500">{extremeMonths(series.lowest.months)}</dd>
            </div>
          </dl>
        </div>
      ))}
      {summary.incomeExpenseDifference !== null && <div className="rounded-2xl border border-slate-200 p-4">
        <p className="font-semibold">Income minus Expense</p>
        <p className={`mt-1 break-words font-semibold ${summary.incomeExpenseDifference < 0 ? "text-red-600" : "text-emerald-600"}`}>{formatCurrency(summary.incomeExpenseDifference, currency)}</p>
        <p className="mt-1 text-slate-500">Difference between recorded Income and Expense in this range.</p>
      </div>}
    </section>
  );
}
