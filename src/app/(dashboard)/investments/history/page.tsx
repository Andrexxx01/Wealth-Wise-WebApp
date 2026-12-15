import InvestmentsHistoryPageClient from "@/features/investments/components/investments-history-page-client";
import { chartHistorySeed, type ChartHistorySearchParams } from "@/lib/finance-chart-history";

export default async function Page({ searchParams }: { searchParams: Promise<ChartHistorySearchParams> }) {
  const seed = chartHistorySeed(await searchParams, "investments");
  return <InvestmentsHistoryPageClient key={JSON.stringify(seed) ?? "all"} initialChartFilters={seed} />;
}
