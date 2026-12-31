import type { ReactNode } from "react";
import { Landmark } from "lucide-react";
import type { LoanItem } from "@/types/loan";
import { calculateLoanPayoffProgress } from "@/lib/finance-calculations";
import { formatLoanCategory, formatLoanStatus } from "@/lib/finance-labels";
import { formatCurrency, formatDate, formatPercentage } from "@/lib/formatters";

export default function LoanAccountCard({ loan, actions }: { loan: LoanItem; actions?: ReactNode }) {
  const progress = calculateLoanPayoffProgress(loan);
  const settled = loan.remainingBalance <= 0 || loan.status === "PAID_OFF";
  const now = new Date();
  const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
  const due = loan.dueDate?.slice(0, 10);
  const days = due ? (Date.parse(due) - Date.parse(today)) / 86400000 : null;
  const overdue = !settled && (loan.status === "OVERDUE" || (days !== null && days < 0));
  const soon = !settled && !overdue && days !== null && days <= 7;
  const status = formatLoanStatus(loan.status);
  return (
    <article className="ww-loan-card">
      <header className="ww-loan-heading">
        <span className="ww-loan-icon" aria-hidden="true"><Landmark size={19} /></span>
        <div><h3>{loan.title}</h3><p>{loan.lenderName} · {formatLoanCategory(loan.category)}</p></div>
        <span className="ww-loan-status" data-tone={overdue ? "danger" : soon ? "warning" : "normal"}>{status}</span>
      </header>
      <div className="ww-loan-balance"><span>Remaining balance</span><strong>{formatCurrency(loan.remainingBalance, loan.currency)}</strong></div>
      <dl className="ww-loan-metrics">
        <div><dt>Monthly payment</dt><dd>{formatCurrency(loan.monthlyPayment, loan.currency)}</dd></div>
        <div><dt>Due date</dt><dd>{loan.dueDate ? formatDate(loan.dueDate) : "Not set"}{overdue && <span className="ww-loan-due-note">Overdue obligation</span>}{soon && <span className="ww-loan-due-note">Due within 7 days</span>}</dd></div>
      </dl>
      <div className="ww-loan-progress"><span>Balance repaid</span><strong>{formatPercentage(progress)}</strong></div>
      <progress aria-label={`${loan.title}: balance repaid`} max={100} value={progress} />
      <details className="ww-loan-details"><summary>Loan details</summary><dl className="ww-loan-metrics">
        <div><dt>Original principal</dt><dd>{formatCurrency(loan.principalAmount, loan.currency)}</dd></div>
        <div><dt>Principal repaid</dt><dd>{formatCurrency(Math.max(0, loan.principalAmount - loan.remainingBalance), loan.currency)}</dd></div>
        <div><dt>Interest rate</dt><dd>{loan.interestRate !== null ? `${loan.interestRate}%` : "Not set"}</dd></div>
      </dl><p>Progress uses the original principal and current balance. Payment History lists only recorded payments.</p></details>
      {actions && <div className="ww-loan-actions">{actions}</div>}
    </article>
  );
}
