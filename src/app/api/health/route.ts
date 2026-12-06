import { sql } from "drizzle-orm";
import { NextResponse } from "next/server";
import { getDb } from "@/db";

export const dynamic = "force-dynamic";

export async function GET() {
  const timestamp = new Date().toISOString();
  const llmConfigured = Boolean(process.env.OPENROUTER_API_KEY?.trim());
  const dbConfigured = Boolean(process.env.DATABASE_URL?.trim());

  if (!dbConfigured) {
    return NextResponse.json(
      {
        ok: false,
        status: "degraded",
        database: "unconfigured",
        llmConfigured,
        timestamp,
      },
      { status: 503 }
    );
  }

  try {
    const db = getDb();
    await db.execute(sql`SELECT 1`);
    return NextResponse.json({
      ok: true,
      status: "healthy",
      database: "connected",
      llmConfigured,
      timestamp,
    });
  } catch {
    return NextResponse.json(
      {
        ok: false,
        status: "unhealthy",
        database: "error",
        llmConfigured,
        timestamp,
      },
      { status: 503 }
    );
  }
}
