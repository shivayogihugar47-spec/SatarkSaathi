import { eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { getDb } from "@/db";
import {
  cases,
  llmRateLimits,
  scans,
  user,
  userScores,
  userSettings,
} from "@/db/schema";
import { getServerSession } from "@/lib/auth-helpers";

export async function DELETE() {
  const session = await getServerSession();
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const userId = session.user.id;
  const db = getDb();

  // Delete all user-owned records explicitly, then delete the user row
  // (cascades sessions & accounts; reported_identifiers holds no user PII).
  await db.delete(cases).where(eq(cases.userId, userId));
  await db.delete(scans).where(eq(scans.userId, userId));
  await db.delete(llmRateLimits).where(eq(llmRateLimits.userId, userId));
  await db.delete(userScores).where(eq(userScores.userId, userId));
  await db.delete(userSettings).where(eq(userSettings.userId, userId));
  await db.delete(user).where(eq(user.id, userId));

  const response = NextResponse.json({ deleted: true });
  response.cookies.delete("better-auth.session_token");
  response.cookies.delete("__Secure-better-auth.session_token");
  return response;
}
