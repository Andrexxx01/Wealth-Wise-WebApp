import { requestJson } from "@/lib/api-client";
import type { LoanPaymentItem, LoanPaymentPayload, LoanPaymentResult } from "@/types/loan-payment";
export async function getLoanPayments() { return (await requestJson<{ data: LoanPaymentItem[] }>("/api/loans/payments")).data; }
export async function mutateLoanPayment(loanId: string, payload?: LoanPaymentPayload, paymentId?: string, remove = false) {
  const base = "/api/loans/" + encodeURIComponent(loanId) + "/payments";
  return (await requestJson<{ data: LoanPaymentResult }>(paymentId ? base + "/" + encodeURIComponent(paymentId) : base, {
    method: remove ? "DELETE" : paymentId ? "PATCH" : "POST", ...(payload ? { body: payload } : {}),
  })).data;
}
