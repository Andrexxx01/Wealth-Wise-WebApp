import type { ReactNode } from "react";
import { Bookmark } from "lucide-react";
import type { FinanceTemplate } from "./template-schema";
import { formatEnumLabel } from "@/lib/formatters";

export default function TemplateCard({ template, assetName, problem, actions }: {
  template: FinanceTemplate; assetName?: string; problem?: string | null; actions: ReactNode;
}) {
  const v = template.values;
  const currency = template.kind === "INVESTMENT" ? template.values.currencyCode : template.values.currency;
  const amount = template.kind === "INVESTMENT" ? template.values.grossAmount : template.kind === "LOAN" ? template.values.principalAmount : template.values.amount;
  const money = (value: string) => new Intl.NumberFormat(currency === "IDR" ? "id-ID" : "en-US", { style: "currency", currency, maximumFractionDigits: currency === "IDR" ? 0 : 4 }).format(Number(value));
  return <article className="ww-template-card">
    <header><span className="ww-template-icon" aria-hidden="true"><Bookmark size={19} /></span><div><h2>{template.name}</h2><p>{template.kind === "INVESTMENT" ? assetName ?? "Asset unavailable" : template.values.title}</p></div></header>
    <strong className="ww-template-amount">{money(amount)}</strong>
    <div className="ww-template-tags"><span>{currency}</span><span>{template.kind === "INVESTMENT" ? formatEnumLabel(template.values.type) : formatEnumLabel(template.values.category)}</span><span>{template.kind === "INCOME" ? formatEnumLabel(template.values.frequency) : template.kind === "EXPENSE" ? formatEnumLabel(template.values.type) : template.kind === "LOAN" ? formatEnumLabel(template.values.status) : "Investment"}</span></div>
    <details className="ww-template-details"><summary>Template details</summary><dl>
      {template.kind === "LOAN" && <><div><dt>Lender</dt><dd>{template.values.lenderName}</dd></div><div><dt>Remaining balance</dt><dd>{money(template.values.remainingBalance)}</dd></div><div><dt>Monthly payment</dt><dd>{money(template.values.monthlyPayment)}</dd></div></>}
      {template.kind === "INVESTMENT" && <><div><dt>Quantity</dt><dd>{template.values.quantity || "Not applicable"}</dd></div><div><dt>Fee</dt><dd>{money(template.values.feeAmount)}</dd></div></>}
    </dl>{"notes" in v && v.notes && <p>{v.notes}</p>}<p>Choose the transaction date and review the form before saving.</p></details>
    {problem && <p className="ww-template-problem">{problem}</p>}
    <footer>{actions}</footer>
  </article>;
}
