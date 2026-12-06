import { NextResponse } from "next/server";
import { getAuthenticatedUserId } from "@/lib/api-auth";
import { loanPaymentSchema } from "./payment-schema";
import { LoanPaymentError, writeLoanPayment } from "./payment-service";
export async function handleLoanPayment(request: Request, params: Promise<{ loanId: string; paymentId?: string }>, operation: "create" | "update" | "delete") {
  const auth = await getAuthenticatedUserId();
  if (!auth.success) return auth.response;
  try {
    const { loanId, paymentId } = await params;
    let input;
    if (operation !== "delete") {
      let body: unknown;
      try { body = await request.json(); } catch { throw new LoanPaymentError("Invalid JSON."); }
      const parsed = loanPaymentSchema.safeParse(body);
      if (!parsed.success) throw new LoanPaymentError(parsed.error.issues[0]?.message ?? "Invalid payment.");
      input = parsed.data;
    }
    const data = await writeLoanPayment(auth.userId, loanId, operation, input, paymentId);
    return NextResponse.json({ data }, { status: operation === "create" ? 201 : 200 });
  } catch (error) {
    if (error instanceof LoanPaymentError) return NextResponse.json({ message: error.message }, { status: error.status });
    if (typeof error === "object" && error && "code" in error && error.code === "P2002") {
      return NextResponse.json({ message: "This request was already processed. Reload payment history." }, { status: 409 });
    }
    return NextResponse.json({ message: "Unable to save payment. Please try again." }, { status: 500 });
  }
}
