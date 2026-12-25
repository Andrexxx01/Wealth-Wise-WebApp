"use client";

import type { TemplateAction } from "./use-template-action";

import { templateCopyName } from "./template-list-utils";

import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { CURRENCY_OPTIONS, LOAN_CATEGORY_OPTIONS, LOAN_STATUS_OPTIONS } from "@/constants/finance-options";
import { useCurrentUser } from "@/features/auth/components/current-user-provider";
import type { CreateLoanFormValues } from "@/types/loan";
import { templateSchema, type FinanceTemplate } from "./template-schema";
import { writeTemplate } from "./template-client";

type LoanTemplate = Extract<FinanceTemplate, { kind: "LOAN" }>;
const fieldClass = "mt-2 w-full rounded-2xl border border-slate-300 bg-white px-4 py-3 text-sm text-slate-900";

export default function LoanTemplateEditor({ template, onSaved, onCancel, actions, duplicate = false }: {
  actions: TemplateAction; duplicate?: boolean; template?: LoanTemplate; onSaved: () => Promise<void>; onCancel: () => void;
}) {
  const { currentUser } = useCurrentUser();
  const [name, setName] = useState(duplicate && template ? templateCopyName(template.name) : template?.name ?? "");
  const [values, setValues] = useState<Omit<CreateLoanFormValues, "dueDate">>(template?.values ?? {
    title: "", lenderName: "", category: "PERSONAL", principalAmount: "",
    remainingBalance: "", monthlyPayment: "", currency: currentUser.currency,
    status: "ACTIVE", interestRate: "",
  });
  const { busy } = actions;
  const [error, setError] = useState("");
  function set(field: keyof typeof values, value: string) {
    setValues((previous) => ({ ...previous, [field]: value }));
  }
  async function save(event: FormEvent) {
    event.preventDefault();
    if (actions.isPending()) return;
    const parsed = templateSchema.safeParse({ kind: "LOAN", name, values });
    if (!parsed.success) { setError(parsed.error.issues[0]?.message ?? "Invalid template."); return; }
    if (!actions.begin()) return; setError("");
    try { await writeTemplate(parsed.data, duplicate ? undefined : template?.id); await onSaved(); }
    catch (error) { setError(error instanceof Error ? error.message : "Unable to save template."); }
    finally { actions.finish(); }
  }
  const amounts = [
    { field: "principalAmount", label: "Principal amount", min: "0.01", max: "9999999999.99" },
    { field: "remainingBalance", label: "Starting remaining balance", min: "0", max: "9999999999.99" },
    { field: "monthlyPayment", label: "Monthly payment", min: "0", max: "9999999999.99" },
    { field: "interestRate", label: "Interest rate (%) — optional", min: "0", max: "999.99" },
  ] as const;
  const selects = [
    { field: "currency", label: "Currency", options: CURRENCY_OPTIONS },
    { field: "category", label: "Category", options: LOAN_CATEGORY_OPTIONS },
    { field: "status", label: "Starting status", options: LOAN_STATUS_OPTIONS },
  ] as const;
  return (
    <form onSubmit={save} aria-busy={busy} className="rounded-[28px] border border-slate-200 bg-white p-6">
      <h2 className="text-xl font-bold text-slate-900">{template && !duplicate ? "Edit" : "Create"} Loan template</h2>
      <p className="mt-2 text-sm text-slate-500">Choose the due date and review the starting balance each time you use this template.</p>
      <fieldset disabled={busy} className="mt-5 grid gap-4 sm:grid-cols-2">
        <label className="text-sm font-semibold text-slate-900">Template name<input required minLength={2} maxLength={80} value={name} onChange={(e) => setName(e.target.value)} className={fieldClass} /></label>
        <label className="text-sm font-semibold text-slate-900">Loan title<input required minLength={2} maxLength={80} value={values.title} onChange={(e) => set("title", e.target.value)} className={fieldClass} /></label>
        <label className="text-sm font-semibold text-slate-900">Lender name<input required minLength={2} maxLength={80} value={values.lenderName} onChange={(e) => set("lenderName", e.target.value)} className={fieldClass} /></label>
        {amounts.map(({ field, label, min, max }) => <label key={field} className="text-sm font-semibold text-slate-900">{label}<input required={field !== "interestRate"} type="number" min={min} max={max} step="0.01" value={values[field] ?? ""} onChange={(e) => set(field, e.target.value)} className={fieldClass} /></label>)}
        {selects.map(({ field, label, options }) => <label key={field} className="text-sm font-semibold text-slate-900">{label}<select value={values[field]} onChange={(e) => set(field, e.target.value)} className={fieldClass}>{options.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}</select></label>)}
      </fieldset>
      {error && <p role="alert" className="mt-4 text-sm text-red-600">{error}</p>}
      <div className="mt-5 flex gap-3"><Button type="submit" disabled={busy}>{busy ? "Saving..." : "Save template"}</Button><Button type="button" variant="outline" disabled={busy} onClick={() => { if (!actions.isPending()) onCancel(); }}>Cancel</Button></div>
    </form>
  );
}
