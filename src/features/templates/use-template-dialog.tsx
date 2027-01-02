"use client";

import AddIncomeDialog from "@/features/income/components/add-income-dialog";
import AddExpenseDialog from "@/features/expenses/components/add-expense-dialog";
import AddLoanDialog from "@/features/loans/components/add-loan-dialog";
import AddInvestmentV2Dialog from "@/features/investments/components/add-investment-v2-dialog";
import { useFinance } from "@/features/finance/components/finance-provider";
import type { FinanceTemplate } from "./template-schema";

// Mounted only while using a template, so each opening starts a fresh form.
export default function UseTemplateDialog({ template, onClose }: { template: FinanceTemplate; onClose: () => void }) {
  const { createIncome, createExpense, createLoan } = useFinance();
  const onOpenChange = (open: boolean) => { if (!open) onClose(); };
  if (template.kind === "INCOME") return <AddIncomeDialog open onOpenChange={onOpenChange} onCreateIncome={createIncome} initialValues={template.values} />;
  if (template.kind === "EXPENSE") return <AddExpenseDialog open onOpenChange={onOpenChange} onCreateExpense={createExpense} initialValues={template.values} />;
  if (template.kind === "LOAN") return <AddLoanDialog open onOpenChange={onOpenChange} onCreateLoan={createLoan} initialValues={template.values} />;
  return <AddInvestmentV2Dialog open onOpenChange={onOpenChange} initialValues={{ ...template.values, transactedAt: "" }} />;
}
