import { and, eq } from "drizzle-orm";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getDb } from "@/db";
import { cases, caseSteps } from "@/db/schema";
import { getServerSession } from "@/lib/auth-helpers";

const idSchema = z.string().uuid();
const stepPatchSchema = z.object({
  stepId: z.string().uuid(),
  done: z.boolean(),
});

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getServerSession();
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  const parsedCaseId = idSchema.safeParse(id);
  if (!parsedCaseId.success) {
    return NextResponse.json({ error: "Invalid case id" }, { status: 400 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload" }, { status: 400 });
  }

  const parsed = stepPatchSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Validation failed" }, { status: 400 });
  }

  const db = getDb();
  const [ownedCase] = await db
    .select({ id: cases.id })
    .from(cases)
    .where(
      and(eq(cases.id, parsedCaseId.data), eq(cases.userId, session.user.id))
    )
    .limit(1);

  if (!ownedCase) {
    return NextResponse.json({ error: "Case not found" }, { status: 404 });
  }

  const [updatedStep] = await db
    .update(caseSteps)
    .set({
      done: parsed.data.done,
      doneAt: parsed.data.done ? new Date() : null,
    })
    .where(
      and(
        eq(caseSteps.id, parsed.data.stepId),
        eq(caseSteps.caseId, ownedCase.id)
      )
    )
    .returning();

  if (!updatedStep) {
    return NextResponse.json({ error: "Step not found" }, { status: 404 });
  }

  return NextResponse.json({ step: updatedStep });
}
