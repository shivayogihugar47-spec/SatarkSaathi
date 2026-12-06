import { z } from "zod";

export const SUPPORTED_LANGUAGES = ["en", "hi", "kn"] as const;
export type SupportedLanguage = (typeof SUPPORTED_LANGUAGES)[number];

export const LANGUAGE_LABELS: Record<SupportedLanguage, { name: string; native: string }> = {
  en: { name: "English", native: "English" },
  hi: { name: "Hindi", native: "हिन्दी" },
  kn: { name: "Kannada", native: "ಕನ್ನಡ" },
};

export const SCAM_VERDICTS = ["safe", "suspicious", "scam"] as const;
export type ScamVerdict = (typeof SCAM_VERDICTS)[number];

export const SCAM_TYPES = [
  "digital arrest",
  "UPI refund",
  "KYC update",
  "fake courier",
  "job offer",
  "electricity bill",
  "loan app",
  "investment/crypto",
  "lottery",
  "other",
] as const;
export type ScamType = (typeof SCAM_TYPES)[number];

export const RULE_SEVERITIES = ["low", "medium", "high", "critical"] as const;
export type RuleSeverity = (typeof RULE_SEVERITIES)[number];

export interface RuleFinding {
  id: string;
  title: string;
  severity: RuleSeverity;
  category: "url" | "lookalike" | "keyword" | "pattern";
  detail: string;
  matched?: string;
}

export const IDENTIFIER_KINDS = ["upi", "phone", "domain", "account"] as const;
export type IdentifierKind = (typeof IDENTIFIER_KINDS)[number];

export interface ExtractedIdentifier {
  kind: IdentifierKind;
  raw: string;
  valueNormalized: string;
}

export interface IdentifierReportMatch extends ExtractedIdentifier {
  reportCount: number;
  firstSeen: string | null;
  lastSeen: string | null;
}

export const redFlagSchema = z.object({
  quote_from_input: z.string(),
  why_risky: z.string(),
});

export const llmScanOutputSchema = z.object({
  verdict: z.enum(SCAM_VERDICTS),
  risk_score: z.number().int().min(0).max(100),
  scam_type: z.enum(SCAM_TYPES),
  tactics: z.array(z.string()).max(10),
  red_flags: z.array(redFlagSchema).max(12),
  what_to_do_now: z.array(z.string()).min(1).max(10),
  safe_reply: z.string(),
  confidence: z.number().int().min(0).max(100),
  explanation: z.string().min(1),
  extracted_text: z.string().optional().default(""),
});

export type LlmScanOutput = z.infer<typeof llmScanOutputSchema>;

export interface StoredScanResult {
  ai: LlmScanOutput;
  ruleFindings: RuleFinding[];
  identifiers: IdentifierReportMatch[];
  usedFallback: boolean;
  fallbackReason?: string;
  guidanceNote: string;
}

export const scanRequestSchema = z.object({
  inputType: z.enum(["text", "url", "screenshot"]),
  text: z.string().max(12000).optional().default(""),
  url: z.string().max(2048).optional().default(""),
  language: z.enum(SUPPORTED_LANGUAGES).default("en"),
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

export type ScanRequestInput = z.infer<typeof scanRequestSchema>;

export const reportIdentifiersSchema = z.object({
  scanId: z.string().uuid(),
  identifiers: z
    .array(
      z.object({
        kind: z.enum(IDENTIFIER_KINDS),
        valueNormalized: z.string().min(2).max(255),
      })
    )
    .min(1)
    .max(25),
});
