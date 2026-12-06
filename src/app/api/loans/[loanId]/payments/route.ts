import { handleLoanPayment } from "@/features/loans/lib/payment-route";
export const runtime = "nodejs";
export async function POST(request: Request, context: { params: Promise<{ loanId: string }> }) {
  return handleLoanPayment(request, context.params, "create");
}
