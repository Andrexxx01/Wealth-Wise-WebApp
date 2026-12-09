import type { LoanPaymentItem } from "@/types/loan-payment";
import type {
  BuildLoanPayoffChartDataParams,
  BuildMonthlyExpenseChartDataParams,
  BuildMonthlyIncomeChartDataParams,
  SingleBarChartItem,
} from "@/types/finance-chart";
import { convertCurrencyWithUsdRates } from "@/lib/currency-conversion";

import type { InvestmentContributionV2Item } from "@/types/investment-v2";

import type { UserCurrency } from "@/types/user-subscription";
import {
  buildRecentFinanceMonthBuckets,
  findFinanceMonthBucketIndex,
  type FinanceMonthBucket,
} from "@/lib/finance-period";

type BuildInvestmentV2ContributionChartDataParams = {
  contributions: InvestmentContributionV2Item[];

  displayCurrency: UserCurrency;

  fxRates: Record<string, number>;
  monthBuckets?: FinanceMonthBucket[];
};

function normalizeChartValue(value: number, maxValue: number) {
  if (value <= 0 || maxValue <= 0) {
    return 0;
  }

  return Math.max(Math.round((value / maxValue) * 100), 8);
}

function buildNormalizedMonthlyChartData(
  monthlyValues: number[],
  monthBuckets: FinanceMonthBucket[],
): SingleBarChartItem[] {
  const maxValue = Math.max(...monthlyValues, 0);

  return monthBuckets.map((bucket, index) => ({
    month: bucket.key,
    label: bucket.label,
    value: normalizeChartValue(monthlyValues[index], maxValue),
    amount: monthlyValues[index],
  }));
}

function createMonthlyValues(monthCount: number) {
  return Array.from({ length: monthCount }, () => 0);
}

export function buildInvestmentV2ContributionChartData({
  contributions,
  displayCurrency,
  fxRates,
  monthBuckets = buildRecentFinanceMonthBuckets(),
}: BuildInvestmentV2ContributionChartDataParams): SingleBarChartItem[] {

  const monthlyInvestment = createMonthlyValues(monthBuckets.length);

  contributions.forEach((transaction) => {
    const monthIndex = findFinanceMonthBucketIndex(
      monthBuckets,
      transaction.transactedAt,
    );

    if (monthIndex < 0) {
      return;
    }

    /*
     * Contribution = uang yang benar-benar
     * digunakan untuk menambah investment.
     *
     * BUY:
     * gross + fee
     *
     * OPEN:
     * principal + fee
     */
    const contributionAmount = transaction.grossAmount + transaction.feeAmount;

    const contributionInDisplayCurrency = convertCurrencyWithUsdRates({
      amount: contributionAmount,
      fromCurrency: transaction.currencyCode,
      toCurrency: displayCurrency,
      usdRates: fxRates,
    });

    /*
     * Currency tanpa FX rate tidak boleh diam-diam
     * dijumlahkan bersama display currency.
     */
    if (contributionInDisplayCurrency === null) {
      return;
    }

    monthlyInvestment[monthIndex] += contributionInDisplayCurrency;
  });

  return buildNormalizedMonthlyChartData(monthlyInvestment, monthBuckets);
}

export function buildMonthlyIncomeChartData({
  incomeItems,
  monthBuckets = buildRecentFinanceMonthBuckets(),
}: BuildMonthlyIncomeChartDataParams): SingleBarChartItem[] {
  const monthlyIncome = createMonthlyValues(monthBuckets.length);

  incomeItems.forEach((item) => {
    const monthIndex = findFinanceMonthBucketIndex(monthBuckets, item.receivedAt);

    if (monthIndex >= 0) {
      monthlyIncome[monthIndex] += item.amount;
    }
  });

  return buildNormalizedMonthlyChartData(monthlyIncome, monthBuckets);
}

export function buildMonthlyExpenseChartData({
  expenseItems,
  monthBuckets = buildRecentFinanceMonthBuckets(),
}: BuildMonthlyExpenseChartDataParams): SingleBarChartItem[] {
  const monthlyExpenses = createMonthlyValues(monthBuckets.length);

  expenseItems.forEach((item) => {
    const monthIndex = findFinanceMonthBucketIndex(monthBuckets, item.spentAt);

    if (monthIndex >= 0) {
      monthlyExpenses[monthIndex] += item.amount;
    }
  });

  return buildNormalizedMonthlyChartData(monthlyExpenses, monthBuckets);
}

export function buildLoanPayoffChartData({
  loanItems,
  monthBuckets = buildRecentFinanceMonthBuckets(),
}: BuildLoanPayoffChartDataParams): SingleBarChartItem[] {
  const monthlyPaidOffAmount = createMonthlyValues(monthBuckets.length);

  loanItems.forEach((item) => {
    const monthIndex = findFinanceMonthBucketIndex(monthBuckets, item.createdAt);

    const paidOffAmount = Math.max(
      item.principalAmount - item.remainingBalance,
      0,
    );

    if (monthIndex >= 0) {
      monthlyPaidOffAmount[monthIndex] += paidOffAmount;
    }
  });

  return buildNormalizedMonthlyChartData(monthlyPaidOffAmount, monthBuckets);
}

export function buildMonthlyLoanPaymentChartData({ payments, monthBuckets = buildRecentFinanceMonthBuckets(), displayCurrency, fxRates }: {
  payments: LoanPaymentItem[]; monthBuckets?: FinanceMonthBucket[]; displayCurrency: UserCurrency; fxRates: Record<string, number>;
}): SingleBarChartItem[] {
  const values = createMonthlyValues(monthBuckets.length);
  for (const payment of payments) {
    const index = monthBuckets.findIndex((bucket) => bucket.key === payment.paidAt.slice(0, 7));
    if (index < 0) continue;
    const amount = convertCurrencyWithUsdRates({
      amount: Number(payment.principalAmount) + Number(payment.interestAmount) + Number(payment.feeAmount),
      fromCurrency: payment.currency, toCurrency: displayCurrency, usdRates: fxRates,
    });
    if (amount !== null) values[index] += amount;
  }
  return buildNormalizedMonthlyChartData(values, monthBuckets);
}
