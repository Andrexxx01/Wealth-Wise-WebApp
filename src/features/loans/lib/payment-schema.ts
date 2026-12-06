import { z } from "zod";
const money = z.string().regex(/^\d{1,10}(?:\.\d{1,2})?$/, "Use a non-negative amount with at most two decimal places.");
function validDate(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value) || value.startsWith("0000")) return false;
  const date = new Date(value + "T00:00:00Z");
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value;
}
export const loanPaymentSchema = z.object({
  principalAmount: money, interestAmount: money, feeAmount: money,
  paidAt: z.string().refine(validDate, "Choose a valid payment date."),
  notes: z.string().trim().max(200).default(""), requestKey: z.string().uuid().optional(),
}).refine((data) => Number(data.principalAmount) + Number(data.interestAmount) + Number(data.feeAmount) > 0, "Payment total must be greater than zero.");
export type LoanPaymentInput = z.output<typeof loanPaymentSchema>;
