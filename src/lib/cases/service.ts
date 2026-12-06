import { and, desc, eq, inArray } from "drizzle-orm";
import { getDb } from "@/db";
import { cases, caseSteps, scans } from "@/db/schema";
import {
  getIncidentConfig,
  type LocalizedText,
} from "@/lib/incident-types";
import { extractIdentifiers } from "@/lib/scam/identifiers";
import { recordReportedIdentifiers } from "@/lib/scam/service";
import type { IdentifierKind, SupportedLanguage } from "@/lib/scam/types";
import {
  normalizeCaseExtracted,
  type CaseExtractedData,
  type CreateCaseRequestInput,
} from "./types";

function pickLocalized(
  text: LocalizedText,
  language: SupportedLanguage
): string {
  return text[language] || text.en;
}

type CaseRow = typeof cases.$inferSelect;

function normalizeRow(caseRow: CaseRow) {
  return {
    ...caseRow,
    extracted: normalizeCaseExtracted(caseRow.extracted, {
      topLevel: {
        amount: caseRow.amount,
        utr: caseRow.utr,
        receiverUpi: caseRow.receiverUpi,
        receiverAccount: caseRow.receiverAccount,
        bankName: caseRow.bankName,
      },
    }),
  };
}

/** Answer names that also map to typed `cases` columns. */
function topLevelColumns(answers: Record<string, string>) {
  return {
    amount: (answers.amount ?? "").trim(),
    utr: (answers.utr ?? "").trim(),
    receiverUpi: (answers.receiverUpi ?? "").trim().toLowerCase(),
    receiverAccount: (answers.receiverAccount ?? "").trim(),
    bankName: (answers.bankName ?? "").trim(),
  };
}

export async function createGoldenHourCase(
  userId: string,
  input: CreateCaseRequestInput
) {
  const db = getDb();
  const cfg = getIncidentConfig(input.incidentType);

  let linkedScanText = "";
  let verifiedScanId: string | null = null;
  if (input.scanId) {
    const [scanRow] = await db
      .select({ id: scans.id, inputText: scans.inputText })
      .from(scans)
      .where(and(eq(scans.id, input.scanId), eq(scans.userId, userId)))
      .limit(1);

    if (scanRow) {
      verifiedScanId = scanRow.id;
      linkedScanText = scanRow.inputText;
    }
  }

  const combinedText = [input.rawSourceText, linkedScanText]
    .filter(Boolean)
    .join("\n\n");
  const extractedIds = extractIdentifiers(combinedText);
  const phoneNumbers = extractedIds
    .filter((i) => i.kind === "phone")
    .map((i) => i.valueNormalized);
  const domains = extractedIds
    .filter((i) => i.kind === "domain")
    .map((i) => i.valueNormalized);

  const paidAtDate = new Date(input.paidAt);
  const safePaidAt = Number.isNaN(paidAtDate.getTime())
    ? new Date()
    : paidAtDate;

  // Persist only the answers declared by the incident config, keyed by field name.
  const answers: Record<string, string> = {};
  for (const field of cfg.fields) {
    answers[field.name] = (input.answers[field.name] ?? "").trim().slice(0, 4000);
  }

  const extractedPayload: CaseExtractedData = {
    incidentType: cfg.type,
    answers,
    rawSourceText: input.rawSourceText.trim().slice(0, 12000),
    phoneNumbers,
    domains,
    language: input.language,
  };

  const [createdCase] = await db
    .insert(cases)
    .values({
      userId,
      scanId: verifiedScanId,
      status: "open",
      paidAt: safePaidAt,
      ...topLevelColumns(answers),
      extracted: extractedPayload,
    })
    .returning();

  const insertedSteps = await db
    .insert(caseSteps)
    .values(
      cfg.steps.map((step) => ({
        caseId: createdCase.id,
        stepKey: step.stepKey,
        title: pickLocalized(step.title, input.language),
        done: false,
      }))
    )
    .returning();

  // Report scammer identifiers declared by the incident config.
  if (input.shareWithCommunity) {
    const allowed = new Set<IdentifierKind>(cfg.identifierKinds);
    const toReport: Array<{ kind: IdentifierKind; valueNormalized: string }> = [];
    const addIdentifier = (kind: IdentifierKind, value: string) => {
      if (allowed.has(kind) && value) {
        toReport.push({ kind, valueNormalized: value });
      }
    };

    const upi = (answers.receiverUpi ?? "").trim().toLowerCase();
    if (upi.includes("@")) addIdentifier("upi", upi);
    const cleanAcct = (answers.receiverAccount ?? "").replace(/[^\d]/g, "");
    if (cleanAcct.length >= 6) addIdentifier("account", cleanAcct);
    for (const phone of phoneNumbers) addIdentifier("phone", phone);
    for (const domain of domains) addIdentifier("domain", domain);

    const contact = (answers.scammerContact ?? "").trim();
    if (contact) {
      for (const id of extractIdentifiers(contact)) {
        addIdentifier(id.kind, id.valueNormalized);
      }
    }

    if (toReport.length > 0) {
      await recordReportedIdentifiers(userId, toReport).catch(() => {});
    }
  }

  return {
    caseRecord: createdCase,
    steps: insertedSteps,
  };
}

export async function getUserCasesWithProgress(userId: string) {
  const db = getDb();
  const userCases = await db
    .select()
    .from(cases)
    .where(eq(cases.userId, userId))
    .orderBy(desc(cases.createdAt));

  if (userCases.length === 0) return [];

  // Fetch all steps for these cases in a single query instead of one per case.
  const caseIds = userCases.map((c) => c.id);
  const allSteps = await db
    .select()
    .from(caseSteps)
    .where(inArray(caseSteps.caseId, caseIds));

  const stepsByCase = new Map<string, (typeof allSteps)[number][]>();
  for (const step of allSteps) {
    const list = stepsByCase.get(step.caseId);
    if (list) list.push(step);
    else stepsByCase.set(step.caseId, [step]);
  }

  return userCases.map((c) => {
    const steps = stepsByCase.get(c.id) ?? [];
    const doneCount = steps.filter((s) => s.done).length;
    return {
      ...normalizeRow(c),
      steps,
      doneCount,
      totalSteps: steps.length,
    };
  });
}

export async function getUserCaseDetail(userId: string, caseId: string) {
  const db = getDb();
  const [caseRow] = await db
    .select()
    .from(cases)
    .where(and(eq(cases.id, caseId), eq(cases.userId, userId)))
    .limit(1);

  if (!caseRow) return null;

  const steps = await db
    .select()
    .from(caseSteps)
    .where(eq(caseSteps.caseId, caseRow.id));

  // Preserve the config-defined step order for this incident type.
  const normalized = normalizeRow(caseRow);
  const cfg = getIncidentConfig(normalized.extracted.incidentType);
  const orderIndex = new Map<string, number>(
    cfg.steps.map((step, idx) => [step.stepKey, idx])
  );
  steps.sort(
    (a, b) =>
      (orderIndex.get(a.stepKey) ?? 99) - (orderIndex.get(b.stepKey) ?? 99)
  );

  let linkedScan = null;
  if (caseRow.scanId) {
    const [scanRow] = await db
      .select()
      .from(scans)
      .where(and(eq(scans.id, caseRow.scanId), eq(scans.userId, userId)))
      .limit(1);
    linkedScan = scanRow ?? null;
  }

  return {
    caseRecord: normalized,
    steps,
    linkedScan,
  };
}
