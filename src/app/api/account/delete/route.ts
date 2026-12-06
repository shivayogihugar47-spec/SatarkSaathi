import { eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { getDb } from "@/db";
import {
  cases,
  identifierReports,
  llmRateLimits,
  scans,
  user,
  userScores,
  userSettings,
  verification,
} from "@/db/schema";
import { getServerSession } from "@/lib/auth-helpers";

export async function DELETE() {
  const session = await getServerSession();
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const userId = session.user.id;
  const email = session.user.email;
  const db = getDb();

  // Delete user-owned records and the user row atomically in a single batch
  // (neon-http runs batches inside one transaction). `verification` rows are
  // keyed by email rather than a user FK, so remove them explicitly too.
  // Deleting the user cascades sessions & accounts.
  await db.batch([
    db.delete(verification).where(eq(verification.identifier, email)),
    db.delete(cases).where(eq(cases.userId, userId)),
    db.delete(scans).where(eq(scans.userId, userId)),
    db.delete(identifierReports).where(eq(identifierReports.userId, userId)),
    db.delete(llmRateLimits).where(eq(llmRateLimits.userId, userId)),
    db.delete(userScores).where(eq(userScores.userId, userId)),
    db.delete(userSettings).where(eq(userSettings.userId, userId)),
    db.delete(user).where(eq(user.id, userId)),
  ]);

  const response = NextResponse.json({ deleted: true });
  response.cookies.delete("better-auth.session_token");
  response.cookies.delete("__Secure-better-auth.session_token");
  return response;
}
