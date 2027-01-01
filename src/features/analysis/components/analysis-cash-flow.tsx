"use client";

import ChartCard from "@/components/dashboard/chart-card";
import ChartMonthRangeControls from "@/components/dashboard/chart-month-range-controls";
import { GroupedBarChartMock } from "@/components/dashboard/bar-chart-mock";
import FinanceDataStatus from "@/components/dashboard/finance-data-status";
import SummaryCard from "@/components/dashboard/summary-card";
import { useFinance } from "@/features/finance/components/finance-provider";
import { useConvertedFinanceItems } from "@/features/finance/hooks/use-converted-finance-items";
import useChartMonthRange from "@/hooks/use-chart-month-range";
import { buildCashFlowChartData } from "@/lib/finance-dashboard";
import { calculateSavingsRate } from "@/lib/finance-calculations";
import { findFinanceMonthBucketIndex } from "@/lib/finance-period";
import { formatExpenseCategory } from "@/lib/finance-labels";
import { formatCurrency, formatPercentage } from "@/lib/formatters";
import type { ExpenseCategory } from "@/types/expense";

export default function AnalysisCashFlow() {
  const range = useChartMonthRange();
  const { isIncomeLoading, incomeError, isExpenseLoading, expenseError, refreshIncome, refreshExpenses } = useFinance();
  const { incomeItems, expenseItems, displayCurrency, isIncomeConversionReady, isExpenseConversionReady, exchangeRateError, isExchangeRateLoading, refreshExchangeRate } = useConvertedFinanceItems();
  const conversionReady = isIncomeConversionReady && isExpenseConversionReady;
  const error = incomeError ?? expenseError ?? (!conversionReady ? exchangeRateError : null);
  const ready = !isIncomeLoading && !isExpenseLoading && conversionReady && !error;
  const data = buildCashFlowChartData({ incomeItems, expenseItems, monthBuckets: range.monthBuckets });
  const previousData = buildCashFlowChartData({ incomeItems, expenseItems, monthBuckets: range.previousMonthBuckets });
  const income = data.reduce((sum, month) => sum + month.primaryAmount, 0);
  const expenses = data.reduce((sum, month) => sum + month.secondaryAmount, 0);
  const surplus = income - expenses;
  const categoryTotals = new Map<ExpenseCategory, number>();
  for (const item of expenseItems) {
    if (findFinanceMonthBucketIndex(range.monthBuckets, item.spentAt) >= 0) {
      categoryTotals.set(item.category, (categoryTotals.get(item.category) ?? 0) + item.amount);
    }
  }
  const categories = [...categoryTotals].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
  async function retry() {
    await Promise.all([...(incomeError ? [refreshIncome()] : []), ...(expenseError ? [refreshExpenses()] : []), ...(!conversionReady && exchangeRateError ? [refreshExchangeRate()] : [])]);
  }
  return (
    <section className="ww-analysis-cashflow" aria-label="Selected period analysis">
      <ChartCard eyebrow="Selected Period" title="Cash flow at a glance" badge={range.label}>
        <ChartMonthRangeControls range={range} />
        <p className="ww-analysis-caption">Month selection applies to the four totals, trend chart, and expense categories below. Amounts use {displayCurrency}.</p>
        <div className="ww-analysis-totals">
          <SummaryCard label="Income" value={ready ? formatCurrency(income, displayCurrency) : "—"} helper="Selected months" tone="positive" />
          <SummaryCard label="Expenses" value={ready ? formatCurrency(expenses, displayCurrency) : "—"} helper="Selected months" />
          <SummaryCard label="Surplus" value={ready ? formatCurrency(surplus, displayCurrency) : "—"} helper="Income minus expenses" tone={surplus < 0 ? "danger" : "positive"} />
          <SummaryCard label="Savings Rate" value={ready && income > 0 ? formatPercentage(calculateSavingsRate(income, surplus)) : "—"} helper={!ready ? "Waiting for financial records" : income > 0 ? "Surplus relative to income" : "Requires income in this period"} />
        </div>
        {!ready ? <FinanceDataStatus label="Period analysis" isLoading={isIncomeLoading || isExpenseLoading || (!conversionReady && isExchangeRateLoading)} error={error} waitingForConversion={!conversionReady} onRetry={retry} /> : (
          <div className="ww-analysis-chart-grid">
            <div className="ww-analysis-trend">
              <h3>Income vs Expense</h3>
              <GroupedBarChartMock historyTargets={[{ kind: "income", category: "ALL" }, { kind: "expenses", category: "ALL" }]} currency={displayCurrency} data={data} previousData={previousData} primaryLabel="Income" secondaryLabel="Expense" />
              {!data.some((month) => month.primaryAmount > 0 || month.secondaryAmount > 0) && <p role="status" className="ww-analysis-caption">No income or expense activity in the selected months.</p>}
            </div>
            <section className="ww-analysis-categories" aria-label="Expense categories">
              <h3>Where your money went</h3><p className="ww-analysis-caption">Share of expenses in {range.label}</p>
              {expenses > 0 ? <ol>{categories.map(([category, amount]) => <li key={category}>
                <div><span>{formatExpenseCategory(category)}</span><strong>{formatCurrency(amount, displayCurrency)}</strong></div>
                <progress max={100} value={amount / expenses * 100} aria-label={`${formatExpenseCategory(category)} share`} />
                <small>{formatPercentage(amount / expenses * 100)} of expenses</small>
              </li>)}</ol> : <p role="status" className="ww-analysis-empty">No expenses recorded in this period.</p>}
              <details className="ww-analysis-details"><summary>About these totals</summary><p>Only recorded income and expenses are included. Loan payments and investment transactions are tracked separately. Currency conversion uses the app’s current display rates.</p></details>
            </section>
          </div>
        )}
      </ChartCard>
    </section>
  );
}
