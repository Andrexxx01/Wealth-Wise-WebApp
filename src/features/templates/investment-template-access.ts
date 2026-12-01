import { prisma } from "@/lib/prisma";
import type { TemplateInput } from "./template-schema";

export async function investmentTemplateAccessError(input: TemplateInput, userId: string): Promise<string | null> {
  if (input.kind !== "INVESTMENT") return null;
  const asset = await prisma.investmentAsset.findFirst({
    where: { id: input.values.assetId, userId },
    select: { id: true, instrumentType: true },
  });
  if (!asset) return "Investment asset not found.";
  const principalType = input.values.type === "OPEN" || input.values.type === "CLOSE";
  if (principalType !== (asset.instrumentType === "DEPOSIT")) return "The transaction type does not match this asset.";
  return null;
}
