import { NextResponse } from "next/server";
import { ZodError } from "zod";
import { loanApiSchema } from "@/features/loans/schemas/loan-api.schema";
import { serializeLoan } from "@/features/loans/lib/loan-serializer";
import { getAuthenticatedUserId } from "@/lib/api-auth";
import { prisma } from "@/lib/prisma";

import { LoanPaymentError, lockOwnedLoan } from "@/features/loans/lib/payment-service";

export const runtime = "nodejs";

type RouteContext = {
  params: Promise<{
    loanId: string;
  }>;
};

export async function PATCH(request: Request, context: RouteContext) {
  try {
    const authResult = await getAuthenticatedUserId();

    if (!authResult.success) {
      return authResult.response;
    }

    const userId = authResult.userId;

    const { loanId } = await context.params;

    const body = await request.json();
    const parsedBody = loanApiSchema.parse(body);
    const updatedLoan = await prisma.$transaction(async (tx) => {
      const existingLoan = await lockOwnedLoan(tx, loanId, userId);
      const paymentCount = await tx.loanPayment.count({ where: { loanId, userId } });
      if (paymentCount && (!existingLoan.principalAmount.equals(parsedBody.principalAmount) ||
          !existingLoan.remainingBalance.equals(parsedBody.remainingBalance) || existingLoan.currency !== parsedBody.currency)) {
        throw new LoanPaymentError("This loan has payment history. Adjust its balance through payments; principal and currency are locked.", 409);
      }
      return tx.loan.update({ where: { id: existingLoan.id }, data: {
        title: parsedBody.title, lenderName: parsedBody.lenderName, category: parsedBody.category,
        principalAmount: parsedBody.principalAmount, remainingBalance: parsedBody.remainingBalance,
        monthlyPayment: parsedBody.monthlyPayment, currency: parsedBody.currency,
        interestRate: parsedBody.interestRate ?? null,
        dueDate: parsedBody.dueDate ? new Date(parsedBody.dueDate) : null, status: parsedBody.status,
      } });
    }, { isolationLevel: "ReadCommitted", timeout: 15000 });

    return NextResponse.json({
      data: serializeLoan(updatedLoan),
    });
  } catch (error) {
    if (error instanceof LoanPaymentError) return NextResponse.json({ message: error.message }, { status: error.status });
    console.error("PATCH /api/loans/[loanId] error:", error);

    if (error instanceof ZodError) {
      return NextResponse.json(
        {
          message: "Invalid loan payload.",
          errors: error.flatten().fieldErrors,
        },
        {
          status: 400,
        },
      );
    }

    return NextResponse.json(
      {
        message: "Failed to update loan record.",
      },
      {
        status: 500,
      },
    );
  }
}

export async function DELETE(_request: Request, context: RouteContext) {
  try {
    const authResult = await getAuthenticatedUserId();

    if (!authResult.success) {
      return authResult.response;
    }

    const userId = authResult.userId;

    const { loanId } = await context.params;

    await prisma.$transaction(async (tx) => {
      const loan = await lockOwnedLoan(tx, loanId, userId);
      await tx.loan.delete({ where: { id: loan.id } });
    }, { isolationLevel: "ReadCommitted", timeout: 15000 });

    return NextResponse.json({
      message: "Loan record deleted successfully.",
      deletedId: loanId,
    });
  } catch (error) {
    if (error instanceof LoanPaymentError) return NextResponse.json({ message: error.message }, { status: error.status });
    console.error("DELETE /api/loans/[loanId] error:", error);

    return NextResponse.json(
      {
        message: "Failed to delete loan record.",
      },
      {
        status: 500,
      },
    );
  }
}
