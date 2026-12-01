import { z } from "zod";
import { createInvestmentTransactionV2FormSchema } from "@/features/investments/schemas/investment-v2-form.schema";

const money = z.string().regex(/^\d{1,14}(\.\d{1,4})?$/, "Use an amount with at most four decimal places.");
export const investmentTemplateValuesSchema = z.object({
  assetId: z.string().trim().min(1, "Select an asset.").max(191),
  type: z.enum(["BUY", "SELL", "OPEN", "CLOSE"]),
  quantity: z.string().regex(/^(?:\d{1,12}(?:\.\d{1,18})?)?$/, "Use a quantity with at most eighteen decimal places."),
  grossAmount: money.refine((value) => Number(value) > 0, "Amount must be greater than zero."),
  feeAmount: money.or(z.literal("")).transform((value) => value || "0"),
  currencyCode: z.string().trim().regex(/^[A-Za-z]{3}$/, "Use a three-letter currency code.").transform((value) => value.toUpperCase()),
  notes: z.string().max(500).default(""),
}).superRefine((values, ctx) => {
  // Reuse transaction rules without persisting a transaction date.
  const parsed = createInvestmentTransactionV2FormSchema.safeParse({ ...values, transactedAt: "2000-01-01" });
  if (!parsed.success) for (const issue of parsed.error.issues) {
    ctx.addIssue({ code: "custom", path: issue.path, message: issue.message });
  }
});

export type InvestmentTemplateValues = z.output<typeof investmentTemplateValuesSchema>;

export type TemplateAsset = {
  assetId: string; positionKind: "QUANTITY" | "PRINCIPAL"; instrumentType: string;
  quantity: number | null; principalBalance: number | null; transactionCurrencyCode: string | null;
};

export function investmentTemplateError(values: InvestmentTemplateValues, assets: readonly TemplateAsset[]): string | null {
  const asset = assets.find((row) => row.assetId === values.assetId);
  if (!asset) return "The template asset is unavailable. Select another asset in Templates.";
  if (asset.instrumentType === "DEPOSIT" && (asset.principalBalance ?? 0) <= 0) {
    return "This deposit has no remaining principal. Create a new deposit asset.";
  }
  const quantityType = values.type === "BUY" || values.type === "SELL";
  if (quantityType !== (asset.positionKind === "QUANTITY")) return "The transaction type does not match this asset.";
  if (asset.transactionCurrencyCode && asset.transactionCurrencyCode.toUpperCase() !== values.currencyCode) {
    return "The template currency does not match this asset's transaction currency.";
  }
  if (values.type === "SELL" && Number(values.quantity) > (asset.quantity ?? 0)) {
    return "This template sells more units than currently held. Edit the template first.";
  }
  if (values.type === "CLOSE" && Number(values.grossAmount) > (asset.principalBalance ?? 0)) {
    return "This template closes more principal than is currently held. Edit the template first.";
  }
  return null;
}
