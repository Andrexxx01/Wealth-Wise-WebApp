import type { LoanPaymentItem, LoanPaymentPayload } from "@/types/loan-payment";
import type { ReactNode } from "react";
import type { ExpenseItem } from "@/types/expense";
import type {
  CreateExpensePayload,
  CreateIncomePayload,
  CreateLoanPayload,
} from "@/types/form-payload";
import type { IncomeItem } from "@/types/income";
import type {
  CreateInvestmentAssetV2Payload,
  CreateInvestmentTransactionV2Payload,
  InvestmentRecentTransactionV2Item,
  InvestmentValuationsResponse,
  InvestmentContributionV2Item,
  CreateInvestmentEventV2Payload,
} from "@/types/investment-v2";
import type { LoanItem } from "@/types/loan";
import type { UpdateInvestmentAssetV2Payload } from "@/types/investment-v2";

export type FinanceContextValue = {
  refreshIncome: () => Promise<void>;
  refreshExpenses: () => Promise<void>;
  refreshLoans: () => Promise<void>;
  refreshLoanPayments: () => Promise<void>;
  retryFailedFinanceData: () => Promise<void>;
  incomeItems: IncomeItem[];
  expenseItems: ExpenseItem[];
  loanItems: LoanItem[];
  loanPaymentItems: LoanPaymentItem[];
  isLoanPaymentLoading: boolean;
  loanPaymentError: string | null;
  addLoanPayment: (loanId: string, payload: LoanPaymentPayload) => Promise<void>;
  updateLoanPayment: (loanId: string, paymentId: string, payload: LoanPaymentPayload) => Promise<void>;
  deleteLoanPayment: (loanId: string, paymentId: string) => Promise<void>;


  investmentPortfolioV2: InvestmentValuationsResponse | null;

  investmentTransactionsV2: InvestmentRecentTransactionV2Item[];

  investmentContributionsV2: InvestmentContributionV2Item[];

  isInvestmentContributionsV2Loading: boolean;

  investmentContributionsV2Error: string | null;

  refreshInvestmentContributionsV2: () => Promise<void>;

  isInvestmentTransactionsV2Loading: boolean;

  investmentTransactionsV2Error: string | null;

  refreshInvestmentTransactionsV2: () => Promise<void>;

  isIncomeLoading: boolean;
  incomeError: string | null;

  isExpenseLoading: boolean;
  expenseError: string | null;

  isInvestmentPortfolioV2Loading: boolean;
  investmentPortfolioV2Error: string | null;

  isLoanLoading: boolean;
  loanError: string | null;

  createIncome: (payload: CreateIncomePayload) => Promise<void>;
  createExpense: (payload: CreateExpensePayload) => Promise<void>;
  createLoan: (payload: CreateLoanPayload) => Promise<void>;

  createInvestmentAsset: (
    payload: CreateInvestmentAssetV2Payload,
  ) => Promise<void>;

  addInvestmentTransaction: (
    assetId: string,
    payload: CreateInvestmentTransactionV2Payload,
  ) => Promise<void>;

  addInvestmentEventV2: (
    assetId: string,
    payload: CreateInvestmentEventV2Payload,
  ) => Promise<void>;

  updateIncome: (
    incomeId: string,
    payload: CreateIncomePayload,
  ) => Promise<void>;

  updateExpense: (
    expenseId: string,
    payload: CreateExpensePayload,
  ) => Promise<void>;

  updateLoan: (loanId: string, payload: CreateLoanPayload) => Promise<void>;

  deleteIncome: (incomeId: string) => Promise<void>;
  deleteExpense: (expenseId: string) => Promise<void>;
  deleteLoan: (loanId: string) => Promise<void>;

  refreshInvestmentPortfolioV2: () => Promise<void>;

  resetFinanceData: () => void;

  updateInvestmentTransactionV2: (
    assetId: string,
    transactionId: string,
    payload: CreateInvestmentTransactionV2Payload,
  ) => Promise<void>;

  updateInvestmentAssetV2: (
    assetId: string,
    payload: UpdateInvestmentAssetV2Payload,
  ) => Promise<void>;

  deleteInvestmentTransactionV2: (
    assetId: string,
    transactionId: string,
  ) => Promise<void>;

  deleteInvestmentAssetV2: (assetId: string) => Promise<void>;
};

export type FinanceProviderProps = {
  children: ReactNode;
};
