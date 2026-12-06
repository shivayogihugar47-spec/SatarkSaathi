import { and, eq } from "drizzle-orm";
import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/db";
import { scans } from "@/db/schema";
import { getServerSession } from "@/lib/auth-helpers";
import { recordReportedIdentifiers } from "@/lib/scam/service";
import { reportIdentifiersSchema } from "@/lib/scam/types";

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

  const parsed = reportIdentifiersSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: "Validation failed",
        details: parsed.error.flatten().fieldErrors,
      },
      { status: 400 }
    );
  }

  const db = getDb();
  const [ownedScan] = await db
    .select({ id: scans.id, result: scans.result })
    .from(scans)
    .where(
      and(
        eq(scans.id, parsed.data.scanId),
        eq(scans.userId, session.user.id)
      )
    )
    .limit(1);

  if (!ownedScan) {
    return NextResponse.json({ error: "Scan not found" }, { status: 404 });
  }

  // Only permit reporting identifiers that actually came from this user's scan
  const allowedSet = new Set(
    (ownedScan.result.identifiers ?? []).map(
      (id) => `${id.kind}:${id.valueNormalized.toLowerCase()}`
    )
  );

  const verifiedItems = parsed.data.identifiers.filter((item) =>
    allowedSet.has(`${item.kind}:${item.valueNormalized.trim().toLowerCase()}`)
  );

  if (verifiedItems.length === 0) {
    return NextResponse.json(
      { error: "No matching identifiers from this scan were selected." },
      { status: 400 }
    );
  }

  const updated = await recordReportedIdentifiers(
    session.user.id,
    verifiedItems
  );

  // Also reflect updated report counts in this user's scan snapshot
  const updatedMap = new Map(
    updated.map((u) => [`${u.kind}:${u.valueNormalized}`, u])
  );
  const nextIdentifiers = (ownedScan.result.identifiers ?? []).map((existing) => {
    const match = updatedMap.get(`${existing.kind}:${existing.valueNormalized}`);
    return match ? { ...existing, ...match } : existing;
  });

  await db
    .update(scans)
    .set({
      result: {
        ...ownedScan.result,
        identifiers: nextIdentifiers,
      },
    })
    .where(
      and(
        eq(scans.id, parsed.data.scanId),
        eq(scans.userId, session.user.id)
      )
    );

  return NextResponse.json({ updated });
}
