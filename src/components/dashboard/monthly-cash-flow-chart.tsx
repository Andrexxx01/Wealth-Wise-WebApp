"use client";

import FinanceDataStatus from "@/components/dashboard/finance-data-status";
import ChartCard from "@/components/dashboard/chart-card";
import ChartMonthRangeControls from "@/components/dashboard/chart-month-range-controls";
import { GroupedBarChartMock } from "@/components/dashboard/bar-chart-mock";
import { useFinance } from "@/features/finance/components/finance-provider";
import { useConvertedFinanceItems } from "@/features/finance/hooks/use-converted-finance-items";
import useChartMonthRange from "@/hooks/use-chart-month-range";
import { buildCashFlowChartData } from "@/lib/finance-dashboard";

export default function MonthlyCashFlowChart() {
  const range = useChartMonthRange();
  const { isIncomeLoading, incomeError, isExpenseLoading, expenseError, refreshIncome, refreshExpenses } = useFinance();
  const { incomeItems, expenseItems, displayCurrency, isIncomeConversionReady, isExpenseConversionReady, exchangeRateError, isExchangeRateLoading, refreshExchangeRate } = useConvertedFinanceItems();
  const conversionReady = isIncomeConversionReady && isExpenseConversionReady;
  const error = incomeError ?? expenseError ?? (!conversionReady ? exchangeRateError : null);
  const loading = isIncomeLoading || isExpenseLoading || !conversionReady;
  const data = buildCashFlowChartData({ incomeItems, expenseItems, monthBuckets: range.monthBuckets });
  const previousData = buildCashFlowChartData({ incomeItems, expenseItems, monthBuckets: range.previousMonthBuckets });
  async function retry() {
    await Promise.all([...(incomeError ? [refreshIncome()] : []), ...(expenseError ? [refreshExpenses()] : []), ...(!conversionReady && exchangeRateError ? [refreshExchangeRate()] : [])]);
  }
  return (
    <ChartCard eyebrow="Monthly Comparison" title="Income vs Expense" badge={range.label}>
      <ChartMonthRangeControls range={range} />
      <p className="mb-4 text-sm text-slate-500">This range applies to this chart only. Income and Expense records are shown in {displayCurrency}; loan payments have a separate chart on Loans.</p>
      {error || loading ? <FinanceDataStatus label="Cash flow chart" isLoading={isIncomeLoading || isExpenseLoading || (!conversionReady && isExchangeRateLoading)} error={error} waitingForConversion={!conversionReady} onRetry={retry} />
        : <GroupedBarChartMock historyTargets={[{ kind: "income", category: "ALL" }, { kind: "expenses", category: "ALL" }]} currency={displayCurrency} data={data} previousData={previousData} primaryLabel="Income" secondaryLabel="Expense" />}
      {!error && !loading && !data.some((item) => item.primaryValue > 0 || item.secondaryValue > 0) &&
        <p role="status" className="mt-3 text-sm text-slate-500">No Income or Expense activity in the selected months.</p>}
    </ChartCard>
  );
}
