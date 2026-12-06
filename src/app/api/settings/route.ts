import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getServerSession } from "@/lib/auth-helpers";
import {
  getUserLanguageSetting,
  upsertUserLanguageSetting,
} from "@/lib/scam/service";
import { SUPPORTED_LANGUAGES } from "@/lib/scam/types";

const settingsPatchSchema = z.object({
  language: z.enum(SUPPORTED_LANGUAGES),
});

export async function GET() {
  const session = await getServerSession();
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const language = await getUserLanguageSetting(session.user.id);
  return NextResponse.json({ language });
}

export async function PATCH(request: NextRequest) {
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

  const parsed = settingsPatchSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid language" }, { status: 400 });
  }

  await upsertUserLanguageSetting(session.user.id, parsed.data.language);
  return NextResponse.json({ language: parsed.data.language });
}
