import { NextResponse } from "next/server";
import { getAuthenticatedUserId } from "@/lib/api-auth";
import { prisma } from "@/lib/prisma";
import { investmentTemplateAccessError } from "@/features/templates/investment-template-access";
import { templateSchema } from "@/features/templates/template-schema";

export async function GET() {
  const auth = await getAuthenticatedUserId();
  if (!auth.success) return auth.response;
  try {
    const rows = await prisma.financeTemplate.findMany({
      where: { userId: auth.userId },
      select: { id: true, name: true, kind: true, values: true },
      orderBy: [{ updatedAt: "desc" }, { id: "asc" }],
    });
    return NextResponse.json({ data: rows });
  } catch {
    return NextResponse.json({ message: "Unable to load templates." }, { status: 500 });
  }
}

export async function POST(request: Request) {
  const auth = await getAuthenticatedUserId();
  if (!auth.success) return auth.response;
  let body: unknown;
  try { body = await request.json(); } catch {
    return NextResponse.json({ message: "Invalid JSON." }, { status: 400 });
  }
  const parsed = templateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ message: parsed.error.issues[0]?.message ?? "Invalid template." }, { status: 400 });
  }
  try {
    const accessError = await investmentTemplateAccessError(parsed.data, auth.userId);
    if (accessError) return NextResponse.json({ message: accessError }, { status: 400 });
    const row = await prisma.financeTemplate.create({
      data: { userId: auth.userId, ...parsed.data },
      select: { id: true },
    });
    return NextResponse.json({ data: row }, { status: 201 });
  } catch {
    return NextResponse.json({ message: "Unable to save template." }, { status: 500 });
  }
}
