import { buildMonthlyChartSummary, type ChartSummaryMonth } from "@/lib/finance-chart-summary";

export function buildChartPeriodComparison(current: ChartSummaryMonth[], previous: ChartSummaryMonth[] | null) {
  if (!previous || current.length !== previous.length) return null;
  const selected = buildMonthlyChartSummary(current), baseline = buildMonthlyChartSummary(previous);
  if (!selected || !baseline || selected.series.length !== baseline.series.length) return null;
  const rows = selected.series.map((series, index) => {
    const prior = baseline.series[index];
    if (prior.label !== series.label) return null;
    const difference = series.total - prior.total;
    if (!Number.isFinite(difference)) return null;
    const percentage = prior.total === 0 ? null : difference / Math.abs(prior.total) * 100;
    return { label: series.label, current: series.total, previous: prior.total, difference,
      percentage: percentage !== null && Number.isFinite(percentage) ? percentage : null };
  });
  if (rows.some((row) => row === null)) return null;
  return rows.filter((row) => row !== null);
}
