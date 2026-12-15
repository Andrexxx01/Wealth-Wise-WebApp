"use client";

import ChartCard from "@/components/dashboard/chart-card";
import ChartMonthRangeControls from "@/components/dashboard/chart-month-range-controls";
import { GroupedBarChartMock } from "@/components/dashboard/bar-chart-mock";
import { useFinance } from "@/features/finance/components/finance-provider";
import { useConvertedFinanceItems } from "@/features/finance/hooks/use-converted-finance-items";
import useChartMonthRange from "@/hooks/use-chart-month-range";
import { buildCashFlowChartData } from "@/lib/finance-dashboard";

export default function MonthlyCashFlowChart() {
  const range = useChartMonthRange();
  const { isIncomeLoading, incomeError, isExpenseLoading, expenseError } = useFinance();
  const { incomeItems, expenseItems, displayCurrency, isCurrencyConversionReady, exchangeRateError } = useConvertedFinanceItems();
  const error = incomeError ?? expenseError ?? (!isCurrencyConversionReady ? exchangeRateError : null);
  const loading = isIncomeLoading || isExpenseLoading || !isCurrencyConversionReady;
  const data = buildCashFlowChartData({ incomeItems, expenseItems, monthBuckets: range.monthBuckets });
  const previousData = buildCashFlowChartData({ incomeItems, expenseItems, monthBuckets: range.previousMonthBuckets });
  return (
    <ChartCard eyebrow="Monthly Comparison" title="Income vs Expense" badge={range.label}>
      <ChartMonthRangeControls range={range} />
      <p className="mb-4 text-sm text-slate-500">This range applies to this chart only. Income and Expense records are shown in {displayCurrency}; loan payments have a separate chart on Loans.</p>
      {error ? <p role="alert" className="rounded-2xl bg-red-50 p-4 text-sm text-red-600">{error} Reload the page to try again.</p>
        : loading ? <p role="status" className="rounded-2xl bg-slate-50 p-4 text-sm text-slate-500">Loading records and currency conversion...</p>
        : <GroupedBarChartMock historyTargets={[{ kind: "income", category: "ALL" }, { kind: "expenses", category: "ALL" }]} currency={displayCurrency} data={data} previousData={previousData} primaryLabel="Income" secondaryLabel="Expense" />}
      {!error && !loading && !data.some((item) => item.primaryValue > 0 || item.secondaryValue > 0) &&
        <p role="status" className="mt-3 text-sm text-slate-500">No Income or Expense activity in the selected months.</p>}
    </ChartCard>
  );
}
