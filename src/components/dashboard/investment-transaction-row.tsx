import type { ReactNode } from "react";
import { ArrowDownLeft, ArrowUpRight } from "lucide-react";

type Props = {
  title: string;
  type: string;
  typeLabel: string;
  categoryLabel: string;
  value: string;
  date: string;
  quantity?: string | null;
  fee?: string | null;
  actions?: ReactNode;
};

export default function InvestmentTransactionRow({
  title, type, typeLabel, categoryLabel, value, date, quantity, fee, actions,
}: Props) {
  const incoming = type === "SELL" || type === "CLOSE";
  const Icon = incoming ? ArrowDownLeft : ArrowUpRight;

  return (
    <article className="ww-investment-transaction" data-type={type}>
      <div className="ww-investment-transaction-copy">
        <span className="ww-investment-transaction-icon" aria-hidden="true">
          <Icon size={19} />
        </span>
        <div>
          <h3>{title}</h3>
          <div className="ww-investment-transaction-tags">
            <span>{typeLabel}</span>
            <span>{categoryLabel}</span>
          </div>
        </div>
      </div>
      <div className="ww-investment-transaction-amount">
        <strong>{value}</strong>
        <time>{date}</time>
      </div>
      {actions && <div className="ww-investment-transaction-actions">{actions}</div>}
      {(quantity || fee) && (
        <details className="ww-investment-transaction-details">
          <summary>Transaction details</summary>
          <dl>
            {quantity && <div><dt>Quantity</dt><dd>{quantity}</dd></div>}
            {fee && <div><dt>Fee</dt><dd>{fee}</dd></div>}
          </dl>
        </details>
      )}
    </article>
  );
}
