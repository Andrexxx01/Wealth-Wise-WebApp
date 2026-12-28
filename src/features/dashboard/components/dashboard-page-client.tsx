"use client";

import FinanceDataStatus from "@/components/dashboard/finance-data-status";

import { withSummaryReadiness } from "@/lib/finance-readiness";

import Link from "next/link";
import { ArrowDownLeft, ArrowUpRight, Wallet } from "lucide-react";
import MonthlyCashFlowChart from "@/components/dashboard/monthly-cash-flow-chart";
import DashboardCardHeader from "@/components/dashboard/dashboard-card-header";
import DashboardListItem from "@/components/dashboard/dashboard-list-item";
import EmptyState from "@/components/dashboard/empty-state";
import SectionHeader from "@/components/dashboard/section-header";
import SummaryCard from "@/components/dashboard/summary-card";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { useFinance } from "@/features/finance/components/finance-provider";
import { useFinanceSummary } from "@/features/finance/hooks/use-finance-summary";
import InvestmentPerformanceSummary from "@/features/investments/components/investment-performance-summary";
import {
  buildQuickSnapshotItems,
} from "@/lib/finance-dashboard";
import { buildDashboardSummaryCards } from "@/lib/finance-summary-cards";
import { formatCurrency, formatDate, formatPercentage } from "@/lib/formatters";
import { useCurrentUser } from "@/features/auth/components/current-user-provider";

function getFirstName(fullName: string) {
  return fullName.split(" ")[0] ?? fullName;
}

export default function DashboardPageClient() {
  const {
    incomeItems,
    expenseItems,
    loanItems,
    investmentPortfolioV2,
    investmentTransactionsV2,
    isIncomeLoading, incomeError, isExpenseLoading, expenseError, isLoanLoading, loanError,
    isInvestmentPortfolioV2Loading, investmentPortfolioV2Error,
    isInvestmentTransactionsV2Loading, investmentTransactionsV2Error,
    retryFailedFinanceData,
  } = useFinance();

  const {
    totalIncome,
    totalExpenses,
    monthlySurplus,
    savingsRate,
    portfolioValue,
    totalInvested,
    netGain,
    totalLoanBalance,
    netWorth,
    isNetWorthReady,
    recurringIncome,
    essentialSpending,
    recentActivity,
    financialHealthScore,
    displayCurrency,
    isIncomeSummaryReady, isExpenseSummaryReady, isLoanSummaryReady, isCashFlowSummaryReady, isPortfolioValuationReady, isTotalInvestedReady,
    isCurrencyConversionReady, exchangeRateError, refreshExchangeRate,
  } = useFinanceSummary();

  const { currentUser } = useCurrentUser();

  const isFinanceLoading = isIncomeLoading || isExpenseLoading || isLoanLoading || isInvestmentPortfolioV2Loading || isInvestmentTransactionsV2Loading;
  const financeError = incomeError ?? expenseError ?? loanError ?? investmentPortfolioV2Error ?? investmentTransactionsV2Error ?? (!isCurrencyConversionReady ? exchangeRateError : null);
  const financeDataStatus = isFinanceLoading || financeError
    ? <FinanceDataStatus label="Financial records" isLoading={isFinanceLoading} error={financeError} onRetry={async () => { await Promise.all([retryFailedFinanceData(), ...(!isCurrencyConversionReady && exchangeRateError ? [refreshExchangeRate()] : [])]); }} /> : null;

  const hasInvestmentData =
    (investmentPortfolioV2?.summary.totalAssets ?? 0) > 0 ||
    investmentTransactionsV2.length > 0;

  const hasAnyFinanceData =
    incomeItems.length > 0 ||
    expenseItems.length > 0 ||
    hasInvestmentData ||
    loanItems.length > 0;

  const summaryCards = withSummaryReadiness(buildDashboardSummaryCards({
    netWorth,
    isNetWorthReady,
    totalIncome,
    totalExpenses,
    portfolioValue,
    currency: displayCurrency,
  }), [isNetWorthReady, isIncomeSummaryReady, isExpenseSummaryReady, isPortfolioValuationReady]);

  const quickSnapshotItems = withSummaryReadiness(buildQuickSnapshotItems({
    totalInvested,
    netGain,
    recurringIncome,
    essentialSpending,
    currency: displayCurrency,
  }), [isTotalInvestedReady && isPortfolioValuationReady, isIncomeSummaryReady, isExpenseSummaryReady]);

  return (
    <div className="ww-overview space-y-8">
      <SectionHeader
        eyebrow="Overview"
        title={`Welcome back, ${getFirstName(currentUser.name)}`}
        description="Your money, connected. A clearer view of today and what comes next."
        action={<div className="flex flex-wrap gap-2"><Button asChild variant="outline"><Link href="/income"><ArrowDownLeft size={16} />Add income</Link></Button><Button asChild className="bg-emerald-600 text-white hover:bg-emerald-700"><Link href="/expenses"><ArrowUpRight size={16} />Add expense</Link></Button></div>}
      />

      <section className="ww-overview-metrics grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-4">
        {summaryCards.map((card) => (
          <SummaryCard
            key={card.label}
            label={card.label}
            value={card.value}
            helper={card.helper}
            tone={card.tone}
          />
        ))}
      </section>

      {hasAnyFinanceData && financeDataStatus}

      <InvestmentPerformanceSummary />

      <section className="ww-overview-chart-grid grid grid-cols-1 items-start gap-6 xl:grid-cols-[1.4fr_0.8fr]">
        <MonthlyCashFlowChart />

        <Card className="rounded-[32px] border-slate-200 bg-white shadow-none">
          <CardContent className="p-6">
            <DashboardCardHeader
              eyebrow="This month"
              title="Financial health"
            />

            {hasAnyFinanceData ? (
              <>
                <div className={`rounded-[28px] p-6 ${financialHealthScore.isAvailable ? "bg-linear-to-r from-emerald-500 to-green-600 text-white" : "bg-slate-100 text-slate-700"}`}>
                  <div className="mb-3 flex items-center justify-between gap-3"><span className="text-xs font-semibold">{financialHealthScore.label}</span><Wallet size={18} aria-hidden="true" /></div>
                  <h3 className="text-4xl font-semibold">
                    {financialHealthScore.scoreLabel}
                  </h3>

                  <p className="mt-3 text-sm leading-6 text-inherit">
                    {financialHealthScore.summary}
                  </p>
                </div>

                <div className="mt-6 space-y-4">
                  <DashboardListItem
                    title="Monthly Surplus"
                    subtitle="Income minus expenses"
                    value={isCashFlowSummaryReady ? formatCurrency(monthlySurplus, displayCurrency) : "—"}
                    tone={!isCashFlowSummaryReady ? "default" : monthlySurplus >= 0 ? "positive" : "danger"}
                    className="border-none bg-slate-50 p-4"
                  />

                  <DashboardListItem
                    title="Savings Rate"
                    subtitle={
                      isCashFlowSummaryReady && totalIncome > 0
                        ? "Current monthly ratio"
                        : "Requires monthly income"
                    }
                    value={
                      isCashFlowSummaryReady && totalIncome > 0 ? formatPercentage(savingsRate) : "—"
                    }
                    tone={
                      !isCashFlowSummaryReady || totalIncome <= 0
                        ? "default"
                        : savingsRate >= 0
                          ? "positive"
                          : "danger"
                    }
                    className="border-none bg-slate-50 p-4"
                  />

                  <DashboardListItem
                    title="Debt Balance"
                    subtitle="Outstanding liabilities"
                    value={isLoanSummaryReady ? formatCurrency(totalLoanBalance, displayCurrency) : "—"}
                    className="border-none bg-slate-50 p-4"
                  />
                </div>
              </>
            ) : financeDataStatus ?? (
              <EmptyState
                title="No financial score yet"
                description="Start with income for the current month so WealthWise can calculate your financial health score."
                action={
                  <Button
                    asChild
                    className="h-11 rounded-2xl bg-emerald-600 px-5 font-semibold text-white hover:bg-emerald-700"
                  >
                    <Link href="/income">Start with Income</Link>
                  </Button>
                }
              />
            )}
          </CardContent>
        </Card>
      </section>

      <section className="grid grid-cols-1 items-start gap-6 xl:grid-cols-[0.8fr_1.2fr]">
        <Card className="rounded-[32px] border-slate-200 bg-white shadow-none">
          <CardContent className="p-6">
            <DashboardCardHeader
              eyebrow="Quick Financial Snapshot"
              title="Current Position"
            />

            {hasAnyFinanceData ? (
              <div className="space-y-4">
                {quickSnapshotItems.map((item) => (
                  <DashboardListItem
                    key={item.id}
                    title={item.title}
                    subtitle={item.subtitle}
                    value={item.value}
                    meta={item.meta}
                    tone={item.tone}
                    className="border-none bg-slate-50 p-4"
                  />
                ))}
              </div>
            ) : financeDataStatus ?? (
              <EmptyState
                title="No snapshot yet"
                description="Your income, investment, and essential spending snapshot will appear after you add financial records."
                action={
                  <Button
                    asChild
                    className="h-11 rounded-2xl bg-emerald-600 px-5 font-semibold text-white hover:bg-emerald-700"
                  >
                    <Link href="/income">Add First Record</Link>
                  </Button>
                }
              />
            )}
          </CardContent>
        </Card>

        <Card className="rounded-[32px] border-slate-200 bg-white shadow-none">
          <CardContent className="p-6">
            <DashboardCardHeader
              eyebrow="Recent Activity"
              title="Latest Financial Records"
            />

            {recentActivity.length > 0 ? (
              <div className="space-y-4">
                {recentActivity.map((item) => (
                  <DashboardListItem
                    key={`${item.type}-${item.id}`}
                    title={item.title}
                    subtitle={item.type}
                    value={
                      item.amount === null
                        ? "—"
                        : `${item.amount > 0 ? "+" : ""}${formatCurrency(
                            item.amount,
                            displayCurrency,
                          )}`
                    }
                    meta={formatDate(item.date)}
                    tone={item.amount !== null && item.amount > 0 ? "positive" : "default"}
                  />
                ))}
              </div>
            ) : financeDataStatus ?? (
              <EmptyState
                title="No recent activity yet"
                description="Your latest income, expense, and investment transactions will appear here."
                action={
                  <div className="flex flex-col gap-3 sm:flex-row">
                    <Button
                      asChild
                      className="h-11 rounded-2xl bg-emerald-600 px-5 font-semibold text-white hover:bg-emerald-700"
                    >
                      <Link href="/income">Add Income</Link>
                    </Button>

                    <Button
                      asChild
                      variant="outline"
                      className="h-11 rounded-2xl border-slate-300 bg-white px-5 font-semibold text-slate-900 hover:bg-slate-100"
                    >
                      <Link href="/expenses">Add Expense</Link>
                    </Button>
                  </div>
                }
              />
            )}
          </CardContent>
        </Card>
      </section>
    </div>
  );
}
