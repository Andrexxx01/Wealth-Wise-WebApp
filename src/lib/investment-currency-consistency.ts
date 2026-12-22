import type { InvestmentValuationsResponse } from "@/types/investment-v2";
import type { UserCurrency } from "@/types/user-subscription";

/** Never combine a portfolio snapshot from one display currency with another account view. */
export function hasMatchingInvestmentCurrency(portfolio: InvestmentValuationsResponse | null, currency: UserCurrency): boolean {
  return portfolio !== null && portfolio.summary.displayCurrency === currency &&
    portfolio.meta.displayCurrency === currency && portfolio.data.every((asset) => asset.displayCurrency === currency);
}
