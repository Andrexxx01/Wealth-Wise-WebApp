import { NextResponse } from "next/server";
import { getAuthenticatedUserId } from "@/lib/api-auth";
import { prisma } from "@/lib/prisma";
import { serializeLoanPayment } from "@/features/loans/lib/payment-service";
export const runtime = "nodejs";
export async function GET() {
  const auth = await getAuthenticatedUserId();
  if (!auth.success) return auth.response;
  try {
    const rows = await prisma.loanPayment.findMany({ where: { userId: auth.userId }, orderBy: [{ paidAt: "desc" }, { createdAt: "desc" }, { id: "asc" }] });
    return NextResponse.json({ data: rows.map(serializeLoanPayment) }, { headers: { "Cache-Control": "private, no-store" } });
  } catch { return NextResponse.json({ message: "Unable to load loan payments." }, { status: 500 }); }
}
