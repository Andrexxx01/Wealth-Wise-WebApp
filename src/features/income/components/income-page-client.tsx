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
import { BarChartMock } from "@/components/dashboard/bar-chart-mock";
import ChartCard from "@/components/dashboard/chart-card";
import DashboardCardHeader from "@/components/dashboard/dashboard-card-header";
import DashboardListItem from "@/components/dashboard/dashboard-list-item";
import EmptyState from "@/components/dashboard/empty-state";
import SectionHeader from "@/components/dashboard/section-header";
import SummaryCard from "@/components/dashboard/summary-card";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { useFinance } from "@/features/finance/components/finance-provider";
import { useFinanceSummary } from "@/features/finance/hooks/use-finance-summary";
import { useConvertedFinanceItems } from "@/features/finance/hooks/use-converted-finance-items";
import { INCOME_CATEGORY_OPTIONS } from "@/constants/finance-options";
import AddIncomeDialog from "@/features/income/components/add-income-dialog";
import { buildMonthlyIncomeChartData } from "@/lib/finance-charts";
import { sortRecentIncomeItems } from "@/lib/finance-calculations";
import { buildIncomeSummaryCards } from "@/lib/finance-summary-cards";
import { formatCurrency, formatDate, formatEnumLabel } from "@/lib/formatters";
import Link from "next/link";

function formatIncomeFrequency(frequency: string) {
  if (frequency === "ONE_TIME") return "Irregular";

  return formatEnumLabel(frequency);
}

export default function IncomePageClient() {
  const { refreshIncome } = useFinance();
  const chartRange = useChartMonthRange(INCOME_CATEGORY_OPTIONS);
  const { category: chartCategory, changeCategory: setChartCategory } = chartRange;
  const chartCategoryLabel = INCOME_CATEGORY_OPTIONS.find((option) => option.value === chartCategory)?.label ?? "All categories";
  const [isAddIncomeOpen, setIsAddIncomeOpen] = useState(false);

  const { incomeItems, createIncome, isIncomeLoading, incomeError } = useFinance();

  const {
    totalIncome,
    recurringIncome,
    extraIncome,
    projectedAnnualIncome,
    monthlyIncomeItems,
    displayCurrency,
    isIncomeSummaryReady,
  } = useFinanceSummary();

  const {
    incomeItems: convertedIncomeItems,
    exchangeRateError,
    isIncomeConversionReady: isCurrencyConversionReady,
    isExchangeRateLoading, refreshExchangeRate,
  } = useConvertedFinanceItems();

  const hasCurrentMonthIncome = monthlyIncomeItems.length > 0;
  const chartError = incomeError ?? (!isCurrencyConversionReady ? exchangeRateError : null);
  const hasIncomeChartData = isCurrencyConversionReady && !isIncomeLoading && !chartError;

  const incomeSummaryCards = withSummaryReadiness(buildIncomeSummaryCards({
    totalIncome,
    recurringIncome,
    extraIncome,
    projectedAnnualIncome,
    currency: displayCurrency,
  }), [isIncomeSummaryReady, isIncomeSummaryReady, isIncomeSummaryReady, isIncomeSummaryReady]);

  const monthlyIncomeChartData = buildMonthlyIncomeChartData({
    incomeItems: convertedIncomeItems.filter((item) => chartCategory === "ALL" || item.category === chartCategory),
    monthBuckets: chartRange.monthBuckets,
  });

  const previousIncomeChartData = buildMonthlyIncomeChartData({
    incomeItems: convertedIncomeItems.filter((item) => chartCategory === "ALL" || item.category === chartCategory),
    monthBuckets: chartRange.previousMonthBuckets,
  });

  const incomeSources = monthlyIncomeItems.map((item) => ({
    id: item.id,
    name: item.title,
    amount: item.amount,
    currency: item.currency,
    frequency: formatIncomeFrequency(item.frequency),
  }));

  const recentIncome = sortRecentIncomeItems(incomeItems, 4);

  return (
    <>
      <div data-ledger-page className="space-y-8">
        <SectionHeader
          eyebrow="Income Overview"
          title="Track your income clearly"
          description="Your earnings, organized. Follow your income and keep every source in view."
          action={
            <div className="flex flex-wrap gap-3">
              <Button asChild variant="outline" className="h-12 rounded-2xl border-slate-300 bg-white px-6 font-semibold text-slate-900 hover:bg-slate-100">
                <Link href="/income/history"><History size={15} />Income History</Link>
              </Button>
              <Button type="button" onClick={() => setIsAddIncomeOpen(true)} className="h-12 rounded-2xl bg-emerald-600 px-6 font-semibold text-white hover:bg-emerald-700">
                <Plus size={15} />Add Income
              </Button>
            </div>
          }
        />

        <section className="ww-ledger-metrics grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-4">
          {incomeSummaryCards.map((card) => (
            <SummaryCard
              key={card.label}
              label={card.label}
              value={card.value}
              helper={card.helper}
              tone={card.tone}
            />
          ))}
        </section>

        <section className="grid grid-cols-1 items-start gap-6 xl:grid-cols-[1.4fr_0.8fr]">
          <ChartCard
            eyebrow="Monthly Income Trend"
            title="Income Growth"
            badge={chartRange.label}
          >
            <ChartMonthRangeControls range={chartRange} />
            <ChartCategoryFilter value={chartCategory} options={INCOME_CATEGORY_OPTIONS} onChange={setChartCategory} />
            <p className="ww-ledger-chart-note mb-4 text-xs text-slate-500">Showing {chartCategoryLabel} in the applied month range. Other page summaries use all categories for the current month.</p>
            {hasIncomeChartData ? (
              <>
                <BarChartMock historyTargets={[{ kind: "income", category: chartCategory }]} key={chartCategory} data={monthlyIncomeChartData} previousData={previousIncomeChartData} currency={displayCurrency} label={`Income — ${chartCategoryLabel}`} />
                {!monthlyIncomeChartData.some((month) => (month.amount ?? 0) !== 0) && <p role="status" className="mt-3 text-sm text-slate-500">No income activity for this category in the applied month range.</p>}
              </>
            ) : (
              <FinanceDataStatus label="Income chart" isLoading={isIncomeLoading || (!isCurrencyConversionReady && isExchangeRateLoading)}
                error={chartError} waitingForConversion={!isCurrencyConversionReady}
                onRetry={incomeError ? refreshIncome : exchangeRateError && !isCurrencyConversionReady ? refreshExchangeRate : undefined} />
            )}
          </ChartCard>

          <Card className="rounded-[32px] border-slate-200 bg-white shadow-none">
            <CardContent className="p-6">
              <DashboardCardHeader
                eyebrow="Income Sources"
                title="Current Breakdown"
              />

              {!isIncomeSummaryReady ? (
                <FinanceDataStatus label="Income breakdown" isLoading={isIncomeLoading} error={incomeError ?? (!isCurrencyConversionReady ? exchangeRateError : null)} waitingForConversion={!isCurrencyConversionReady} onRetry={incomeError ? refreshIncome : exchangeRateError && !isCurrencyConversionReady ? refreshExchangeRate : undefined} />
              ) : hasCurrentMonthIncome ? (
                <div className="space-y-4">
                  {incomeSources.map((item) => (
                    <DashboardListItem
                      key={item.id}
                      title={item.name}
                      subtitle={item.frequency}
                      value={formatCurrency(item.amount, item.currency)}
                      className="border-none bg-slate-50 p-4"
                    />
                  ))}
                </div>
              ) : (
                <EmptyState
                  title="No income recorded this month"
                  description="Add salary, freelance work, business income, or another current-month income record to see this breakdown."
                  action={
                    <Button
                      type="button"
                      onClick={() => setIsAddIncomeOpen(true)}
                      className="h-11 rounded-2xl bg-emerald-600 px-5 font-semibold text-white hover:bg-emerald-700"
                    >
                      <Plus size={15} />Add Income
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
                  title="Latest Income Activity"
                  className="mb-0"
                />

                <Button
                    asChild
                    variant="outline"
                    className="h-11 rounded-2xl border-slate-300 bg-white px-5 font-semibold text-slate-900 hover:bg-slate-100"
                  >
                    <Link href="/income/history"><History size={15} />Income History</Link>
                  </Button>
              </div>

              {isIncomeLoading || incomeError ? (
                <FinanceDataStatus label="Income records" isLoading={isIncomeLoading} error={incomeError} onRetry={incomeError ? refreshIncome : exchangeRateError && !isCurrencyConversionReady ? refreshExchangeRate : undefined} />
              ) : recentIncome.length > 0 ? (
                <div className="space-y-4">
                  {recentIncome.map((item) => (
                    <LedgerRecord
                      key={item.id} kind="income" title={item.title}
                      category={item.category} categoryLabel={formatEnumLabel(item.category)}
                      detail={formatIncomeFrequency(item.frequency)}
                      value={formatCurrency(item.amount, item.currency)} date={formatDate(item.receivedAt)}
                    />
                  ))}
                </div>
              ) : (
                <EmptyState
                  title="No income activity yet"
                  description="Your latest income records will appear here after you add income transactions."
                  action={
                    <Button
                      type="button"
                      onClick={() => setIsAddIncomeOpen(true)}
                      className="h-11 rounded-2xl bg-emerald-600 px-5 font-semibold text-white hover:bg-emerald-700"
                    >
                      <Plus size={15} />Add Income
                    </Button>
                  }
                />
              )}
            </CardContent>
          </Card>
        </section>
      </div>

      <AddIncomeDialog
        open={isAddIncomeOpen}
        onOpenChange={setIsAddIncomeOpen}
        onCreateIncome={createIncome}
      />
    </>
  );
}
