"use client";

import FinanceDataStatus from "@/components/dashboard/finance-data-status";

import { withSummaryReadiness } from "@/lib/finance-readiness";

import ChartCategoryFilter from "@/components/dashboard/chart-category-filter";
import { convertCurrencyWithUsdRates } from "@/lib/currency-conversion";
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
import { LOAN_CATEGORY_OPTIONS } from "@/constants/finance-options";
import { useFinance } from "@/features/finance/components/finance-provider";
import { useFinanceSummary } from "@/features/finance/hooks/use-finance-summary";
import { useConvertedFinanceItems } from "@/features/finance/hooks/use-converted-finance-items";
import AddLoanDialog from "@/features/loans/components/add-loan-dialog";
import {
  buildLoanAccounts,
  sortUpcomingLoanPayments,
} from "@/lib/finance-calculations";
import { buildMonthlyLoanPaymentChartData } from "@/lib/finance-charts";
import { buildLoanSummaryCards } from "@/lib/finance-summary-cards";
import { formatCurrency, formatDate, formatPercentage } from "@/lib/formatters";
import Link from "next/link";

function formatLoanCategory(category: string) {
  const categoryOption = LOAN_CATEGORY_OPTIONS.find(
    (option) => option.value === category,
  );

  return categoryOption?.label ?? category;
}

function formatLoanStatus(status: string) {
  const statusLabels: Record<string, string> = {
    ACTIVE: "Active",
    PAID_OFF: "Paid Off",
    OVERDUE: "Overdue",
  };

  return statusLabels[status] ?? status;
}

export default function LoansPageClient() {
  const { refreshLoans } = useFinance();
  const chartRange = useChartMonthRange(LOAN_CATEGORY_OPTIONS);
  const { category: chartCategory, changeCategory: setChartCategory } = chartRange;
  const chartCategoryLabel = LOAN_CATEGORY_OPTIONS.find((option) => option.value === chartCategory)?.label ?? "All categories";
  const [isAddLoanOpen, setIsAddLoanOpen] = useState(false);

  const { loanItems, createLoan, isLoanLoading, loanError, loanPaymentItems, isLoanPaymentLoading, loanPaymentError } = useFinance();

  const {
    totalLoanBalance,
    monthlyLoanPayment,
    totalPaidOff,
    debtToIncomeRatio,
    displayCurrency,
    isLoanSummaryReady, isDebtRatioReady,
  } = useFinanceSummary();

  const {
    usdToIdrRate,
    exchangeRateError,
  } = useConvertedFinanceItems();

  const matchingLoanIds = new Set(loanItems.filter((loan) => loan.category === chartCategory).map((loan) => loan.id));
  const chartPayments = loanPaymentItems.filter((payment) => chartCategory === "ALL" || matchingLoanIds.has(payment.loanId));
  const chartFxRates = { USD: 1, ...(usdToIdrRate !== null ? { IDR: usdToIdrRate } : {}) };
  const chartFxReady = chartPayments.every((payment) =>
    !chartRange.monthBuckets.some((bucket) => bucket.key === payment.paidAt.slice(0, 7)) || convertCurrencyWithUsdRates({
      amount: Number(payment.principalAmount) + Number(payment.interestAmount) + Number(payment.feeAmount),
      fromCurrency: payment.currency, toCurrency: displayCurrency, usdRates: chartFxRates,
    }) !== null,
  );
  const chartError = loanPaymentError ?? loanError ?? (!chartFxReady ? exchangeRateError : null);
  const hasLoanChartData = !isLoanLoading && !isLoanPaymentLoading && !chartError && chartFxReady;

  const loanSummaryCards = withSummaryReadiness(buildLoanSummaryCards({
    totalLoanBalance,
    monthlyLoanPayment,
    totalPaidOff,
    debtToIncomeRatio,
    currency: displayCurrency,
  }), [isLoanSummaryReady, isLoanSummaryReady, isLoanSummaryReady, isDebtRatioReady]);

  const loanPayoffChartData = buildMonthlyLoanPaymentChartData({
    payments: chartPayments,
    displayCurrency,
    fxRates: chartFxRates,
    monthBuckets: chartRange.monthBuckets,
  });

  const previousLoanPaymentChartData = buildMonthlyLoanPaymentChartData({
    payments: chartPayments,
    displayCurrency,
    fxRates: chartFxRates,
    monthBuckets: chartRange.previousMonthBuckets,
  });
  const previousPaymentFxReady = chartPayments.every((payment) =>
    !chartRange.previousMonthBuckets.some((bucket) => bucket.key === payment.paidAt.slice(0, 7)) || convertCurrencyWithUsdRates({
      amount: Number(payment.principalAmount) + Number(payment.interestAmount) + Number(payment.feeAmount),
      fromCurrency: payment.currency, toCurrency: displayCurrency, usdRates: chartFxRates,
    }) !== null,
  );


  const loanAccounts = buildLoanAccounts(loanItems);
  const upcomingPayments = sortUpcomingLoanPayments(loanItems, 4);

  return (
    <>
      <div className="space-y-8">
        <SectionHeader
          eyebrow="Loan Overview"
          title="Manage debt with more clarity"
          description="Keep track of outstanding balances, monthly obligations, and payoff progress so your debt stays visible and under control."
          action={
            <div className="flex flex-wrap gap-3">
              <Button asChild variant="outline" className="h-12 rounded-2xl border-slate-300 bg-white px-6 font-semibold text-slate-900 hover:bg-slate-100">
                <Link href="/loans/history">Loan History</Link>
              </Button>
              <Button asChild variant="outline" className="h-12 rounded-2xl"><Link href="/loans/payments">Payment History</Link></Button>
              <Button type="button" onClick={() => setIsAddLoanOpen(true)} className="h-12 rounded-2xl bg-emerald-600 px-6 font-semibold text-white hover:bg-emerald-700">
                Add Loan
              </Button>
            </div>
          }
        />

        <section className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-4">
          {loanSummaryCards.map((card) => (
            <SummaryCard
              key={card.label}
              label={card.label}
              value={card.value}
              helper={card.helper}
              tone={card.tone}
            />
          ))}
        </section>

        <section className="grid grid-cols-1 gap-6 xl:grid-cols-[1.25fr_0.75fr]">
          <ChartCard
            eyebrow="Actual Payment History"
            title="Payments Over Time"
            badge={chartRange.label}
          >
            <ChartMonthRangeControls range={chartRange} />
            <ChartCategoryFilter value={chartCategory} options={LOAN_CATEGORY_OPTIONS} onChange={setChartCategory} />
            <p className="mb-4 text-sm text-slate-500">Showing {chartCategoryLabel} payments in the applied range, including paid-off loans. Loan summary cards and account lists use all categories.</p>
            <p className="mb-4 text-sm text-slate-500">Recorded principal, interest, and fees grouped by actual payment month. Earlier balance reductions without payment records are not included.</p>
            {hasLoanChartData ? (
              <>
                <BarChartMock historyTargets={[{ kind: "loans", category: chartCategory }]} key={chartCategory} data={loanPayoffChartData} previousData={previousPaymentFxReady ? previousLoanPaymentChartData : null} currency={displayCurrency} label={`Payments — ${chartCategoryLabel}`} />
                {!loanPayoffChartData.some((month) => (month.amount ?? 0) !== 0) && <p role="status" className="mt-3 text-sm text-slate-500">No payments for this category in the applied month range.</p>}
              </>
            ) : (
              <EmptyState
                title="Chart data unavailable"
                description={chartError ?? "Waiting for loan accounts, payment data, and complete currency rates for the selected payments. Reload the page if needed."}
                action={
                  <Button
                    type="button"
                    onClick={() => setIsAddLoanOpen(true)}
                    className="h-11 rounded-2xl bg-emerald-600 px-5 font-semibold text-white hover:bg-emerald-700"
                  >
                    Add Loan
                  </Button>
                }
              />
            )}
          </ChartCard>

          <Card className="rounded-[32px] border-slate-200 bg-white shadow-none">
            <CardContent className="p-6">
              <DashboardCardHeader
                eyebrow="Loan Accounts"
                title="Active Debt List"
              />

              {isLoanLoading || loanError ? (
                <FinanceDataStatus label="Loan accounts" isLoading={isLoanLoading} error={loanError} onRetry={loanError ? refreshLoans : undefined} />
              ) : loanAccounts.length > 0 ? (
                <div className="space-y-4">
                  {loanAccounts.map((item) => (
                    <DashboardListItem
                      key={item.id}
                      title={item.title}
                      subtitle={formatLoanCategory(item.category)}
                      value={formatCurrency(
                        item.remainingBalance,
                        item.currency,
                      )}
                      meta={`${formatCurrency(item.monthlyPayment, item.currency)}/mo`}
                      className="border-none bg-slate-50 p-4"
                    >
                      <div>
                        <div className="mb-2 flex items-center justify-between text-sm">
                          <span className="text-slate-500">
                            Payoff progress
                          </span>

                          <span className="font-semibold text-slate-900">
                            {formatPercentage(item.progress)}
                          </span>
                        </div>

                        <div className="h-3 rounded-full bg-slate-200">
                          <div
                            className="h-3 rounded-full bg-emerald-500"
                            style={{ width: `${item.progress}%` }}
                          />
                        </div>

                        <p className="mt-3 text-sm font-medium text-emerald-600">
                          {formatLoanStatus(item.status)}
                        </p>
                      </div>
                    </DashboardListItem>
                  ))}
                </div>
              ) : (
                <EmptyState
                  title="No loan accounts yet"
                  description="Add personal, vehicle, mortgage, student, or business loans to monitor your debt."
                  action={
                    <Button
                      type="button"
                      onClick={() => setIsAddLoanOpen(true)}
                      className="h-11 rounded-2xl bg-emerald-600 px-5 font-semibold text-white hover:bg-emerald-700"
                    >
                      Add Loan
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
                  eyebrow="Upcoming Payments"
                  title="Next Loan Obligations"
                  className="mb-0"
                />

                <Button
                    asChild
                    variant="outline"
                    className="h-11 rounded-2xl border-slate-300 bg-white px-5 font-semibold text-slate-900 hover:bg-slate-100"
                  >
                    <Link href="/loans/history">Loan History</Link>
                  </Button>
              </div>

              {isLoanLoading || loanError ? (
                <FinanceDataStatus label="Upcoming loan payments" isLoading={isLoanLoading} error={loanError} onRetry={loanError ? refreshLoans : undefined} />
              ) : upcomingPayments.length > 0 ? (
                <div className="space-y-4">
                  {upcomingPayments.map((item) => (
                    <DashboardListItem
                      key={item.id}
                      title={item.title}
                      subtitle={item.lenderName}
                      value={formatCurrency(item.monthlyPayment, item.currency)}
                      meta={
                        item.dueDate
                          ? `Due ${formatDate(item.dueDate)}`
                          : "No due date"
                      }
                    />
                  ))}
                </div>
              ) : (
                <EmptyState
                  title="No upcoming payments yet"
                  description="Loan payment schedules will appear here after you add loan records."
                  action={
                    <Button
                      type="button"
                      onClick={() => setIsAddLoanOpen(true)}
                      className="h-11 rounded-2xl bg-emerald-600 px-5 font-semibold text-white hover:bg-emerald-700"
                    >
                      Add Loan
                    </Button>
                  }
                />
              )}
            </CardContent>
          </Card>
        </section>
      </div>

      <AddLoanDialog
        open={isAddLoanOpen}
        onOpenChange={setIsAddLoanOpen}
        onCreateLoan={createLoan}
      />
    </>
  );
}
