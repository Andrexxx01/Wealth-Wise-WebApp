import { EXPENSE_CATEGORY_OPTIONS, INCOME_CATEGORY_OPTIONS } from "@/constants/finance-options";
import { historyColumns, type HistoryCsvKind } from "@/lib/finance-history-csv";

const escape = (value: unknown) => String(value ?? "").replace(/[&<>"']/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char]!);
const titles: Record<HistoryCsvKind, string> = { income: "Income", expenses: "Expenses", investments: "Investment transactions", loans: "Loans", "loan-payments": "Loan payments" };

// Money in the recorded ledger has at most four decimal places. Sum integer units
// so a long report does not accumulate floating point rounding errors.
function units(value: unknown): bigint {
  const raw = String(value ?? 0);
  if (!/^-?\d+(?:\.\d{1,4})?$/.test(raw)) throw new Error("Invalid recorded amount.");
  const negative = raw.startsWith("-");
  const [whole, fraction = ""] = raw.replace(/^-/, "").split(".");
  const result = BigInt(whole) * BigInt(10000) + BigInt(fraction.padEnd(4, "0"));
  return negative ? -result : result;
}
function decimal(value: bigint): string {
  const raw = (value < BigInt(0) ? -value : value).toString().padStart(5, "0");
  const fraction = raw.slice(-4).replace(/0+$/, "");
  return `${value < BigInt(0) ? "-" : ""}${raw.slice(0, -4)}${fraction ? "." + fraction : ""}`;
}

// Use the same local calendar as history filters; a recorded date-only value
// must not move to the preceding month when the browser is west of UTC.
function reportMonth(value: unknown): string {
  if (typeof value !== "string" || !value) return "Unknown date";
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    const date = new Date(`${value}T00:00:00.000Z`);
    return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value
      ? value.slice(0, 7) : "Unknown date";
  }
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Unknown date";
  return `${String(date.getFullYear()).padStart(4, "0")}-${String(date.getMonth() + 1).padStart(2, "0")}`;
}

export function buildHistoryPrintReport(kind: HistoryCsvKind, records: readonly object[], filters: Record<string, string> = {}, now = new Date(), { includeDetails = true }: { includeDetails?: boolean } = {}): string {
  const columns = historyColumns(kind).filter((column) => !["id", "assetId", "loanId"].includes(column.key));
  const months = new Map<string, Map<string, { count: number; amount: bigint }>>();
  const categories = new Map<string, Map<string, { count: number; amount: bigint }>>();
  const totals = new Map<string, Map<string, bigint>>();
  function add(currency: string, label: string, amount: bigint) {
    const group = totals.get(currency) ?? new Map<string, bigint>();
    group.set(label, (group.get(label) ?? BigInt(0)) + amount);
    totals.set(currency, group);
  }
  const body = records.map((record) => {
    if (!record || typeof record !== "object" || Array.isArray(record)) throw new Error("Invalid record.");
    const row = record as Record<string, unknown>;
    const currency = String(row.currencyCode ?? row.currency ?? "Unknown currency");
    if (kind === "income" || kind === "expenses") {
      const amount = units(row.amount);
      add(currency, "Amount", amount);
      const category = String(row.category ?? "Uncategorized");
      const group = categories.get(currency) ?? new Map<string, { count: number; amount: bigint }>();
      const previous = group.get(category);
      group.set(category, { count: (previous?.count ?? 0) + 1, amount: (previous?.amount ?? BigInt(0)) + amount });
      categories.set(currency, group);
      const month = reportMonth(row[kind === "income" ? "receivedAt" : "spentAt"]);
      const monthGroup = months.get(currency) ?? new Map<string, { count: number; amount: bigint }>();
      const previousMonth = monthGroup.get(month);
      monthGroup.set(month, { count: (previousMonth?.count ?? 0) + 1, amount: (previousMonth?.amount ?? BigInt(0)) + amount });
      months.set(currency, monthGroup);
    }
    else if (kind === "loans") {
      add(currency, "Principal", units(row.principalAmount));
      add(currency, "Remaining balance", units(row.remainingBalance));
      add(currency, "Planned monthly payments", units(row.monthlyPayment));
    } else if (kind === "loan-payments") {
      add(currency, "Principal paid", units(row.principalAmount));
      add(currency, "Interest paid", units(row.interestAmount));
      add(currency, "Fees", units(row.feeAmount));
      add(currency, "Total paid", units(row.principalAmount) + units(row.interestAmount) + units(row.feeAmount));
    } else {
      add(currency, `${String(row.type)} gross amount`, units(row.grossAmount));
      add(currency, "Transaction fees", units(row.feeAmount));
    }
    if (!includeDetails) return "";
    return "<tr>" + columns.map((column) => {
      const value = row[column.key];
      let formatted = String(value ?? "—");
      if (column.key.endsWith("At") && typeof value === "string" && !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
        const date = new Date(value);
        if (!Number.isNaN(date.getTime())) formatted = date.toLocaleString();
      }
      return `<td>${escape(formatted)}</td>`;
    }).join("") + "</tr>";
  }).join("");
  const filterLabels: Record<string, string> = { dateFrom: "From", dateTo: "Through", search: "Search", sort: "Order", category: "Category", frequency: "Frequency", type: "Type", status: "Status", loan: "Loan" };
  const selection = Object.entries(filters).filter(([, value]) => value && value !== "ALL").map(([key, value]) => `<li><strong>${escape(filterLabels[key] ?? key)}:</strong> ${escape(value)}</li>`).join("");
  const summary = [...totals].map(([currency, values]) => `<section><h3>${escape(currency)}</h3><ul>${[...values].map(([label, amount]) => `<li>${escape(label)}: ${escape(decimal(amount))}</li>`).join("")}</ul></section>`).join("");
  const categoryOptions = kind === "income" ? INCOME_CATEGORY_OPTIONS : EXPENSE_CATEGORY_OPTIONS;
  const categorySummary = [...categories].sort(([a], [b]) => a.localeCompare(b)).map(([currency, values]) => {
    const rows = [...values].sort(([a, left], [b, right]) => left.amount === right.amount ? a.localeCompare(b) : left.amount > right.amount ? -1 : 1);
    return `<h3>${escape(currency)}</h3><table><thead><tr><th scope="col">Category</th><th scope="col">Records</th><th scope="col">Amount (${escape(currency)})</th></tr></thead><tbody>${rows.map(([category, value]) => {
      const label = categoryOptions.find((option) => option.value === category)?.label ?? category;
      return `<tr><td>${escape(label)}</td><td>${value.count}</td><td>${escape(decimal(value.amount))}</td></tr>`;
    }).join("")}</tbody><tfoot><tr><th scope="row">Total</th><td>${rows.reduce((sum, [, value]) => sum + value.count, 0)}</td><td>${escape(decimal(rows.reduce((sum, [, value]) => sum + value.amount, BigInt(0))))}</td></tr></tfoot></table>`;
  }).join("");
  const monthSummary = [...months].sort(([a], [b]) => a.localeCompare(b)).map(([currency, values]) => {
    const rows = [...values].sort(([a], [b]) => a.localeCompare(b));
    return `<h3>${escape(currency)}</h3><table><thead><tr><th scope="col">Month (YYYY-MM)</th><th scope="col">Records</th><th scope="col">Amount (${escape(currency)})</th></tr></thead><tbody>${rows.map(([month, value]) => `<tr><td>${escape(month)}</td><td>${value.count}</td><td>${escape(decimal(value.amount))}</td></tr>`).join("")}</tbody><tfoot><tr><th scope="row">Total</th><td>${rows.reduce((sum, [, value]) => sum + value.count, 0)}</td><td>${escape(decimal(rows.reduce((sum, [, value]) => sum + value.amount, BigInt(0))))}</td></tr></tfoot></table>`;
  }).join("");
  const timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>WealthWise — ${titles[kind]} history</title><style>
  @page { size: A4 landscape; margin: 12mm; }
  * { box-sizing: border-box; } body { font: 11px system-ui, sans-serif; color: #172334; background: white; margin: 24px; }
  h1 { font-size: 23px; } h2 { font-size: 16px; } h3 { font-size: 13px; } p { line-height: 1.5; }
  table { width: 100%; border-collapse: collapse; table-layout: fixed; font-size: 10px; } th, td { border: 1px solid #ccd6e2; padding: 6px; text-align: left; overflow-wrap: anywhere; white-space: pre-wrap; vertical-align: top; } th { background: #edf2f7; } thead { display: table-header-group; }
  tr { break-inside: avoid; } .totals { display: flex; flex-wrap: wrap; gap: 24px; } section { break-inside: avoid; } li { margin-bottom: 4px; } button { padding: 10px; cursor: pointer; }
  @media print { .toolbar { display: none; } body { margin: 0; } }
  </style></head><body><div class="toolbar"><button id="print-report" type="button">Print / Save PDF</button><p>Choose Save as PDF in your browser print dialog.</p></div>
  <h1>WealthWise — ${titles[kind]} history</h1><p>Generated ${escape(now.toLocaleString())} (${escape(timeZone)}). ${records.length} matching records, across all pages, in the selected order. Dates and times use this timezone; date-only records keep their recorded date.</p>
  <p><strong>Report content:</strong> ${includeDetails ? "Summary and transaction details" : "Summary only; transaction details omitted"}.</p>
  <h2>Selection</h2>${selection ? `<ul>${selection}</ul>` : "<p>All records; no filters.</p>"}
  <h2>Totals by original currency</h2><p>No currency conversion. Loan balances and planned payments are not cash paid. Investment gross amounts are grouped by transaction type and are not profit.</p><div class="totals">${summary || "<p>No records.</p>"}</div>
  ${categorySummary ? `<h2>Category breakdown</h2><p>Matching income or expense records only, grouped by original currency and ordered by amount from highest to lowest. Each currency total matches the summary above.</p>${categorySummary}` : ""}
  ${monthSummary ? `<h2>Monthly breakdown</h2><p>Months with matching records only, in chronological order, using the timezone above. Missing months do not imply zero activity outside this selection. Records with missing or invalid dates appear under Unknown date.</p>${monthSummary}` : ""}
  ${includeDetails ? `<h2>Records</h2><table><thead><tr>${columns.map((column) => `<th scope="col">${escape(column.label)}</th>`).join("")}</tr></thead><tbody>${body}</tbody></table>` : ""}</body></html>`;
}
