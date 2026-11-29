"use client";

import { useCallback, useEffect, useState } from "react";
import { templateSchema, type FinanceTemplate, type TemplateInput } from "./template-schema";

export async function writeTemplate(input: TemplateInput, id?: string) {
  const response = await fetch(id ? `/api/templates/${encodeURIComponent(id)}` : "/api/templates", {
    method: id ? "PATCH" : "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  });
  const body = await response.json();
  if (!response.ok) throw new Error(body.message ?? "Unable to save template.");
}

async function readTemplates(): Promise<FinanceTemplate[]> {
  const response = await fetch("/api/templates", { cache: "no-store" });
  const body = await response.json();
  if (!response.ok) throw new Error(body.message ?? "Unable to load templates.");
  return body.data.map((row: { id: string }) => ({
    ...templateSchema.parse(row), id: row.id,
  }));
}

export function useTemplates() {
  const [templates, setTemplates] = useState<FinanceTemplate[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const reload = useCallback(async () => {
    setLoading(true);
    setError("");
    try { setTemplates(await readTemplates()); }
    catch (error) { setError(error instanceof Error ? error.message : "Unable to load templates."); }
    finally { setLoading(false); }
  }, []);
  useEffect(() => {
    let active = true;
    readTemplates().then((rows) => {
      if (active) setTemplates(rows);
    }).catch((error: unknown) => {
      if (active) setError(error instanceof Error ? error.message : "Unable to load templates.");
    }).finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);
  return { templates, loading, error, reload };
}
