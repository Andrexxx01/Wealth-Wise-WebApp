import type { LoanItem } from "@/types/loan";
export type LoanPaymentItem = {
  id: string; loanId: string; currency: "USD" | "IDR"; principalAmount: string; interestAmount: string; feeAmount: string;
  paidAt: string; notes: string; createdAt: string; updatedAt: string;
};
export type LoanPaymentPayload = {
  principalAmount: string; interestAmount: string; feeAmount: string; paidAt: string; notes: string; requestKey?: string;
};
export type LoanPaymentResult = { loan: LoanItem; payment: LoanPaymentItem | null; deletedId?: string };
