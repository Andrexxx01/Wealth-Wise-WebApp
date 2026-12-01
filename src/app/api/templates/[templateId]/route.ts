import { NextResponse } from "next/server";
import { getAuthenticatedUserId } from "@/lib/api-auth";
import { prisma } from "@/lib/prisma";
import { investmentTemplateAccessError } from "@/features/templates/investment-template-access";
import { templateSchema } from "@/features/templates/template-schema";

type Context = { params: Promise<{ templateId: string }> };

export async function PATCH(request: Request, context: Context) {
  const auth = await getAuthenticatedUserId();
  if (!auth.success) return auth.response;
  const { templateId } = await context.params;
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
    const result = await prisma.financeTemplate.updateMany({
      where: { id: templateId, userId: auth.userId },
      data: parsed.data,
    });
    if (!result.count) return NextResponse.json({ message: "Template not found." }, { status: 404 });
    return NextResponse.json({ message: "Template updated." });
  } catch {
    return NextResponse.json({ message: "Unable to update template." }, { status: 500 });
  }
}

export async function DELETE(_request: Request, context: Context) {
  const auth = await getAuthenticatedUserId();
  if (!auth.success) return auth.response;
  const { templateId } = await context.params;
  try {
    const result = await prisma.financeTemplate.deleteMany({
      where: { id: templateId, userId: auth.userId },
    });
    if (!result.count) return NextResponse.json({ message: "Template not found." }, { status: 404 });
    return NextResponse.json({ message: "Template deleted." });
  } catch {
    return NextResponse.json({ message: "Unable to delete template." }, { status: 500 });
  }
}
