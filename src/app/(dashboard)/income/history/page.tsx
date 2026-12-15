import IncomeHistoryPageClient from "@/features/income/components/income-history-page-client";
import { chartHistorySeed, type ChartHistorySearchParams } from "@/lib/finance-chart-history";

export default async function Page({ searchParams }: { searchParams: Promise<ChartHistorySearchParams> }) {
  const seed = chartHistorySeed(await searchParams, "income");
  return <IncomeHistoryPageClient key={JSON.stringify(seed) ?? "all"} initialChartFilters={seed} />;
}
