import { sql } from "drizzle-orm";
import { NextResponse } from "next/server";
import { getDb } from "@/db";

export const dynamic = "force-dynamic";

// Minimal liveness probe: intentionally does not reveal database or LLM
// configuration state to unauthenticated callers.
export async function GET() {
  const timestamp = new Date().toISOString();

  try {
    const db = getDb();
    await db.execute(sql`SELECT 1`);
    return NextResponse.json({ ok: true, status: "healthy", timestamp });
  } catch {
    return NextResponse.json(
      { ok: false, status: "unhealthy", timestamp },
      { status: 503 }
    );
  }
}
