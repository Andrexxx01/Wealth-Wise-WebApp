import { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/prisma";
import { serializeLoan } from "./loan-serializer";
import type { LoanPaymentInput } from "./payment-schema";
export class LoanPaymentError extends Error {
  constructor(message: string, public status = 400) { super(message); }
}
export async function lockOwnedLoan(tx: Prisma.TransactionClient, loanId: string, userId: string) {
  const rows = await tx.$queryRaw<{ id: string }[]>`
    SELECT "id" FROM "Loan" WHERE "id" = ${loanId} AND "userId" = ${userId} FOR UPDATE
  `;
  if (!rows.length) throw new LoanPaymentError("Loan record not found.", 404);
  const loan = await tx.loan.findFirst({ where: { id: loanId, userId } });
  if (!loan) throw new LoanPaymentError("Loan record not found.", 404);
  return loan;
}
type PaymentRow = {
  id: string; loanId: string; currency: "USD" | "IDR"; principalAmount: Prisma.Decimal;
  interestAmount: Prisma.Decimal; feeAmount: Prisma.Decimal; paidAt: Date;
  notes: string; createdAt: Date; updatedAt: Date;
};
export function serializeLoanPayment(row: PaymentRow) {
  return { id: row.id, loanId: row.loanId, currency: row.currency,
    principalAmount: row.principalAmount.toFixed(2), interestAmount: row.interestAmount.toFixed(2), feeAmount: row.feeAmount.toFixed(2),
    paidAt: row.paidAt.toISOString().slice(0, 10), notes: row.notes,
    createdAt: row.createdAt.toISOString(), updatedAt: row.updatedAt.toISOString() };
}
export async function writeLoanPayment(userId: string, loanId: string, operation: "create" | "update" | "delete", input?: LoanPaymentInput, paymentId?: string) {
  return prisma.$transaction(async (tx) => {
    const loan = await lockOwnedLoan(tx, loanId, userId);
    if (operation === "create") {
      if (!input?.requestKey) throw new LoanPaymentError("A payment request key is required.");
      const previous = await tx.loanPayment.findFirst({ where: { userId, requestKey: input.requestKey } });
      if (previous) {
        const same = previous.loanId === loanId && previous.principalAmount.equals(input.principalAmount) &&
          previous.interestAmount.equals(input.interestAmount) && previous.feeAmount.equals(input.feeAmount) &&
          previous.paidAt.toISOString().slice(0, 10) === input.paidAt && previous.notes === input.notes;
        if (!same) throw new LoanPaymentError("This request was already processed. Reload payment history.", 409);
        return { loan: serializeLoan(loan), payment: serializeLoanPayment(previous) };
      }
    }
    const previous = operation === "create" ? null : await tx.loanPayment.findFirst({ where: { id: paymentId, loanId, userId } });
    if (operation !== "create" && !previous) throw new LoanPaymentError("Payment not found.", 404);
    const principal = operation === "delete" ? new Prisma.Decimal(0) : new Prisma.Decimal(input!.principalAmount);
    const remaining = loan.remainingBalance.plus(previous?.principalAmount ?? 0).minus(principal);
    if (remaining.isNegative()) throw new LoanPaymentError("Principal payment exceeds the remaining loan balance.");
    if (remaining.greaterThan(loan.principalAmount)) throw new LoanPaymentError("This change would exceed the original loan principal.");
    let payment: PaymentRow | null = null;
    if (operation === "delete") await tx.loanPayment.delete({ where: { id: previous!.id } });
    else {
      const data = { principalAmount: principal, interestAmount: new Prisma.Decimal(input!.interestAmount),
        feeAmount: new Prisma.Decimal(input!.feeAmount), paidAt: new Date(input!.paidAt + "T00:00:00Z"), notes: input!.notes };
      payment = operation === "create"
        ? await tx.loanPayment.create({ data: { ...data, loanId, userId, currency: loan.currency, requestKey: input!.requestKey! } })
        : await tx.loanPayment.update({ where: { id: previous!.id }, data });
    }
    const updated = await tx.loan.update({ where: { id: loan.id },
      data: { remainingBalance: remaining, status: remaining.isZero() ? "PAID_OFF" : loan.status === "PAID_OFF" ? "ACTIVE" : loan.status } });
    return { loan: serializeLoan(updated), payment: payment ? serializeLoanPayment(payment) : null, deletedId: operation === "delete" ? previous!.id : undefined };
  }, { isolationLevel: "ReadCommitted", timeout: 15000 });
}
