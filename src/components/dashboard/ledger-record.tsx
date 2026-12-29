import type { ReactNode } from "react";
import { BriefcaseBusiness, Car, CircleDollarSign, Coffee, GraduationCap, HeartPulse, House, ReceiptText, ShoppingBag, Utensils, Wallet, Wrench } from "lucide-react";
import styles from "./ledger-record.module.css";

type Props = {
  kind: "income" | "expense";
  title: string;
  category: string;
  categoryLabel: string;
  value: string;
  date: string;
  detail?: string;
  actions?: ReactNode;
};

const categoryIcons = {
  SALARY: BriefcaseBusiness, FREELANCE: Wrench, BUSINESS: BriefcaseBusiness,
  INVESTMENT: CircleDollarSign, FOOD: Utensils, FOOD_DRINK: Utensils, TRANSPORT: Car,
  TRANSPORTATION: Car, SHOPPING: ShoppingBag, HEALTH: HeartPulse,
  HEALTHCARE: HeartPulse, EDUCATION: GraduationCap, HOUSING: House,
  BILLS: ReceiptText, UTILITIES: ReceiptText, ENTERTAINMENT: Coffee,
};

export default function LedgerRecord({ kind, title, category, categoryLabel, value, date, detail, actions }: Props) {
  const Icon = categoryIcons[category as keyof typeof categoryIcons] ?? (kind === "income" ? CircleDollarSign : Wallet);
  return <article className={styles.row} data-kind={kind}>
    <div className={styles.identity}>
      <span className={styles.icon} data-category={category} aria-hidden="true"><Icon size={19} strokeWidth={1.8} /></span>
      <div className={styles.copy}><h3>{title}</h3><div className={styles.metadata}><span className={styles.badge}>{categoryLabel}</span>{detail && <span>{detail}</span>}</div></div>
    </div>
    <div className={styles.amount}><strong>{value}</strong><time>{date}</time></div>
    {actions && <div className={styles.actions}>{actions}</div>}
  </article>;
}
