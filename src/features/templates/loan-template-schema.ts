import { z } from "zod";
import { LOAN_CATEGORY_VALUES, LOAN_STATUS_VALUES } from "@/constants/finance-options";
import { createLoanSchema } from "@/features/loans/schemas/loan.schemas";

const money = z.string()
  .regex(/^\d{1,10}(\.\d{1,2})?$/, "Use an amount with at most two decimal places.");

// Store starting values only. A due date is chosen when creating the loan.
export const loanTemplateValuesSchema = z.object({
  title: z.string().trim().min(2).max(80),
  lenderName: z.string().trim().min(2).max(80),
  category: z.enum(LOAN_CATEGORY_VALUES),
  principalAmount: money.refine((value) => Number(value) > 0, "Principal must be greater than zero."),
  remainingBalance: money,
  monthlyPayment: money,
  currency: z.enum(["USD", "IDR"]),
  status: z.enum(LOAN_STATUS_VALUES),
  interestRate: z.string()
    .regex(/^(?:\d{1,3}(?:\.\d{1,2})?)?$/, "Use an interest rate between 0 and 999.99.")
    .optional().default(""),
}).superRefine((values, ctx) => {
  const parsed = createLoanSchema.safeParse(values);
  if (!parsed.success) {
    for (const issue of parsed.error.issues) {
      ctx.addIssue({ code: "custom", path: issue.path, message: issue.message });
    }
  }
});
