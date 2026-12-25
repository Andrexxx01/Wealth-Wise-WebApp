"use client";

import useTemplateAction from "./use-template-action";

import { useId, useState } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { templateSchema, type FinanceTemplate, type TemplateKind } from "./template-schema";
import { useTemplates, writeTemplate } from "./template-client";

type Props = {
  kind: TemplateKind;
  getValues: () => unknown;
  onApply: (template: FinanceTemplate) => void | string;
  disabled: boolean;
};

export default function TemplateTools({ kind, getValues, onApply, disabled }: Props) {
  const id = useId();
  const { templates, loading, error, reload } = useTemplates();
  const [name, setName] = useState("");
  const actions = useTemplateAction();
  const saving = actions.busy;
  const [message, setMessage] = useState("");
  async function save() {
    if (disabled || actions.isPending()) return;
    setMessage("");
    const parsed = templateSchema.safeParse({ kind, name, values: getValues() });
    if (!parsed.success) {
      setMessage(parsed.error.issues[0]?.message ?? "Complete the transaction fields first.");
      return;
    }
    if (!actions.begin()) return;
    try {
      await writeTemplate(parsed.data);
      setName("");
      setMessage("Template saved. No transaction was created.");
      await reload();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Unable to save template.");
    } finally { actions.finish(); }
  }
  return (
    <section className="mb-6 space-y-3 rounded-2xl border border-slate-200 bg-slate-50 p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <label htmlFor={id} className="text-sm font-bold text-slate-900">Use a template</label>
        <Link href="/templates" className="text-sm font-semibold text-emerald-600">Manage templates</Link>
      </div>
      <select id={id} value="" disabled={disabled || saving || loading} onChange={(event) => {
        if (disabled || actions.isPending()) return;
        const template = templates.find((row) => row.id === event.target.value && row.kind === kind);
        if (template) { const problem = onApply(template); setMessage(problem || "Template applied. Choose a date and review before saving."); }
      }} className="w-full rounded-xl border border-slate-300 bg-white p-3 text-sm text-slate-900">
        <option value="">{loading ? "Loading templates..." : "Select a template"}</option>
        {templates.filter((row) => row.kind === kind).map((row) => <option key={row.id} value={row.id}>{row.name}</option>)}
      </select>
      {!loading && !templates.some((row) => row.kind === kind) && !error && <p className="text-sm text-slate-500">No templates yet. Fill the fields below, then save a template.</p>}
      {error && <p role="alert" className="text-sm text-red-600">{error} <button type="button" onClick={() => void reload()} className="underline">Retry</button></p>}
      <label htmlFor={id + "-name"} className="block text-sm font-semibold text-slate-900">New template name</label>
      <div className="flex flex-wrap gap-2">
        <input id={id + "-name"} value={name} onKeyDown={(event) => { if (event.key === "Enter") { event.preventDefault(); void save(); } }} maxLength={80} disabled={disabled || saving} onChange={(event) => setName(event.target.value)} placeholder="e.g. Monthly internet" className="min-w-0 flex-1 rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900" />
        <Button type="button" variant="outline" disabled={disabled || saving} onClick={() => void save()}>{saving ? "Saving..." : "Save as template"}</Button>
      </div>
      {message && <p role="status" className="text-sm text-slate-600">{message}</p>}
    </section>
  );
}
