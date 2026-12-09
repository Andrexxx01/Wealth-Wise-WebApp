import type { UserCurrency } from "@/types/user-subscription";

export type MonthlyChartExportItem = {
  month?: string;
  label: string;
  series: { label: string; amount?: number }[];
};

export function canExportMonthlyChart(months: MonthlyChartExportItem[]): boolean {
  return months.length > 0 && months.every((month) =>
    /^\d{4}-(0[1-9]|1[0-2])$/.test(month.month ?? "") &&
    month.series.length > 0 && month.series.every((series) =>
      typeof series.amount === "number" && Number.isFinite(series.amount),
    ),
  );
}

function textCell(value: string): string {
  // Quoting is insufficient to prevent spreadsheet formulas in text cells.
  const safe = /^[\s\u0000-\u001f]*[=+@-]/.test(value) ? "'" + value : value;
  return '"' + safe.replace(/"/g, '""') + '"';
}

export function buildMonthlyChartCsv(months: MonthlyChartExportItem[], currency: UserCurrency): string {
  if (!canExportMonthlyChart(months)) throw new Error("Chart amounts are not available.");
  const rows = ["Month,Category,Amount,Currency"];
  for (const month of months) {
    for (const series of month.series) {
      rows.push([textCell(month.month!), textCell(series.label), String(series.amount), textCell(currency)].join(","));
    }
  }
  return "\uFEFF" + rows.join("\r\n") + "\r\n";
}

export function monthlyChartCsvFilename(months: MonthlyChartExportItem[], currency: UserCurrency): string {
  if (!canExportMonthlyChart(months)) throw new Error("Chart amounts are not available.");
  const category = months[0].series.map((series) => series.label).join("-")
    .toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 60) || "amount";
  return `wealthwise-chart-${category}-${months[0].month}-to-${months.at(-1)!.month}-${currency}.csv`;
}
