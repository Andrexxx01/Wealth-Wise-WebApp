"use client";

import type { TemplateAction } from "./use-template-action";

import { templateCopyName } from "./template-list-utils";

import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { useFinance } from "@/features/finance/components/finance-provider";
import { templateSchema, type FinanceTemplate } from "./template-schema";
import { investmentTemplateError } from "./investment-template-schema";
import { writeTemplate } from "./template-client";

type InvestmentTemplate = Extract<FinanceTemplate, { kind: "INVESTMENT" }>;
const fieldClass = "mt-2 w-full rounded-2xl border border-slate-300 bg-white px-4 py-3 text-sm text-slate-900";

export function InvestmentTemplateSummary({ template }: { template: InvestmentTemplate }) {
  const { investmentPortfolioV2 } = useFinance();
  const asset = investmentPortfolioV2?.data.find((row) => row.assetId === template.values.assetId);
  return (
    <>
      <p className="mt-2 break-words text-slate-600">{asset?.name ?? "Asset unavailable"} · {template.values.type}</p>
      <p className="mt-3 font-bold text-emerald-600">{template.values.currencyCode} {template.values.grossAmount}</p>
      {template.values.quantity && <p className="mt-2 text-sm text-slate-500">Quantity: {template.values.quantity}</p>}
      <p className="mt-2 text-sm text-slate-500">Fee: {template.values.feeAmount}</p>
      {template.values.notes && <p className="mt-2 break-words text-sm text-slate-500">{template.values.notes}</p>}
    </>
  );
}

export default function InvestmentTemplateEditor({ template, onSaved, onCancel, actions, duplicate = false }: {
  actions: TemplateAction; duplicate?: boolean; template?: InvestmentTemplate; onSaved: () => Promise<void>; onCancel: () => void;
}) {
  const { investmentPortfolioV2, isInvestmentPortfolioV2Loading, investmentPortfolioV2Error } = useFinance();
  const assets = investmentPortfolioV2?.data ?? [];
  const available = assets.filter((row) => row.instrumentType !== "DEPOSIT" || (row.principalBalance ?? 0) > 0);
  const [name, setName] = useState(duplicate && template ? templateCopyName(template.name) : template?.name ?? "");
  const [values, setValues] = useState<InvestmentTemplate["values"]>(template?.values ?? {
    assetId: "", type: "BUY", quantity: "", grossAmount: "", feeAmount: "0",
    currencyCode: investmentPortfolioV2?.meta.displayCurrency ?? "USD", notes: "",
  });
  const { busy } = actions;
  const [error, setError] = useState("");
  const selected = available.find((row) => row.assetId === values.assetId);
  const types = selected?.positionKind === "PRINCIPAL"
    ? ["OPEN", ...((selected.principalBalance ?? 0) > 0 ? ["CLOSE"] : [])]
    : ["BUY", ...((selected?.quantity ?? 0) > 0 ? ["SELL"] : [])];
  const disabled = busy || isInvestmentPortfolioV2Loading || !!investmentPortfolioV2Error;
  function set(field: keyof typeof values, value: string) {
    setValues((previous) => ({ ...previous, [field]: value }));
  }
  async function save(event: FormEvent) {
    event.preventDefault();
    if (actions.isPending() || disabled) return;
    const parsed = templateSchema.safeParse({ kind: "INVESTMENT", name, values });
    if (!parsed.success) { setError(parsed.error.issues[0]?.message ?? "Invalid template."); return; }
    if (parsed.data.kind !== "INVESTMENT") return;
    const problem = investmentTemplateError(parsed.data.values, assets);
    if (problem) { setError(problem); return; }
    if (!actions.begin()) return; setError("");
    try { await writeTemplate(parsed.data, duplicate ? undefined : template?.id); await onSaved(); }
    catch (error) { setError(error instanceof Error ? error.message : "Unable to save template."); }
    finally { actions.finish(); }
  }
  return (
    <form onSubmit={save} aria-busy={busy} className="rounded-[28px] border border-slate-200 bg-white p-6">
      <h2 className="text-xl font-bold text-slate-900">{template && !duplicate ? "Edit" : "Create"} Investment template</h2>
      <p className="mt-2 text-sm text-slate-500">Use an existing asset. Review the amount, quantity, and transaction date each time you apply it.</p>
      {isInvestmentPortfolioV2Loading && <p className="mt-3 text-sm text-slate-500">Loading assets...</p>}
      {investmentPortfolioV2Error && <p role="alert" className="mt-3 text-sm text-red-600">{investmentPortfolioV2Error}</p>}
      {!isInvestmentPortfolioV2Loading && !investmentPortfolioV2Error && !available.length && <p className="mt-3 text-sm text-slate-500">Create an investment asset first. Deposits with no remaining principal are unavailable.</p>}
      <fieldset disabled={disabled} className="mt-5 grid gap-4 sm:grid-cols-2">
        <label className="text-sm font-semibold text-slate-900">Template name<input required minLength={2} maxLength={80} value={name} onChange={(e) => setName(e.target.value)} className={fieldClass} /></label>
        <label className="text-sm font-semibold text-slate-900">Asset<select required value={values.assetId} onChange={(e) => {
          const asset = available.find((row) => row.assetId === e.target.value);
          if (asset) setValues((previous) => ({ ...previous, assetId: asset.assetId,
            type: asset.positionKind === "PRINCIPAL" ? "OPEN" : "BUY",
            quantity: "", currencyCode: asset.transactionCurrencyCode ?? previous.currencyCode }));
        }} className={fieldClass}>
          <option value="">Select an asset</option>
          {values.assetId && !selected && <option value={values.assetId} disabled>Unavailable asset — select another</option>}
          {available.map((row) => <option key={row.assetId} value={row.assetId}>{row.name}{row.symbol ? " (" + row.symbol + ")" : ""}{row.isClosed ? " — Buy again" : ""}</option>)}
        </select></label>
        <label className="text-sm font-semibold text-slate-900">Transaction type<select value={values.type} onChange={(e) => set("type", e.target.value)} className={fieldClass}>
          {!types.includes(values.type) && <option value={values.type} disabled>{values.type} — unavailable</option>}
          {types.map((type) => <option key={type} value={type}>{type}</option>)}
        </select></label>
        {selected?.positionKind === "QUANTITY" && <label className="text-sm font-semibold text-slate-900">Quantity<input required type="number" min="0" step="any" value={values.quantity} onChange={(e) => set("quantity", e.target.value)} className={fieldClass} /></label>}
        <label className="text-sm font-semibold text-slate-900">Transaction amount<input required type="number" min="0" step="any" value={values.grossAmount} onChange={(e) => set("grossAmount", e.target.value)} className={fieldClass} /></label>
        <label className="text-sm font-semibold text-slate-900">Fee<input type="number" min="0" step="any" value={values.feeAmount} onChange={(e) => set("feeAmount", e.target.value)} className={fieldClass} /></label>
        <label className="text-sm font-semibold text-slate-900">Transaction currency<input required minLength={3} maxLength={3} readOnly={!!selected?.transactionCurrencyCode} value={values.currencyCode} onChange={(e) => set("currencyCode", e.target.value.toUpperCase())} className={fieldClass} /></label>
        <label className="text-sm font-semibold text-slate-900 sm:col-span-2">Notes<textarea maxLength={500} value={values.notes} onChange={(e) => set("notes", e.target.value)} className={fieldClass} /></label>
      </fieldset>
      {error && <p role="alert" className="mt-4 text-sm text-red-600">{error}</p>}
      <div className="mt-5 flex gap-3"><Button type="submit" disabled={disabled}>{busy ? "Saving..." : "Save template"}</Button><Button type="button" variant="outline" disabled={busy} onClick={() => { if (!actions.isPending()) onCancel(); }}>Cancel</Button></div>
    </form>
  );
}
