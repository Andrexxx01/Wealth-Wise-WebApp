export type ChartSummaryMonth = {
  label: string;
  series: { label: string; amount?: number }[];
};

type Extreme = { amount: number; months: string[] };
export type ChartSeriesSummary = {
  label: string;
  total: number;
  average: number;
  highest: Extreme;
  lowest: Extreme;
};

export function buildMonthlyChartSummary(months: ChartSummaryMonth[]): {
  monthCount: number;
  series: ChartSeriesSummary[];
  incomeExpenseDifference: number | null;
} | null {
  if (months.length === 0 || months[0].series.length === 0) return null;
  const labels = months[0].series.map((series) => series.label);
  if (new Set(labels).size !== labels.length || months.some((month) =>
    month.series.length !== labels.length || month.series.some((series, index) =>
      series.label !== labels[index] || typeof series.amount !== "number" || !Number.isFinite(series.amount),
    ),
  )) return null;

  const series = labels.map((label, index) => {
    const amounts = months.map((month) => month.series[index].amount!);
    const total = amounts.reduce((sum, amount) => sum + amount, 0);
    const highest = Math.max(...amounts), lowest = Math.min(...amounts);
    return {
      label, total, average: total / months.length,
      highest: { amount: highest, months: months.filter((_, i) => amounts[i] === highest).map((month) => month.label) },
      lowest: { amount: lowest, months: months.filter((_, i) => amounts[i] === lowest).map((month) => month.label) },
    };
  });
  if (series.some((item) => !Number.isFinite(item.total))) return null;
  const income = series.find((item) => item.label === "Income");
  const expense = series.find((item) => item.label === "Expense");
  return {
    monthCount: months.length,
    series,
    incomeExpenseDifference: income && expense ? income.total - expense.total : null,
  };
}
