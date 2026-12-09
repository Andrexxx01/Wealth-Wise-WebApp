import type { FinanceMonthBucket } from "@/lib/finance-period";
import type { ExpenseItem } from "@/types/expense";
import type { IncomeItem } from "@/types/income";
import type { LoanItem } from "@/types/loan";

export type SingleBarChartItem = {
  month?: string;
  label: string;
  value: number;
  amount?: number;
};

export type BuildMonthlyIncomeChartDataParams = {
  incomeItems: IncomeItem[];
  monthBuckets?: FinanceMonthBucket[];
};

export type BuildMonthlyExpenseChartDataParams = {
  expenseItems: ExpenseItem[];
  monthBuckets?: FinanceMonthBucket[];
};

export type BuildLoanPayoffChartDataParams = {
  loanItems: LoanItem[];
  monthBuckets?: FinanceMonthBucket[];
};
