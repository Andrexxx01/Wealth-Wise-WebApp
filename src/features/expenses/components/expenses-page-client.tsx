"use client";

import "@/components/dashboard/ledger-ui.css";
import LedgerRecord from "@/components/dashboard/ledger-record";
import { History, Plus } from "lucide-react";

import FinanceDataStatus from "@/components/dashboard/finance-data-status";

import { withSummaryReadiness } from "@/lib/finance-readiness";

import ChartCategoryFilter from "@/components/dashboard/chart-category-filter";
import ChartMonthRangeControls from "@/components/dashboard/chart-month-range-controls";
import useChartMonthRange from "@/hooks/use-chart-month-range";
import { useState } from "react";
import BudgetSection from "@/features/budgets/components/budget-section";
import { BarChartMock } from "@/components/dashboard/bar-chart-mock";
import ChartCard from "@/components/dashboard/chart-card";
import DashboardCardHeader from "@/components/dashboard/dashboard-card-header";
import DashboardListItem from "@/components/dashboard/dashboard-list-item";
import EmptyState from "@/components/dashboard/empty-state";
import SectionHeader from "@/components/dashboard/section-header";
import SummaryCard from "@/components/dashboard/summary-card";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { EXPENSE_CATEGORY_OPTIONS } from "@/constants/finance-options";
import AddExpenseDialog from "@/features/expenses/components/add-expense-dialog";
import { useFinance } from "@/features/finance/components/finance-provider";
import { useFinanceSummary } from "@/features/finance/hooks/use-finance-summary";
import { buildMonthlyExpenseChartData } from "@/lib/finance-charts";
import {
  buildExpenseCategoryBreakdown,
  calculateAverageDailySpend,
  sortRecentExpenseItems,
} from "@/lib/finance-calculations";
import { buildExpenseSummaryCards } from "@/lib/finance-summary-cards";
import { formatCurrency, formatDate } from "@/lib/formatters";
import {
  getElapsedDaysInReferenceMonth,
} from "@/lib/finance-period";
import Link from "next/link";
import { useConvertedFinanceItems } from "@/features/finance/hooks/use-converted-finance-items";

function formatExpenseCategory(category: string) {
  const categoryOption = EXPENSE_CATEGORY_OPTIONS.find(
    (option) => option.value === category,
  );

  return categoryOption?.label ?? category;
}

export default function ExpensesPageClient() {
  const { refreshExpenses } = useFinance();
  const chartRange = useChartMonthRange(EXPENSE_CATEGORY_OPTIONS);
  const { category: chartCategory, changeCategory: setChartCategory } = chartRange;
  const chartCategoryLabel = EXPENSE_CATEGORY_OPTIONS.find((option) => option.value === chartCategory)?.label ?? "All categories";
  const [isAddExpenseOpen, setIsAddExpenseOpen] = useState(false);

  const { expenseItems, createExpense, isExpenseLoading, expenseError } = useFinance();

  const {
    expenseItems: convertedExpenseItems,
    exchangeRateError,
    displayCurrency,
    isExpenseConversionReady: isCurrencyConversionReady,
    isExchangeRateLoading, refreshExchangeRate,
  } = useConvertedFinanceItems();

  const {
    totalExpenses,
    essentialSpending,
    lifestyleSpending,
    monthlyExpenseItems,
    isExpenseSummaryReady,
  } = useFinanceSummary();

  const chartError = expenseError ?? (!isCurrencyConversionReady ? exchangeRateError : null);
  const hasExpenseChartData = isCurrencyConversionReady && !isExpenseLoading && !chartError;

  const averageDailySpend = calculateAverageDailySpend(
    totalExpenses,
    getElapsedDaysInReferenceMonth(),
  );

  const expenseSummaryCards = withSummaryReadiness(buildExpenseSummaryCards({
    totalExpenses,
    essentialSpending,
    lifestyleSpending,
    averageDailySpend,
    currency: displayCurrency,
  }), [isExpenseSummaryReady, isExpenseSummaryReady, isExpenseSummaryReady, isExpenseSummaryReady]);

  const monthlyExpenseChartData = buildMonthlyExpenseChartData({
    expenseItems: convertedExpenseItems.filter((item) => chartCategory === "ALL" || item.category === chartCategory),
    monthBuckets: chartRange.monthBuckets,
  });

  const previousExpenseChartData = buildMonthlyExpenseChartData({
    expenseItems: convertedExpenseItems.filter((item) => chartCategory === "ALL" || item.category === chartCategory),
    monthBuckets: chartRange.previousMonthBuckets,
  });

  const expenseCategoryBreakdown = buildExpenseCategoryBreakdown({
    expenseItems: monthlyExpenseItems,
    totalExpenses,
    limit: 5,
  });

  const recentExpenses = sortRecentExpenseItems(expenseItems, 5);

  return (
    <>
      <div data-ledger-page className="space-y-8">
        <SectionHeader
          eyebrow="Expense Overview"
          title="Keep your spending under control"
          description="A little less guesswork. See your spending clearly, one record at a time."
          action={
            <div className="flex flex-wrap gap-3">
              <Button asChild variant="outline" className="h-12 rounded-2xl border-slate-300 bg-white px-6 font-semibold text-slate-900 hover:bg-slate-100">
                <Link href="/expenses/history"><History size={15} />Expense History</Link>
              </Button>
              <Button type="button" onClick={() => setIsAddExpenseOpen(true)} className="h-12 rounded-2xl bg-emerald-600 px-6 font-semibold text-white hover:bg-emerald-700">
                <Plus size={15} />Add Expense
              </Button>
            </div>
          }
        />

        <section className="ww-ledger-metrics grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-4">
          {expenseSummaryCards.map((card) => (
            <SummaryCard
              key={card.label}
              label={card.label}
              value={card.value}
              helper={card.helper}
              tone={card.tone}
            />
          ))}
        </section>

        <BudgetSection />

        <section className="grid grid-cols-1 items-start gap-6 xl:grid-cols-[1.4fr_0.8fr]">
          <ChartCard
            eyebrow="Monthly Expense Trend"
            title="Spending Over Time"
            badge={chartRange.label}
          >
            <ChartMonthRangeControls range={chartRange} />
            <ChartCategoryFilter value={chartCategory} options={EXPENSE_CATEGORY_OPTIONS} onChange={setChartCategory} />
            <p className="ww-ledger-chart-note mb-4 text-xs text-slate-500">Showing {chartCategoryLabel} in the applied month range. Other page summaries use all categories for the current month.</p>
            {hasExpenseChartData ? (
              <>
                <BarChartMock historyTargets={[{ kind: "expenses", category: chartCategory }]} key={chartCategory} data={monthlyExpenseChartData} previousData={previousExpenseChartData} currency={displayCurrency} label={`Expense — ${chartCategoryLabel}`} />
                {!monthlyExpenseChartData.some((month) => (month.amount ?? 0) !== 0) && <p role="status" className="mt-3 text-sm text-slate-500">No expense activity for this category in the applied month range.</p>}
              </>
            ) : (
              <FinanceDataStatus label="Expense chart" isLoading={isExpenseLoading || (!isCurrencyConversionReady && isExchangeRateLoading)}
                error={chartError} waitingForConversion={!isCurrencyConversionReady}
                onRetry={expenseError ? refreshExpenses : exchangeRateError && !isCurrencyConversionReady ? refreshExchangeRate : undefined} />
            )}
          </ChartCard>

          <Card className="rounded-[32px] border-slate-200 bg-white shadow-none">
            <CardContent className="p-6">
              <DashboardCardHeader
                eyebrow="Category Breakdown"
                title="Top Spending Areas"
              />

              {!isExpenseSummaryReady ? (
                <FinanceDataStatus label="Expense breakdown" isLoading={isExpenseLoading} error={expenseError ?? (!isCurrencyConversionReady ? exchangeRateError : null)} waitingForConversion={!isCurrencyConversionReady} onRetry={expenseError ? refreshExpenses : exchangeRateError && !isCurrencyConversionReady ? refreshExchangeRate : undefined} />
              ) : expenseCategoryBreakdown.length > 0 ? (
                <div className="space-y-4">
                  {expenseCategoryBreakdown.map((item) => (
                    <DashboardListItem
                      key={item.category}
                      title={item.name}
                      subtitle={`${item.percentage}% of total expenses`}
                      value={
                        isCurrencyConversionReady
                          ? formatCurrency(item.amount, displayCurrency)
                          : "—"
                      }
                      className="border-none bg-slate-50 p-4"
                    />
                  ))}
                </div>
              ) : (
                <EmptyState
                  title="No expense categories yet"
                  description="Add expenses to see your top spending categories and understand where your money goes."
                  action={
                    <Button
                      type="button"
                      onClick={() => setIsAddExpenseOpen(true)}
                      className="h-11 rounded-2xl bg-emerald-600 px-5 font-semibold text-white hover:bg-emerald-700"
                    >
                      <Plus size={15} />Add Expense
                    </Button>
                  }
                />
              )}
            </CardContent>
          </Card>
        </section>

        <section>
          <Card className="rounded-[32px] border-slate-200 bg-white shadow-none">
            <CardContent className="p-6">
              <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
                <DashboardCardHeader
                  eyebrow="Recent Transactions"
                  title="Latest Expense Activity"
                  className="mb-0"
                />

                <Button
                    asChild
                    variant="outline"
                    className="h-11 rounded-2xl border-slate-300 bg-white px-5 font-semibold text-slate-900 hover:bg-slate-100"
                  >
                    <Link href="/expenses/history"><History size={15} />Expense History</Link>
                  </Button>
              </div>

              {isExpenseLoading || expenseError ? (
                <FinanceDataStatus label="Expense records" isLoading={isExpenseLoading} error={expenseError} onRetry={expenseError ? refreshExpenses : exchangeRateError && !isCurrencyConversionReady ? refreshExchangeRate : undefined} />
              ) : recentExpenses.length > 0 ? (
                <div className="space-y-4">
                  {recentExpenses.map((item) => (
                    <LedgerRecord
                      key={item.id} kind="expense" title={item.title}
                      category={item.category} categoryLabel={formatExpenseCategory(item.category)}
                      value={formatCurrency(item.amount, item.currency)} date={formatDate(item.spentAt)}
                    />
                  ))}
                </div>
              ) : (
                <EmptyState
                  title="No expense activity yet"
                  description="Your latest expense records will appear here after you add spending transactions."
                  action={
                    <Button
                      type="button"
                      onClick={() => setIsAddExpenseOpen(true)}
                      className="h-11 rounded-2xl bg-emerald-600 px-5 font-semibold text-white hover:bg-emerald-700"
                    >
                      <Plus size={15} />Add Expense
                    </Button>
                  }
                />
              )}
            </CardContent>
          </Card>
        </section>
      </div>

      <AddExpenseDialog
        open={isAddExpenseOpen}
        onOpenChange={setIsAddExpenseOpen}
        onCreateExpense={createExpense}
      />
    </>
  );
}
