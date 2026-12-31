"use client";
import "@/components/dashboard/ledger-ui.css";
import "@/components/dashboard/loan-ui.css";
import { Receipt } from "lucide-react";
import FinanceDataStatus from "@/components/dashboard/finance-data-status";
import HistoryCsvExport from "@/components/dashboard/history-csv-export";
import type { ChartHistorySeed } from "@/lib/finance-chart-history";
import { LOAN_CATEGORY_OPTIONS } from "@/constants/finance-options";
import { isDateWithinRange } from "@/lib/finance-history-filters";
import { useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { useFinance } from "@/features/finance/components/finance-provider";
import { formatCurrency } from "@/lib/formatters";
import { loanPaymentSchema } from "@/features/loans/lib/payment-schema";
import type { LoanPaymentItem } from "@/types/loan-payment";

const fieldClass = "mt-2 w-full rounded-xl border border-slate-300 bg-white px-3 py-3 text-sm text-slate-900";
function localToday() {
  const now = new Date();
  return new Date(now.getTime() - now.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
}
function PaymentForm({ payment, onClose, onBusyChange, actionBusy, isActionPending }: {
  payment?: LoanPaymentItem;
  onClose: () => void;
  onBusyChange: (busy: boolean) => void;
  actionBusy: boolean;
  isActionPending: () => boolean;
}) {
  const { loanItems, addLoanPayment, updateLoanPayment } = useFinance();
  const [loanId, setLoanId] = useState(payment?.loanId ?? "");
  const [values, setValues] = useState({
    principalAmount: payment?.principalAmount ?? "", interestAmount: payment?.interestAmount ?? "0",
    feeAmount: payment?.feeAmount ?? "0", paidAt: payment?.paidAt ?? localToday(), notes: payment?.notes ?? "",
  });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const flight = useRef(false), requestKey = useRef<string | null>(null);
  const locked = busy || actionBusy;
  const loan = loanItems.find((item) => item.id === loanId);
  function set(field: keyof typeof values, value: string) { setValues((previous) => ({ ...previous, [field]: value })); }
  async function save(event: FormEvent) {
    event.preventDefault();
    if (flight.current || isActionPending()) return;
    const parsed = loanPaymentSchema.safeParse(values);
    if (!loan) { setError("Select a loan."); return; }
    if (!parsed.success) { setError(parsed.error.issues[0]?.message ?? "Invalid payment."); return; }
    flight.current = true; setBusy(true); onBusyChange(true); setError("");
    try {
      if (payment) await updateLoanPayment(loanId, payment.id, parsed.data);
      else {
        requestKey.current ??= crypto.randomUUID();
        await addLoanPayment(loanId, { ...parsed.data, requestKey: requestKey.current });
      }
      onClose();
    } catch (error) { setError(error instanceof Error ? error.message : "Unable to save payment."); }
    finally { flight.current = false; setBusy(false); onBusyChange(false); }
  }
  return (
    <form onSubmit={save} aria-busy={locked} className="ww-payment-editor">
      <h2 className="text-xl font-bold text-slate-900">{payment ? "Edit" : "Record"} payment</h2>
      <p className="mt-2 text-sm text-slate-500">Record only payments not yet reflected in the current loan balance. Principal reduces the loan balance. Principal, interest, and fees reduce recorded cash. Do not record this same payment again in Expenses.</p>
      <fieldset disabled={locked} className="mt-5 grid gap-4 sm:grid-cols-2">
        <label className="text-sm font-semibold text-slate-900">Loan<select required disabled={!!payment} value={loanId} onChange={(e) => {
          const selected = loanItems.find((item) => item.id === e.target.value); setLoanId(e.target.value);
          if (selected) set("principalAmount", String(Math.min(selected.remainingBalance, selected.monthlyPayment)));
        }} className={fieldClass}><option value="">Select a loan</option>{loanItems.map((item) => <option key={item.id} value={item.id}>{item.title} — {item.currency} {item.remainingBalance}</option>)}</select></label>
        <label className="text-sm font-semibold text-slate-900">Payment date<input required type="date" value={values.paidAt} onChange={(e) => set("paidAt", e.target.value)} className={fieldClass} /></label>
        {(["principalAmount", "interestAmount", "feeAmount"] as const).map((field) => <label key={field} className="text-sm font-semibold text-slate-900">{field === "principalAmount" ? "Principal paid" : field === "interestAmount" ? "Interest paid" : "Fees"} {loan?.currency}<input required type="number" min="0" max="9999999999.99" step="0.01" value={values[field]} onChange={(e) => set(field, e.target.value)} className={fieldClass} /></label>)}
        <label className="text-sm font-semibold text-slate-900 sm:col-span-2">Notes<textarea maxLength={200} value={values.notes} onChange={(e) => set("notes", e.target.value)} className={fieldClass} /></label>
      </fieldset>
      {error && <p role="alert" className="mt-4 text-sm text-red-600">{error}</p>}
      <div className="mt-5 flex gap-3"><Button type="submit" disabled={locked}>{busy ? "Saving..." : "Save payment"}</Button><Button type="button" variant="outline" disabled={locked} onClick={() => { if (!flight.current && !isActionPending()) onClose(); }}>Cancel</Button></div>
    </form>
  );
}
export default function LoanPaymentsPage({ initialChartFilters }: { initialChartFilters?: ChartHistorySeed }) {
  const { refreshLoans, refreshLoanPayments } = useFinance();
  const { loanItems, loanPaymentItems, isLoanLoading, loanError, isLoanPaymentLoading, loanPaymentError, deleteLoanPayment } = useFinance();
  const [editor, setEditor] = useState<LoanPaymentItem | "new" | null>(null);
  const [filter, setFilter] = useState("ALL"), [page, setPage] = useState(1);
  const [category, setCategory] = useState(initialChartFilters?.category ?? "ALL");
  const [dateFrom, setDateFrom] = useState(initialChartFilters?.dateFrom ?? "");
  const [dateTo, setDateTo] = useState(initialChartFilters?.dateTo ?? "");
  const loanById = new Map(loanItems.map((loan) => [loan.id, loan]));
  const [busy, setBusy] = useState(false), [error, setError] = useState("");
  const actionPending = useRef(false);
  function handleBusyChange(nextBusy: boolean) {
    actionPending.current = nextBusy;
    setBusy(nextBusy);
  }
  function openEditor(nextEditor: LoanPaymentItem | "new") {
    if (actionPending.current) return;
    setEditor(nextEditor);
    setError("");
  }
  const rows = loanPaymentItems.filter((item) =>
    (filter === "ALL" || item.loanId === filter) &&
    (category === "ALL" || loanById.get(item.loanId)?.category === category) &&
    isDateWithinRange(item.paidAt, dateFrom, dateTo),
  )
    .toSorted((a, b) => b.paidAt.localeCompare(a.paidAt) || b.createdAt.localeCompare(a.createdAt));
  const pages = Math.max(1, Math.ceil(rows.length / 6)), currentPage = Math.min(page, pages);
  const unavailable = isLoanLoading || isLoanPaymentLoading || !!loanError || !!loanPaymentError;
  async function remove(payment: LoanPaymentItem) {
    if (actionPending.current || !window.confirm("Delete this payment? Its principal amount will be restored to the loan balance and its cash deduction removed.")) return;
    handleBusyChange(true); setError("");
    try { await deleteLoanPayment(payment.loanId, payment.id); if (editor !== "new" && editor?.id === payment.id) setEditor(null); }
    catch (error) { setError(error instanceof Error ? error.message : "Unable to delete payment."); }
    finally { handleBusyChange(false); }
  }
  return (
    <div data-ledger-page data-loan-page className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4"><div><h1 className="text-3xl font-black text-slate-900">Loan Payments</h1><p className="mt-2 text-slate-500">Actual dated payments. Earlier balance reductions are not converted into estimated payment history.</p></div><div className="flex flex-wrap gap-3"><Button variant="outline" asChild><Link href="/loans">Back to Loans</Link></Button><Button variant="outline" asChild><Link href="/loans/history">Loan History</Link></Button><Button disabled={busy || unavailable || !loanItems.length} onClick={() => openEditor("new")}>Record Payment</Button></div></div>
      <FinanceDataStatus label="Loans and payments" isLoading={isLoanLoading || isLoanPaymentLoading} error={loanError ?? loanPaymentError}
        onRetry={async () => { await Promise.all([...(loanError ? [refreshLoans()] : []), ...(loanPaymentError ? [refreshLoanPayments()] : [])]); }} />
      {error && <p role="alert" className="text-red-600">{error}</p>}
      {editor && !unavailable && <PaymentForm key={editor === "new" ? "new" : editor.id} payment={editor === "new" ? undefined : editor} onClose={() => setEditor(null)} onBusyChange={handleBusyChange} actionBusy={busy} isActionPending={() => actionPending.current} />}
      <div className="ww-ledger-tools">
      <details className="ww-ledger-disclosure"><summary>Payment filters{(filter !== "ALL" || category !== "ALL" || dateFrom || dateTo) && <span className="ww-ledger-active">Active</span>}</summary><div className="ww-ledger-filter-body ww-payment-filters">
      <label className="block max-w-xl text-sm font-semibold text-slate-900">Filter loan<select aria-label="Filter loan" value={filter} onChange={(e) => { setFilter(e.target.value); setPage(1); }} className={fieldClass}><option value="ALL">All loans</option>{loanItems.map((item) => <option key={item.id} value={item.id}>{item.title}</option>)}</select></label>
      <div className="contents">
        <label className="text-sm font-semibold text-slate-900">Category<select aria-label="Category" value={category} onChange={(e) => { setCategory(e.target.value); setPage(1); }} className={fieldClass}><option value="ALL">All categories</option>{LOAN_CATEGORY_OPTIONS.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}</select></label>
        <label className="text-sm font-semibold text-slate-900">From payment date<input type="date" value={dateFrom} onChange={(e) => { setDateFrom(e.target.value); setPage(1); }} className={fieldClass} /></label>
        <label className="text-sm font-semibold text-slate-900">To payment date<input type="date" value={dateTo} onChange={(e) => { setDateTo(e.target.value); setPage(1); }} className={fieldClass} /></label>
      </div>
      <Button type="button" variant="outline" onClick={() => { setFilter("ALL"); setCategory("ALL"); setDateFrom(""); setDateTo(""); setPage(1); }}>Clear filters</Button>
      </div></details>
      <details className="ww-ledger-disclosure"><summary>Export & PDF report</summary><div className="ww-ledger-report-body">
      <HistoryCsvExport reportFilters={{ category, dateFrom, dateTo, loan: filter === "ALL" ? "ALL" : loanById.get(filter)?.title ?? "Selected loan", sort: "NEWEST" }} kind="loan-payments" disabled={unavailable || busy} rows={rows.map((payment) => ({
        ...payment, loanTitle: loanById.get(payment.loanId)?.title ?? "Loan", category: loanById.get(payment.loanId)?.category ?? "",
      }))} />
      </div></details></div>
      <p role="status" className="text-sm text-slate-500">{unavailable ? "Waiting for loans and payments…" : `${rows.length} recorded payments · newest first`}</p>
      {!unavailable && !rows.length && <p className="rounded-2xl bg-white p-6 text-slate-600">No recorded payments for this selection.</p>}
      <div className="ww-loan-grid">
        {rows.slice((currentPage - 1) * 6, currentPage * 6).map((item) => <article key={item.id} className="ww-payment-card">
          <header className="ww-payment-heading"><span className="ww-loan-icon" aria-hidden="true"><Receipt size={19} /></span><div><h2>{loanById.get(item.loanId)?.title ?? "Loan"}</h2><time dateTime={item.paidAt}>{item.paidAt}</time></div></header>
          <strong className="ww-payment-total">{formatCurrency(Number(item.principalAmount) + Number(item.interestAmount) + Number(item.feeAmount), item.currency)}</strong>
          <details className="ww-loan-details"><summary>Payment breakdown & notes</summary><dl className="ww-loan-metrics">
            <div><dt>Principal</dt><dd>{formatCurrency(Number(item.principalAmount), item.currency)}</dd></div>
            <div><dt>Interest</dt><dd>{formatCurrency(Number(item.interestAmount), item.currency)}</dd></div>
            <div><dt>Fees</dt><dd>{formatCurrency(Number(item.feeAmount), item.currency)}</dd></div>
          </dl>{item.notes && <p>{item.notes}</p>}</details>
          <div className="ww-loan-actions"><Button variant="outline" disabled={busy || unavailable} onClick={() => openEditor(item)}>Edit</Button><Button variant="outline" disabled={busy || unavailable} onClick={() => void remove(item)}>Delete</Button></div>
        </article>)}
      </div>
      {pages > 1 && <nav aria-label="Payment pages" className="flex items-center gap-4"><Button variant="outline" disabled={currentPage === 1} onClick={() => setPage(currentPage - 1)}>Previous</Button><span className="text-slate-600">{currentPage} / {pages}</span><Button variant="outline" disabled={currentPage === pages} onClick={() => setPage(currentPage + 1)}>Next</Button></nav>}
    </div>
  );
}
