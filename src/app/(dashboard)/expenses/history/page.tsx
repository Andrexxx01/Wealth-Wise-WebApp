import ExpensesHistoryPageClient from "@/features/expenses/components/expenses-history-page-client";
import { chartHistorySeed, type ChartHistorySearchParams } from "@/lib/finance-chart-history";

export default async function Page({ searchParams }: { searchParams: Promise<ChartHistorySearchParams> }) {
  const seed = chartHistorySeed(await searchParams, "expenses");
  return <ExpensesHistoryPageClient key={JSON.stringify(seed) ?? "all"} initialChartFilters={seed} />;
}
