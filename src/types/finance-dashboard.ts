import type { FinanceMonthBucket } from "@/lib/finance-period";
import type { ExpenseItem } from "@/types/expense";
import type { IncomeItem } from "@/types/income";
import type { UserCurrency } from "@/types/user-subscription";
import type { DashboardListItemTone } from "@/types/ui";
import type { InvestmentPortfolioSummaryItem } from "@/types/investment-v2";

export type BuildInvestmentPerformanceCardsParams = {
  summary: InvestmentPortfolioSummaryItem | null;
  currency: UserCurrency;
  isLoading: boolean;
  error: string | null;
};

export type QuickSnapshotItem = {
  id: string;
  title: string;
  subtitle: string;
  value: string;
  meta: string;
  tone?: DashboardListItemTone;
};

export type BuildQuickSnapshotItemsParams = {
  totalInvested: number;
  netGain: number;
  recurringIncome: number;
  essentialSpending: number;
  currency: UserCurrency;
};

export type CashFlowChartItem = {
  month: string;
  label: string;
  primaryValue: number;
  secondaryValue: number;
  primaryAmount: number;
  secondaryAmount: number;
};

export type BuildCashFlowChartDataParams = {
  monthBuckets?: FinanceMonthBucket[];
  incomeItems: IncomeItem[];
  expenseItems: ExpenseItem[];
};
