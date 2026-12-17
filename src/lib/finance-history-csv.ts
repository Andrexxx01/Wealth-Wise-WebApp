import { csvCell } from "@/features/settings/lib/financial-csv";

export type HistoryCsvKind = "income" | "expenses" | "investments" | "loans" | "loan-payments";
type Column = { key: string; label: string; numeric?: boolean };
const text = (key: string, label: string): Column => ({ key, label });
const number = (key: string, label: string): Column => ({ key, label, numeric: true });
const columns: Record<HistoryCsvKind, Column[]> = {
  income: [text("receivedAt", "Date"), text("title", "Title"), text("category", "Category"), number("amount", "Amount"), text("currency", "Currency"), text("frequency", "Frequency"), text("notes", "Notes"), text("id", "Record ID")],
  expenses: [text("spentAt", "Date"), text("title", "Title"), text("category", "Category"), text("type", "Type"), number("amount", "Amount"), text("currency", "Currency"), text("notes", "Notes"), text("id", "Record ID")],
  investments: [text("transactedAt", "Date"), text("assetName", "Asset"), text("assetSymbol", "Symbol"), text("category", "Category"), text("type", "Transaction type"), number("quantity", "Quantity"), number("grossAmount", "Gross amount"), number("feeAmount", "Fee amount"), text("currencyCode", "Currency"), text("notes", "Notes"), text("id", "Record ID"), text("assetId", "Asset ID")],
  loans: [text("title", "Title"), text("lenderName", "Lender"), text("category", "Category"), number("principalAmount", "Principal"), number("remainingBalance", "Remaining balance"), number("monthlyPayment", "Monthly payment"), number("interestRate", "Interest rate"), text("currency", "Currency"), text("dueDate", "Due date"), text("status", "Status"), text("notes", "Notes"), text("id", "Record ID")],
  "loan-payments": [text("paidAt", "Payment date"), text("loanTitle", "Loan"), text("category", "Category"), number("principalAmount", "Principal paid"), number("interestAmount", "Interest paid"), number("feeAmount", "Fees"), text("currency", "Currency"), text("notes", "Notes"), text("id", "Record ID"), text("loanId", "Loan ID")],
};

export function historyColumns(kind: HistoryCsvKind): readonly Column[] {
  if (!columns[kind]) throw new Error("Invalid history category.");
  return columns[kind];
}

export function buildHistoryCsv(kind: HistoryCsvKind, rows: readonly object[]): string {
  const definition = columns[kind];
  if (!definition) throw new Error("Invalid history category.");
  const lines = [definition.map((column) => csvCell(column.label)).join(",")];
  for (const row of rows) {
    if (!row || typeof row !== "object" || Array.isArray(row)) throw new Error("Invalid history record.");
    const values = row as Record<string, unknown>;
    lines.push(definition.map((column) => csvCell(values[column.key], column.numeric)).join(","));
  }
  return "\uFEFF" + lines.join("\r\n") + "\r\n";
}

export function historyCsvFilename(kind: HistoryCsvKind, date = new Date()): string {
  const day = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
  return `wealthwise-${kind}-history-filtered-${day}.csv`;
}
