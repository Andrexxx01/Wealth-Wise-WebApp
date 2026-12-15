import { INCOME_CATEGORY_OPTIONS, EXPENSE_CATEGORY_OPTIONS, LOAN_CATEGORY_OPTIONS } from "@/constants/finance-options";
import { INVESTMENT_V2_CATEGORY_OPTIONS } from "@/constants/investment-v2-form-options";

export type ChartHistoryKind = "income" | "expenses" | "investments" | "loans";
export type ChartHistoryTarget = { kind: ChartHistoryKind; category: string };
export type ChartHistorySearchParams = Record<string, string | string[] | undefined>;
export type ChartHistorySeed = { category: string; dateFrom: string; dateTo: string; type?: string };
const paths: Record<ChartHistoryKind, string> = {
  income: "/income/history", expenses: "/expenses/history", investments: "/investments/history", loans: "/loans/payments",
};
const options = { income: INCOME_CATEGORY_OPTIONS, expenses: EXPENSE_CATEGORY_OPTIONS, investments: INVESTMENT_V2_CATEGORY_OPTIONS, loans: LOAN_CATEGORY_OPTIONS };

function validMonth(month: unknown): month is string {
  return typeof month === "string" && /^\d{4}-(0[1-9]|1[0-2])$/.test(month) && !month.startsWith("0000");
}

export function chartHistoryHref(month: string | undefined, target: ChartHistoryTarget): string | null {
  if (!validMonth(month)) return null;
  const query = new URLSearchParams({ month });
  if (target.category !== "ALL" && options[target.kind].some((option) => option.value === target.category)) query.set("category", target.category);
  if (target.kind === "investments") query.set("activity", "contributions");
  return `${paths[target.kind]}?${query.toString()}`;
}

export function chartHistorySeed(query: ChartHistorySearchParams, kind: ChartHistoryKind): ChartHistorySeed | undefined {
  if (!validMonth(query.month)) return undefined;
  const month = query.month;
  const year = Number(month.slice(0, 4)), number = Number(month.slice(5));
  const leap = year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0);
  const days = number === 2 ? (leap ? 29 : 28) : [4, 6, 9, 11].includes(number) ? 30 : 31;
  const category = typeof query.category === "string" && options[kind].some((option) => option.value === query.category) ? query.category : "ALL";
  return { category, dateFrom: `${month}-01`, dateTo: `${month}-${days}`,
    ...(kind === "investments" && query.activity === "contributions" ? { type: "CONTRIBUTIONS" } : {}) };
}
