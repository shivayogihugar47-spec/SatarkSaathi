import { z } from "zod";
import {
  INCIDENT_TYPES,
  normalizeIncidentType,
  type IncidentType,
} from "@/lib/incident-types";
import { SUPPORTED_LANGUAGES, type SupportedLanguage } from "@/lib/scam/types";

// Every Golden Hour case stores its config-driven answers under
// cases.extracted.answers, keyed by the field names declared in the incident
// type config. These request schemas are shared by the wizard and API routes.

export const extractRequestSchema = z.object({
  incidentType: z.enum(INCIDENT_TYPES),
  text: z.string().max(12000).optional().default(""),
  images: z
    .array(
      z.object({
        mimeType: z.enum(["image/png", "image/jpeg", "image/webp"]),
        base64: z.string().min(10).max(6_000_000),
      })
    )
    .max(3)
    .optional()
    .default([]),
});

export type ExtractRequestInput = z.infer<typeof extractRequestSchema>;

export const createCaseRequestSchema = z.object({
  scanId: z.string().uuid().nullable().optional(),
  incidentType: z.enum(INCIDENT_TYPES),
  paidAt: z.string().min(1),
  answers: z.record(z.string(), z.string().max(4000)).default({}),
  rawSourceText: z.string().max(12000).optional().default(""),
  shareWithCommunity: z.boolean().default(true),
  language: z.enum(SUPPORTED_LANGUAGES).default("en"),
});

export type CreateCaseRequestInput = z.infer<typeof createCaseRequestSchema>;

export interface CaseExtractedData {
  incidentType: IncidentType;
  /** Answers keyed by incident config field name. */
  answers: Record<string, string>;
  rawSourceText: string;
  phoneNumbers: string[];
  domains: string[];
  language: SupportedLanguage;
}

type CaseTopLevelFields = {
  amount?: string;
  utr?: string;
  receiverUpi?: string;
  receiverAccount?: string;
  bankName?: string;
};

const TOP_LEVEL_ANSWER_KEYS: Array<keyof CaseTopLevelFields> = [
  "amount",
  "utr",
  "receiverUpi",
  "receiverAccount",
  "bankName",
];

function isSupportedLanguage(value: unknown): value is SupportedLanguage {
  return value === "en" || value === "hi" || value === "kn";
}

function toStringRecord(value: unknown): Record<string, string> {
  if (!value || typeof value !== "object") return {};
  const out: Record<string, string> = {};
  for (const [key, raw] of Object.entries(value as Record<string, unknown>)) {
    if (raw == null) continue;
    out[key] = String(raw);
  }
  return out;
}

/**
 * Normalises any stored `cases.extracted` payload into the current shape.
 * Older money-specific rows (pre config-driven refactor) are migrated on read
 * so existing cases keep rendering without a data migration.
 */
export function normalizeCaseExtracted(
  raw: unknown,
  options: {
    language?: SupportedLanguage;
    topLevel?: CaseTopLevelFields;
  } = {}
): CaseExtractedData {
  const value = (raw ?? {}) as Record<string, unknown>;
  const incidentType = normalizeIncidentType(value.incidentType);
  const language = isSupportedLanguage(value.language)
    ? value.language
    : options.language ?? "en";

  const answers: Record<string, string> = {};
  if (value.answers && typeof value.answers === "object") {
    Object.assign(answers, toStringRecord(value.answers));
  } else {
    // Legacy (money_lost-only) payload stored these at the top level.
    const legacy = value as Record<string, unknown>;
    if (legacy.receiverName) answers.receiverName = String(legacy.receiverName);
    if (legacy.paymentMethod)
      answers.paymentMethod = String(legacy.paymentMethod);
    if (legacy.incidentSummary)
      answers.incidentSummary = String(legacy.incidentSummary);
  }

  // Backfill from top-level columns so legacy rows expose amount/utr/receiver.
  if (options.topLevel) {
    for (const key of TOP_LEVEL_ANSWER_KEYS) {
      const columnValue = options.topLevel[key];
      if (columnValue && !answers[key]) answers[key] = columnValue;
    }
  }

  const phoneNumbers = Array.isArray(value.phoneNumbers)
    ? (value.phoneNumbers as unknown[]).map(String)
    : [];
  const domains = Array.isArray(value.domains)
    ? (value.domains as unknown[]).map(String)
    : [];

  return {
    incidentType,
    answers,
    rawSourceText:
      typeof value.rawSourceText === "string" ? value.rawSourceText : "",
    phoneNumbers,
    domains,
    language,
  };
}
