"use client";

import "./templates-ui.css";
import TemplateCard from "./template-card";
import UseTemplateDialog from "./use-template-dialog";
import { investmentTemplateError } from "./investment-template-schema";
import useTemplateAction, { type TemplateAction } from "./use-template-action";

import { templateMatchesSearch } from "./template-list-utils";
import { useFinance } from "@/features/finance/components/finance-provider";
import { templateCopyName } from "./template-list-utils";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import {
  CURRENCY_OPTIONS, INCOME_CATEGORY_OPTIONS, INCOME_FREQUENCY_OPTIONS,
  EXPENSE_CATEGORY_OPTIONS, EXPENSE_TYPE_OPTIONS,
} from "@/constants/finance-options";
import { useCurrentUser } from "@/features/auth/components/current-user-provider";
import { templateSchema, type FinanceTemplate, type TemplateKind } from "./template-schema";
import InvestmentTemplateEditor from "./investment-template-editor";
import LoanTemplateEditor from "./loan-template-editor";
import { useTemplates, writeTemplate } from "./template-client";

const kindLabels = { INCOME: "Income", EXPENSE: "Expense", LOAN: "Loan", INVESTMENT: "Investment" };
const kindLinks = { INCOME: "/income", EXPENSE: "/expenses", LOAN: "/loans", INVESTMENT: "/investments" };

const fieldClass = "mt-2 w-full rounded-2xl border border-slate-300 bg-white px-4 py-3 text-sm text-slate-900";
const panelClass = "rounded-[28px] border border-slate-200 bg-white p-6";

function TemplateEditor({ kind, template, onSaved, onCancel, actions, duplicate = false }: {
  actions: TemplateAction; duplicate?: boolean; kind: Exclude<TemplateKind, "LOAN" | "INVESTMENT">; template?: Extract<FinanceTemplate, { kind: "INCOME" | "EXPENSE" }>; onSaved: () => Promise<void>; onCancel: () => void;
}) {
  const { currentUser } = useCurrentUser();
  const [name, setName] = useState(duplicate && template ? templateCopyName(template.name) : template?.name ?? "");
  const [values, setValues] = useState({
    title: template?.values.title ?? "",
    amount: template?.values.amount ?? "",
    category: template?.values.category ?? (kind === "INCOME" ? "SALARY" : "FOOD"),
    currency: template?.values.currency ?? currentUser.currency,
    frequency: template?.kind === "INCOME" ? template.values.frequency : "MONTHLY",
    type: template?.kind === "EXPENSE" ? template.values.type : "ESSENTIAL",
    notes: template?.values.notes ?? "",
  });
  const { busy } = actions;
  const [message, setMessage] = useState("");
  function set(field: keyof typeof values, value: string) {
    setValues((previous) => ({ ...previous, [field]: value }));
  }
  async function save(event: FormEvent) {
    event.preventDefault();
    if (actions.isPending()) return;
    const parsed = templateSchema.safeParse({ kind, name, values });
    if (!parsed.success) { setMessage(parsed.error.issues[0]?.message ?? "Invalid template."); return; }
    if (!actions.begin()) return;
    setMessage("");
    try { await writeTemplate(parsed.data, duplicate ? undefined : template?.id); await onSaved(); }
    catch (error) { setMessage(error instanceof Error ? error.message : "Unable to save template."); }
    finally { actions.finish(); }
  }
  const selects = [
    { field: "currency" as const, label: "Currency", options: CURRENCY_OPTIONS },
    { field: "category" as const, label: "Category", options: kind === "INCOME" ? INCOME_CATEGORY_OPTIONS : EXPENSE_CATEGORY_OPTIONS },
    ...(kind === "INCOME"
      ? [{ field: "frequency" as const, label: "Frequency", options: INCOME_FREQUENCY_OPTIONS }]
      : [{ field: "type" as const, label: "Expense type", options: EXPENSE_TYPE_OPTIONS }]),
  ];
  return (
    <form onSubmit={save} aria-busy={busy} className={panelClass}>
      <h2 className="text-xl font-bold text-slate-900">{template && !duplicate ? "Edit" : "Create"} {kind === "INCOME" ? "Income" : "Expense"} template</h2>
      <p className="mt-2 text-sm text-slate-500">Choose the transaction date each time you use this template.</p>
      <fieldset disabled={busy} className="mt-5 grid gap-4 sm:grid-cols-2">
        <label className="text-sm font-semibold text-slate-900">Template name<input required minLength={2} maxLength={80} value={name} onChange={(e) => setName(e.target.value)} className={fieldClass} /></label>
        <label className="text-sm font-semibold text-slate-900">Transaction title<input required minLength={2} maxLength={80} value={values.title} onChange={(e) => set("title", e.target.value)} className={fieldClass} /></label>
        <label className="text-sm font-semibold text-slate-900">Amount<input required type="number" min="0.01" max="9999999999.99" step="0.01" value={values.amount} onChange={(e) => set("amount", e.target.value)} className={fieldClass} /></label>
        {selects.map(({ field, label, options }) => <label key={field} className="text-sm font-semibold text-slate-900">{label}<select value={values[field]} onChange={(e) => set(field, e.target.value)} className={fieldClass}>{options.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}</select></label>)}
        <label className="text-sm font-semibold text-slate-900 sm:col-span-2">Notes<textarea maxLength={200} value={values.notes} onChange={(e) => set("notes", e.target.value)} className={fieldClass} /></label>
      </fieldset>
      {message && <p role="alert" className="mt-4 text-sm text-red-600">{message}</p>}
      <div className="mt-5 flex gap-3">
        <Button type="submit" disabled={busy}>{busy ? "Saving..." : "Save template"}</Button>
        <Button type="button" variant="outline" disabled={busy} onClick={() => { if (!actions.isPending()) onCancel(); }}>Cancel</Button>
      </div>
    </form>
  );
}

export default function TemplatesPageClient() {
  const { templates, loading, error, reload } = useTemplates();
  const { investmentPortfolioV2, isInvestmentPortfolioV2Loading, investmentPortfolioV2Error } = useFinance();
  const [usingTemplate, setUsingTemplate] = useState<FinanceTemplate | null>(null);
  const [search, setSearch] = useState("");
  const [duplicate, setDuplicate] = useState(false);
  const [editorVersion, setEditorVersion] = useState(0);
  const [kind, setKind] = useState<TemplateKind>("EXPENSE");
  const [editor, setEditor] = useState<FinanceTemplate | "new" | null>(null);
  const [page, setPage] = useState(1);
  const actions = useTemplateAction();
  const { busy } = actions;
  const [message, setMessage] = useState("");
  const kindTemplates = templates.filter((row) => row.kind === kind);
  const filtered = kindTemplates.filter((row) => {
    const asset = row.kind === "INVESTMENT"
      ? investmentPortfolioV2?.data.find((asset) => asset.assetId === row.values.assetId)
      : undefined;
    return templateMatchesSearch(row, search, asset ? asset.name + " " + (asset.symbol ?? "") : "");
  });
  const pages = Math.max(1, Math.ceil(filtered.length / 6));
  const currentPage = Math.min(page, pages);
  function openEditor(row?: FinanceTemplate, copy = false) {
    if (actions.isPending()) return;
    setEditor(row ?? "new");
    setDuplicate(copy);
    setEditorVersion((value) => value + 1);
    setMessage(copy ? "Review this copy and choose Save template to create it." : "");
  }
  async function remove(row: FinanceTemplate) {
    if (actions.isPending() || !window.confirm(`Delete template "${row.name}"? Existing transactions will remain.`)) return;
    if (!actions.begin()) return;
    setMessage("");
    try {
      const response = await fetch(`/api/templates/${encodeURIComponent(row.id)}`, { method: "DELETE" });
      if (!response.ok) { const body = await response.json(); throw new Error(body.message ?? "Unable to delete template."); }
      if (editor !== "new" && editor?.id === row.id) setEditor(null);
      setMessage("Template deleted.");
      await reload();
    } catch (error) { setMessage(error instanceof Error ? error.message : "Unable to delete template."); }
    finally { actions.finish(); }
  }
  return (
    <div data-templates-page className="space-y-6">
      <div className="ww-template-page-heading flex flex-wrap items-center justify-between gap-4">
        <div><h1 className="text-3xl font-black text-slate-900">Templates</h1><p className="mt-2 text-slate-500">Reuse Income, Expense, Loan, and Investment details with a different date.</p></div>
        <Button disabled={busy} onClick={() => openEditor()}>Create template</Button>
      </div>
      <div className="ww-template-tabs" role="group" aria-label="Template categories">
        {(["EXPENSE", "INCOME", "LOAN", "INVESTMENT"] as const).map((value) => <Button key={value} variant={kind === value ? "default" : "outline"} aria-pressed={kind === value} disabled={busy} onClick={() => { if (actions.isPending()) return; setKind(value); setPage(1); setEditor(null); setMessage(""); }}>{kindLabels[value]} <span>{templates.filter((row) => row.kind === value).length}</span></Button>)}
        <Link className="self-center text-sm font-semibold text-emerald-600" href={kindLinks[kind]}>Go to {kindLabels[kind]}</Link>
      </div>
      <div className="ww-template-search">
        <label htmlFor="template-search" className="text-sm font-semibold text-slate-900">Search templates</label>
        <div className="mt-2 flex gap-2">
          <input id="template-search" type="search" value={search} onChange={(event) => { setSearch(event.target.value); setPage(1); }} placeholder="Search name, title, category, lender, or asset" className="min-w-0 flex-1 rounded-2xl border border-slate-300 bg-white px-4 py-3 text-sm text-slate-900" />
          {search && <Button type="button" variant="outline" onClick={() => { setSearch(""); setPage(1); }}>Clear</Button>}
        </div>
        {!loading && !error && <p role="status" className="mt-2 text-sm text-slate-500">{filtered.length} of {kindTemplates.length} templates</p>}
      </div>
      {editor && (kind === "INVESTMENT"
        ? <InvestmentTemplateEditor key={editorVersion} actions={actions} duplicate={duplicate} template={editor !== "new" && editor.kind === "INVESTMENT" ? editor : undefined} onCancel={() => { if (!actions.isPending()) setEditor(null); }} onSaved={async () => { setEditor(null); setMessage("Template saved."); await reload(); }} />
        : kind === "LOAN"
        ? <LoanTemplateEditor key={editorVersion} actions={actions} duplicate={duplicate} template={editor !== "new" && editor.kind === "LOAN" ? editor : undefined} onCancel={() => { if (!actions.isPending()) setEditor(null); }} onSaved={async () => { setEditor(null); setMessage("Template saved."); await reload(); }} />
        : <TemplateEditor key={editorVersion} actions={actions} duplicate={duplicate} kind={kind} template={editor !== "new" && editor.kind !== "LOAN" && editor.kind !== "INVESTMENT" ? editor : undefined} onCancel={() => { if (!actions.isPending()) setEditor(null); }} onSaved={async () => { setEditor(null); setMessage("Template saved."); await reload(); }} />)}
      {message && <p role="status" className="text-sm text-slate-600">{message}</p>}
      {error && <p role="alert" className="text-red-600">{error} <button onClick={() => void reload()} className="underline">Retry</button></p>}
      {loading ? <p className="text-slate-500">Loading templates...</p> : !filtered.length && !error ? <p className={panelClass + " text-slate-600"}>{kindTemplates.length ? "No matching templates. Try a different search or clear the search." : "No " + kindLabels[kind] + " templates yet. Create one above or save it from the Add transaction form."}</p> : null}
      <div className="ww-template-grid">
        {filtered.slice((currentPage - 1) * 6, currentPage * 6).map((row) => {
          const asset = row.kind === "INVESTMENT" ? investmentPortfolioV2?.data.find((asset) => asset.assetId === row.values.assetId) : undefined;
          const problem = row.kind === "INVESTMENT" ? isInvestmentPortfolioV2Loading ? "Loading investment assets…" : investmentPortfolioV2Error ? "Investment assets unavailable. Refresh Investments before using this template." : investmentTemplateError(row.values, investmentPortfolioV2?.data ?? []) : null;
          return <TemplateCard key={row.id} template={row} assetName={asset?.name} problem={problem} actions={<>
            <Button className="ww-template-use" disabled={busy || loading || !!error || !!problem} onClick={() => { if (!actions.isPending()) setUsingTemplate(row); }}>Use template</Button>
            <div className="ww-template-secondary"><Button variant="outline" disabled={busy || loading} onClick={() => openEditor(row)}>Edit</Button><Button variant="outline" disabled={busy || loading} onClick={() => openEditor(row, true)}>Duplicate</Button><Button variant="outline" disabled={busy || loading} onClick={() => void remove(row)}>Delete</Button></div>
          </>} />;
        })}
      </div>
      {usingTemplate && <UseTemplateDialog key={usingTemplate.id} template={usingTemplate} onClose={() => setUsingTemplate(null)} />}
      {pages > 1 && <nav aria-label="Template pages" className="flex items-center gap-4"><Button variant="outline" disabled={currentPage === 1} onClick={() => setPage(currentPage - 1)}>Previous</Button><span className="text-sm text-slate-600">{currentPage} / {pages}</span><Button variant="outline" disabled={currentPage === pages} onClick={() => setPage(currentPage + 1)}>Next</Button></nav>}
    </div>
  );
}
