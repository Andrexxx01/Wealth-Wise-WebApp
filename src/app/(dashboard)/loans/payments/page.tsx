import LoanPaymentsPage from "@/features/loans/components/loan-payments-page";
import { chartHistorySeed, type ChartHistorySearchParams } from "@/lib/finance-chart-history";

export default async function Page({ searchParams }: { searchParams: Promise<ChartHistorySearchParams> }) {
  const seed = chartHistorySeed(await searchParams, "loans");
  return <LoanPaymentsPage key={JSON.stringify(seed) ?? "all"} initialChartFilters={seed} />;
}
