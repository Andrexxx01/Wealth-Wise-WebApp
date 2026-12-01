import { z } from "zod";
import { createIncomeSchema } from "@/features/income/schemas/income.schema";
import { createExpenseSchema } from "@/features/expenses/schemas/expense.schema";

import { loanTemplateValuesSchema } from "./loan-template-schema";

import { investmentTemplateValuesSchema } from "./investment-template-schema";

const amount = z.string().regex(/^\d{1,10}(\.\d{1,2})?$/, "Use a positive amount with at most two decimal places.")
  .refine((value) => Number(value) > 0, "Amount must be greater than zero.");
const name = z.string().trim().min(2).max(80);
export const templateSchema = z.discriminatedUnion("kind", [
  z.object({
    kind: z.literal("INCOME"), name,
    values: createIncomeSchema.omit({ receivedAt: true }).extend({ amount }),
  }),
  z.object({
    kind: z.literal("EXPENSE"), name,
    values: createExpenseSchema.omit({ spentAt: true }).extend({ amount }),
  }),
  z.object({ kind: z.literal("LOAN"), name, values: loanTemplateValuesSchema }),
  z.object({ kind: z.literal("INVESTMENT"), name, values: investmentTemplateValuesSchema }),
]);
export type TemplateInput = z.infer<typeof templateSchema>;
export type TemplateKind = TemplateInput["kind"];
export type FinanceTemplate = TemplateInput & { id: string };
