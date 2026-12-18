"use client";

import { buildHistoryPrintReport } from "@/lib/finance-history-report";
import { useId, useState } from "react";
import { Button } from "@/components/ui/button";
import { buildHistoryCsv, historyCsvFilename, type HistoryCsvKind } from "@/lib/finance-history-csv";

export default function HistoryCsvExport({ kind, rows, disabled = false, reportFilters = {} }: {
  kind: HistoryCsvKind;
  rows: readonly object[];
  disabled?: boolean;
  reportFilters?: Record<string, string>;
}) {
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [includeDetails, setIncludeDetails] = useState(true);
  const reportContentId = useId();
  function download() {
    if (disabled || rows.length === 0) return;
    setMessage(""); setError("");
    try {
      const blob = new Blob([buildHistoryCsv(kind, rows)], { type: "text/csv;charset=utf-8" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      try {
        link.href = url;
        link.download = historyCsvFilename(kind);
        document.body.appendChild(link);
        link.click();
      } finally {
        link.remove();
        window.setTimeout(() => URL.revokeObjectURL(url), 60000);
      }
      setMessage(`Download requested for ${rows.length} matching records. Check your browser downloads.`);
    } catch {
      setError("Unable to export these records. Please try again.");
    }
  }
  function printReport() {
    if (disabled || rows.length === 0) return;
    setMessage(""); setError("");
    const reportWindow = window.open("", "_blank");
    if (!reportWindow) { setError("Allow pop-ups for WealthWise, then try again."); return; }
    try {
      reportWindow.opener = null;
      const html = buildHistoryPrintReport(kind, rows, reportFilters, new Date(), { includeDetails });
      reportWindow.document.open();
      reportWindow.document.write(html);
      reportWindow.document.close();
      reportWindow.document.getElementById("print-report")?.addEventListener("click", () => {
        reportWindow.focus(); reportWindow.print();
      });
      setMessage("Report opened in a new tab. Click Print / Save PDF, then choose Save as PDF.");
    } catch {
      reportWindow.close();
      setError("Unable to prepare these records for printing. Please try again.");
    }
  }
  return (
    <div className="space-y-2 rounded-2xl border border-slate-200 bg-white p-4">
      <Button type="button" variant="outline" disabled={disabled || rows.length === 0} onClick={download}>Export filtered CSV ({rows.length})</Button>
      <div className="flex flex-wrap items-end gap-3">
        <div className="space-y-1">
          <label htmlFor={reportContentId} className="block text-sm font-medium text-slate-700">PDF report content</label>
          <select id={reportContentId} value={includeDetails ? "full" : "summary"} disabled={disabled || rows.length === 0}
            onChange={(event) => { setIncludeDetails(event.target.value !== "summary"); setMessage(""); setError(""); }}
            className="h-11 rounded-xl border border-slate-300 bg-white px-3 text-sm text-slate-900">
            <option value="full">Summary and transaction details</option>
            <option value="summary">Summary only</option>
          </select>
        </div>
        <Button type="button" variant="outline" disabled={disabled || rows.length === 0} onClick={printReport}>Print / Save PDF ({rows.length})</Button>
      </div>
      <p className="text-sm text-slate-500">Summary only includes totals and available category/monthly breakdowns. CSV always includes transaction details.</p>
      <p className="text-sm text-slate-500">Exports all matching records in the selected order, across all pages. Amounts and currencies are the original recorded values.</p>
      {message && <p role="status" className="text-sm text-emerald-600">{message}</p>}
      {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
    </div>
  );
}
