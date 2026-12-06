import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "@/lib/auth-helpers";
import {
  createGoldenHourCase,
  getUserCasesWithProgress,
} from "@/lib/cases/service";
import { createCaseRequestSchema } from "@/lib/cases/types";

export async function GET() {
  const session = await getServerSession();
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const userCases = await getUserCasesWithProgress(session.user.id);
  return NextResponse.json({ cases: userCases });
}

export async function POST(request: NextRequest) {
  const session = await getServerSession();
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload" }, { status: 400 });
  }

  const parsed = createCaseRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: "Validation failed",
        details: parsed.error.flatten().fieldErrors,
      },
      { status: 400 }
    );
  }

  const created = await createGoldenHourCase(session.user.id, parsed.data);
  return NextResponse.json({ case: created.caseRecord, steps: created.steps });
}
