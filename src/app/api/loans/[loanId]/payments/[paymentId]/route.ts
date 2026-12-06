import { handleLoanPayment } from "@/features/loans/lib/payment-route";
export const runtime = "nodejs";
type Context = { params: Promise<{ loanId: string; paymentId: string }> };
export async function PATCH(request: Request, context: Context) { return handleLoanPayment(request, context.params, "update"); }
export async function DELETE(request: Request, context: Context) { return handleLoanPayment(request, context.params, "delete"); }
