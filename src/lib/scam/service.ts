import { and, count, desc, eq, gte, inArray, or, sql } from "drizzle-orm";
import { getDb } from "@/db";
import {
  cases,
  caseSteps,
  identifierReports,
  reportedIdentifiers,
  scans,
  userSettings,
} from "@/db/schema";
import { normalizeCaseExtracted } from "@/lib/cases/types";
import type {
  ExtractedIdentifier,
  IdentifierKind,
  IdentifierReportMatch,
  SupportedLanguage,
} from "./types";

export async function lookupReportedIdentifiers(
  extracted: ExtractedIdentifier[]
): Promise<IdentifierReportMatch[]> {
  if (extracted.length === 0) return [];

  const db = getDb();
  const conditions = extracted.map((item) =>
    and(
      eq(reportedIdentifiers.kind, item.kind),
      eq(reportedIdentifiers.valueNormalized, item.valueNormalized)
    )
  );

  const rows = await db
    .select()
    .from(reportedIdentifiers)
    .where(conditions.length === 1 ? conditions[0] : or(...conditions));

  const lookupMap = new Map<string, (typeof rows)[number]>();
  for (const row of rows) {
    lookupMap.set(`${row.kind}:${row.valueNormalized}`, row);
  }

  return extracted.map((item) => {
    const found = lookupMap.get(`${item.kind}:${item.valueNormalized}`);
    return {
      ...item,
      reportCount: found?.reportCount ?? 0,
      firstSeen: found?.firstSeen ? found.firstSeen.toISOString() : null,
      lastSeen: found?.lastSeen ? found.lastSeen.toISOString() : null,
    };
  });
}

export async function recordReportedIdentifiers(
  userId: string,
  items: Array<{ kind: IdentifierKind; valueNormalized: string }>
): Promise<IdentifierReportMatch[]> {
  if (items.length === 0) return [];
  const db = getDb();
  const now = new Date();

  const deduped = Array.from(
    new Map(
      items.map((item) => [
        `${item.kind}:${item.valueNormalized.trim().toLowerCase()}`,
        {
          kind: item.kind,
          valueNormalized: item.valueNormalized.trim().toLowerCase(),
        },
      ])
    ).values()
  );

  for (const item of deduped) {
    // Each user contributes at most once per identifier: record their report
    // first, and only bump the shared community count when it is brand new.
    const insertedReports = await db
      .insert(identifierReports)
      .values({
        userId,
        kind: item.kind,
        valueNormalized: item.valueNormalized,
      })
      .onConflictDoNothing({
        target: [
          identifierReports.userId,
          identifierReports.kind,
          identifierReports.valueNormalized,
        ],
      })
      .returning({ id: identifierReports.id });

    const isFirstReportByUser = insertedReports.length > 0;

    await db
      .insert(reportedIdentifiers)
      .values({
        kind: item.kind,
        valueNormalized: item.valueNormalized,
        reportCount: 1,
        firstSeen: now,
        lastSeen: now,
      })
      .onConflictDoUpdate({
        target: [reportedIdentifiers.kind, reportedIdentifiers.valueNormalized],
        set: isFirstReportByUser
          ? {
              reportCount: sql`${reportedIdentifiers.reportCount} + 1`,
              lastSeen: now,
            }
          : {
              lastSeen: now,
            },
      });
  }

  const values = deduped.map((d) => d.valueNormalized);
  const rows = await db
    .select()
    .from(reportedIdentifiers)
    .where(inArray(reportedIdentifiers.valueNormalized, values));

  const rowMap = new Map(rows.map((r) => [`${r.kind}:${r.valueNormalized}`, r]));

  return deduped.map((item) => {
    const r = rowMap.get(`${item.kind}:${item.valueNormalized}`);
    return {
      kind: item.kind,
      raw: item.valueNormalized,
      valueNormalized: item.valueNormalized,
      reportCount: r?.reportCount ?? 1,
      firstSeen: r?.firstSeen ? r.firstSeen.toISOString() : now.toISOString(),
      lastSeen: r?.lastSeen ? r.lastSeen.toISOString() : now.toISOString(),
    };
  });
}

export async function getUserLanguageSetting(
  userId: string
): Promise<SupportedLanguage> {
  const db = getDb();
  const [row] = await db
    .select({ language: userSettings.language })
    .from(userSettings)
    .where(eq(userSettings.userId, userId))
    .limit(1);

  if (row?.language === "hi" || row?.language === "kn" || row?.language === "en") {
    return row.language;
  }
  return "en";
}

export async function upsertUserLanguageSetting(
  userId: string,
  language: SupportedLanguage
): Promise<void> {
  const db = getDb();
  await db
    .insert(userSettings)
    .values({ userId, language })
    .onConflictDoUpdate({
      target: userSettings.userId,
      set: { language, updatedAt: new Date() },
    });
}

export async function getUserRecentScans(userId: string, limit = 12) {
  const db = getDb();
  return db
    .select({
      id: scans.id,
      inputType: scans.inputType,
      inputText: scans.inputText,
      language: scans.language,
      verdict: scans.verdict,
      riskScore: scans.riskScore,
      scamType: scans.scamType,
      tactics: scans.tactics,
      result: scans.result,
      createdAt: scans.createdAt,
    })
    .from(scans)
    .where(eq(scans.userId, userId))
    .orderBy(desc(scans.createdAt))
    .limit(limit);
}

export async function getDashboardSummary(userId: string) {
  const db = getDb();
  const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);

  const [
    [totalScansRow],
    [scamsCaughtRow],
    [openCasesCountRow],
    recentScans,
    openCasesRows,
    topWeeklyIdentifiers,
  ] = await Promise.all([
    db.select({ total: count() }).from(scans).where(eq(scans.userId, userId)),
    db
      .select({ total: count() })
      .from(scans)
      .where(and(eq(scans.userId, userId), eq(scans.verdict, "scam"))),
    db
      .select({ total: count() })
      .from(cases)
      .where(and(eq(cases.userId, userId), eq(cases.status, "open"))),
    getUserRecentScans(userId, 6),
    db
      .select()
      .from(cases)
      .where(and(eq(cases.userId, userId), eq(cases.status, "open")))
      .orderBy(desc(cases.createdAt))
      .limit(5),
    db
      .select()
      .from(reportedIdentifiers)
      .where(gte(reportedIdentifiers.lastSeen, sevenDaysAgo))
      .orderBy(desc(reportedIdentifiers.reportCount), desc(reportedIdentifiers.lastSeen))
      .limit(8),
  ]);

  const openCasesWithProgress = await Promise.all(
    openCasesRows.map(async (c) => {
      const steps = await db
        .select({ done: caseSteps.done })
        .from(caseSteps)
        .where(eq(caseSteps.caseId, c.id));
      const doneCount = steps.filter((s) => s.done).length;
      return {
        ...c,
        extracted: normalizeCaseExtracted(c.extracted, {
          topLevel: {
            amount: c.amount,
            utr: c.utr,
            receiverUpi: c.receiverUpi,
            receiverAccount: c.receiverAccount,
            bankName: c.bankName,
          },
        }),
        doneCount,
        totalSteps: steps.length,
      };
    })
  );

  return {
    stats: {
      totalScans: Number(totalScansRow?.total ?? 0),
      scamsCaught: Number(scamsCaughtRow?.total ?? 0),
      openCases: Number(openCasesCountRow?.total ?? 0),
    },
    recentScans,
    openCases: openCasesWithProgress,
    topWeeklyIdentifiers,
  };
}
