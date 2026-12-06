import { z } from "zod";
import {
  CYBERCRIME_ACKNOWLEDGMENT_NOTE,
  CYBERCRIME_AFTER_FILING,
  CYBERCRIME_FILING_STEPS,
  CYBERCRIME_PREPARATION,
  CYBERCRIME_PORTAL_URL,
  pick as pickGuide,
  type LocalizedText as GuideLocalizedText,
} from "@/lib/cybercrime-guide";
import type { IdentifierKind, SupportedLanguage } from "@/lib/scam/types";

// ---------------------------------------------------------------------------
// Incident type registry
//
// Golden Hour is fully config-driven: every incident type describes its own
// form fields, AI extraction schema, checklist steps, evidence sections and
// scammer identifier kinds. Adding a new incident type requires no new page
// code — only a new entry in INCIDENT_TYPE_CONFIGS below.
// ---------------------------------------------------------------------------

export const INCIDENT_TYPES = [
  "money_lost",
  "shared_otp",
  "fake_app",
  "shared_documents",
  "account_hacked",
  "threats_extortion",
] as const;

export type IncidentType = (typeof INCIDENT_TYPES)[number];

export function isIncidentType(value: unknown): value is IncidentType {
  return (
    typeof value === "string" &&
    (INCIDENT_TYPES as readonly string[]).includes(value)
  );
}

export function normalizeIncidentType(value: unknown): IncidentType {
  return isIncidentType(value) ? value : "money_lost";
}

/** A string localized into every supported UI language. */
export type LocalizedText = Record<SupportedLanguage, string>;

function L(en: string, hi: string, kn: string): LocalizedText {
  return { en, hi, kn };
}

function pick(text: LocalizedText, language: SupportedLanguage): string {
  return text[language] || text.en;
}

// ---------------------------------------------------------------------------
// Form fields
// ---------------------------------------------------------------------------

export type FieldType = "text" | "textarea" | "number" | "select";

export interface FieldOption {
  value: string;
  label: LocalizedText;
}

export interface IncidentField {
  /** Key under which the answer is stored in cases.extracted.answers */
  name: string;
  type: FieldType;
  required: boolean;
  label: LocalizedText;
  help?: LocalizedText;
  placeholder?: LocalizedText;
  options?: FieldOption[];
}

// ---------------------------------------------------------------------------
// Extraction (AI pulls these fields from pasted text / screenshots)
// ---------------------------------------------------------------------------

export interface ExtractionConfig {
  /** System prompt describing what to extract for this incident type. */
  prompt: string;
  /** Zod schema validating the model's JSON output (all fields are strings). */
  schema: z.ZodObject<z.ZodRawShape>;
  /** JSON schema for structured output. */
  jsonSchema: {
    name: string;
    strict: boolean;
    schema: Record<string, unknown>;
  };
}

// ---------------------------------------------------------------------------
// Checklist steps (rendered generically from content blocks)
// ---------------------------------------------------------------------------

export interface StepAction {
  kind: "call" | "link" | "email" | "whatsapp";
  label: LocalizedText;
  /** For email/whatsapp this is ignored and derived from the body. */
  href: string;
  external?: boolean;
}

export type StepBlock =
  | { type: "copy"; label: LocalizedText; text: string }
  | { type: "bullets"; heading?: LocalizedText; items: string[] }
  | { type: "note"; text: string; tone?: "info" | "warning" }
  | { type: "kv"; items: { label: LocalizedText; value: string }[] }
  | { type: "actions"; actions: StepAction[] };

export interface IncidentStep {
  stepKey: string;
  title: LocalizedText;
  build: (ctx: IncidentContext, language: SupportedLanguage) => StepBlock[];
}

// ---------------------------------------------------------------------------
// Evidence pack sections (rendered generically, in order)
// ---------------------------------------------------------------------------

export type EvidenceBlock =
  | { type: "kv"; items: { label: LocalizedText; value: string; mono?: boolean }[] }
  | { type: "paragraph"; text: string }
  | { type: "pre"; text: string }
  | { type: "list"; items: string[] };

export interface IncidentEvidenceSection {
  key: string;
  heading: LocalizedText;
  build: (ctx: IncidentContext, language: SupportedLanguage) => EvidenceBlock[];
}

// ---------------------------------------------------------------------------
// Runtime context passed to every builder
// ---------------------------------------------------------------------------

export interface EvidenceStepState {
  stepKey: string;
  title: string;
  done: boolean;
  doneAt: string | null;
}

export interface IncidentContext {
  incidentType: IncidentType;
  answers: Record<string, string>;
  paidAtIso: string;
  rawSourceText: string;
  phoneNumbers: string[];
  domains: string[];
  caseId?: string;
  createdAtIso?: string;
  steps?: EvidenceStepState[];
  language?: SupportedLanguage;
}

export interface IncidentTypeConfig {
  type: IncidentType;
  label: LocalizedText;
  description: LocalizedText;
  /** Field shown as the primary value in dashboard/case list rows. */
  headlineField?: string;
  fields: IncidentField[];
  identifierKinds: IdentifierKind[];
  extraction: ExtractionConfig;
  steps: IncidentStep[];
  evidenceSections: IncidentEvidenceSection[];
  /** Shown when the user has completed all steps and the matter is still unresolved. */
  escalation: (ctx: IncidentContext, language: SupportedLanguage) => StepBlock[];
  disclaimer: LocalizedText;
}

// ---------------------------------------------------------------------------
// Shared helpers
// ---------------------------------------------------------------------------

function ans(ctx: IncidentContext, key: string, fallback = ""): string {
  const value = (ctx.answers[key] ?? "").toString().trim();
  return value || fallback;
}

function formatWhen(iso: string): string {
  try {
    return new Date(iso).toLocaleString("en-IN", {
      dateStyle: "medium",
      timeStyle: "short",
      timeZone: "Asia/Kolkata",
    });
  } catch {
    return iso;
  }
}

function receiverTarget(ctx: IncidentContext): string {
  return (
    ans(ctx, "receiverUpi") ||
    ans(ctx, "receiverAccount") ||
    ans(ctx, "receiverName") ||
    ans(ctx, "scammerContact") ||
    "[Receiver details]"
  );
}

export function buildSuspectSummary(ctx: IncidentContext): string {
  const parts: string[] = [];
  const upi = ans(ctx, "receiverUpi");
  const acct = ans(ctx, "receiverAccount");
  const contact = ans(ctx, "scammerContact");
  if (upi) parts.push(`UPI: ${upi}`);
  if (acct) parts.push(`Account: ${acct}`);
  if (contact) parts.push(`Phone/Contact: ${contact}`);
  for (const p of ctx.phoneNumbers) parts.push(`Phone: ${p}`);
  for (const d of ctx.domains) parts.push(`Domain/URL: ${d}`);
  const unique = Array.from(new Set(parts));
  return unique.length > 0 ? unique.join(" | ") : "Not identified yet";
}

interface ScriptSet {
  call1930: LocalizedText;
  bank: LocalizedText;
  incident: LocalizedText;
}

function buildScriptSet(cfg: IncidentTypeConfig, ctx: IncidentContext): ScriptSet {
  const when = formatWhen(ctx.paidAtIso);
  const typeEn = cfg.label.en;
  const typeHi = cfg.label.hi;
  const typeKn = cfg.label.kn;
  const amount = ans(ctx, "amount") || ans(ctx, "amountPaid") || ans(ctx, "amountDemanded");
  const amountText = amount || "[Amount]";
  const utr = ans(ctx, "utr");
  const utrText = utr || "[UTR / Ref No]";
  const bank = ans(ctx, "bankName");
  const bankText = bank || "[Your Bank]";
  const target = receiverTarget(ctx);
  const contact = ans(ctx, "scammerContact");
  const suspect = buildSuspectSummary(ctx);
  const summary =
    ans(ctx, "incidentSummary") ||
    "Cyber fraud perpetrated through deception or coercion.";
  const utrSegmentEn = utr ? ` (UTR/Ref: ${utr})` : "";
  const utrSegmentHi = utr ? ` (UTR/Ref: ${utr})` : "";
  const utrSegmentKn = utr ? ` (UTR/Ref: ${utr})` : "";
  const bankSegmentEn = bank ? ` from my ${bank} account` : "";
  const bankSegmentHi = bank ? ` मेरे ${bank} खाते से` : "";
  const bankSegmentKn = bank ? ` ನನ್ನ ${bank} ಖಾತೆಯಿಂದ` : "";
  const contactSegmentEn = contact ? ` Suspect contact: ${contact}.` : "";
  const contactSegmentHi = contact ? ` संदिग्ध संपर्क: ${contact}।` : "";
  const contactSegmentKn = contact ? ` ಶಂಕಿತ ಸಂಪರ್ಕ: ${contact}.` : "";

  const call1930 = L(
    `Hello, I am reporting a cyber fraud incident for urgent action. Incident type: ${typeEn}. On ${when}, I was a victim: ${summary} Amount involved: Rs ${amountText}${utrSegmentEn}${bankSegmentEn} to ${target}.${contactSegmentEn} Please register my complaint and, where money was transferred, raise an urgent "Golden Hour" lien/freeze request. Kindly share my acknowledgement number. (I understand recovery is not guaranteed.)`,
    `नमस्ते, मैं तत्काल कार्रवाई हेतु साइबर धोखाधड़ी की रिपोर्ट कर रहा/रही हूँ। घटना प्रकार: ${typeHi}। ${when} को मैं इसका शिकार बना: ${summary} शामिल राशि: ₹${amountText}${utrSegmentHi}${bankSegmentHi} ${target} को।${contactSegmentHi} कृपया मेरी शिकायत दर्ज करें और जहाँ पैसे ट्रांसफर हुए हैं वहाँ तत्काल "गोल्डन आवर" लीन/फ्रीज़ अनुरोध करें। मेरा पावती नंबर दें। (मैं समझता/समझती हूँ कि राशि वापसी की गारंटी नहीं है।)`,
    `ನಮಸ್ಕಾರ, ತುರ್ತು ಕ್ರಮಕ್ಕಾಗಿ ಸೈಬರ್ ವಂಚನೆಯನ್ನು ವರದಿ ಮಾಡುತ್ತಿದ್ದೇನೆ. ಘಟನೆಯ ಪ್ರಕಾರ: ${typeKn}. ${when} ರಂದು ನಾನು ಬಲಿಯಾಗಿದ್ದೇನೆ: ${summary} ಒಳಗೊಂಡ ಮೊತ್ತ: ₹${amountText}${utrSegmentKn}${bankSegmentKn} ${target} ಗೆ.${contactSegmentKn} ದಯವಿಟ್ಟು ನನ್ನ ದೂರನ್ನು ದಾಖಲಿಸಿ ಮತ್ತು ಹಣ ವರ್ಗಾವಣೆಯಾಗಿದ್ದಲ್ಲಿ ತುರ್ತು "ಗೋಲ್ಡನ್ ಅವರ್" ಲೀನ್/ಫ್ರೀಜ್ ವಿನಂತಿ ಮಾಡಿ. ನನ್ನ ದಾಖಲೆ ಸಂಖ್ಯೆಯನ್ನು ನೀಡಿ. (ಹಣ ಮರುಪಡೆಯುವಿಕೆಗೆ ಖಾತರಿ ಇಲ್ಲ ಎಂದು ನಾನು ಅರಿತಿದ್ದೇನೆ.)`
  );

  const bankMsg = L(
    `URGENT FRAUD DISPUTE & FUND HOLD REQUEST: My ${bankText} account had an unauthorised/deceptive transaction of Rs ${amountText} on ${when}. UTR/Ref: ${utrText}. Beneficiary/Receiver: ${target}. I am filing a complaint with 1930 / cybercrime.gov.in. Please immediately place a hold/lien with the beneficiary bank, block further unauthorised debits, and register a chargeback/dispute ticket. I understand recovery is not guaranteed.`,
    `अत्यावश्यक फ्रॉड विवाद और फंड होल्ड अनुरोध: मेरे ${bankText} खाते में ${when} को ₹${amountText} का अनधिकृत/धोखाधड़ी वाला लेन-देन हुआ। UTR/Ref: ${utrText}। लाभार्थी/प्राप्तकर्ता: ${target}। मैं 1930 / cybercrime.gov.in पर शिकायत दर्ज कर रहा/रही हूँ। कृपया तत्काल लाभार्थी बैंक के साथ फंड होल्ड/लीन लगाएँ, आगे के अनधिकृत डेबिट रोकें और विवाद टिकट दर्ज करें। मैं समझता/समझती हूँ कि राशि वापसी की गारंटी नहीं है।`,
    `ತುರ್ತು ವಂಚನೆ ವಿವಾದ ಮತ್ತು ಹಣ ತಡೆಹಿಡಿಯುವ ವಿನಂತಿ: ನನ್ನ ${bankText} ಖಾತೆಯಲ್ಲಿ ${when} ರಂದು ₹${amountText} ಅನಧಿಕೃತ/ವಂಚನೆಯ ವಹಿವಾಟು ನಡೆದಿದೆ. UTR/Ref: ${utrText}. ಫಲಾನುಭವಿ/ಸ್ವೀಕರಿಸುವವರು: ${target}. ನಾನು 1930 / cybercrime.gov.in ನಲ್ಲಿ ದೂರು ದಾಖಲಿಸುತ್ತಿದ್ದೇನೆ. ದಯವಿಟ್ಟು ತಕ್ಷಣ ಫಲಾನುಭವಿ ಬ್ಯಾಂಕ್‌ನೊಂದಿಗೆ ಹೋಲ್ಡ್/ಲೀನ್ ಹಾಕಿ, ಮುಂದಿನ ಅನಧಿಕೃತ ಡೆಬಿಟ್‌ಗಳನ್ನು ತಡೆದು, ವಿವಾದ ಟಿಕೆಟ್ ನೋಂದಾಯಿಸಿ. ಹಣ ಮರುಪಡೆಯುವಿಕೆಗೆ ಖಾತರಿ ಇಲ್ಲ ಎಂದು ನಾನು ಅರಿತಿದ್ದೇನೆ.`
  );

  const incident = L(
    `On ${when}, I was the victim of: ${typeEn}. ${summary} Amount involved: Rs ${amountText}. UTR/Ref: ${utrText}. Suspect identifiers: ${suspect}. I request immediate action, including a bank lien/freeze of the recipient account where money was transferred, and investigation. Note: I am not claiming guaranteed recovery or making any legal representation.`,
    `${when} को मैं इसका शिकार बना: ${typeHi}। ${summary} शामिल राशि: ₹${amountText}। UTR/Ref: ${utrText}। संदिग्ध पहचानकर्ता: ${suspect}। मैं तत्काल कार्रवाई का अनुरोध करता/करती हूँ, जिसमें (जहाँ पैसे ट्रांसफर हुए) प्राप्तकर्ता खाते पर बैंक लीन/फ्रीज़ और जांच शामिल है। नोट: मैं राशि वापसी की गारंटी या कोई कानूनी दावा नहीं कर रहा/रही हूँ।`,
    `${when} ರಂದು ನಾನು ಬಲಿಯಾಗಿದ್ದೇನೆ: ${typeKn}. ${summary} ಒಳಗೊಂಡ ಮೊತ್ತ: ₹${amountText}. UTR/Ref: ${utrText}. ಶಂಕಿತ ಗುರುತುಗಳು: ${suspect}. ನಾನು ತಕ್ಷಣ ಕ್ರಮ ಕೋರಿದ್ದೇನೆ, ಅದರಲ್ಲಿ (ಹಣ ವರ್ಗಾವಣೆಯಾದಲ್ಲಿ) ಸ್ವೀಕರಿಸುವವರ ಖಾತೆಗೆ ಬ್ಯಾಂಕ್ ಲೀನ್/ಫ್ರೀಜ್ ಮತ್ತು ತನಿಖೆ ಸೇರಿದೆ. ಸೂಚನೆ: ನಾನು ಹಣ ಮರುಪಡೆಯುವಿಕೆಗೆ ಖಾತರಿ ಅಥವಾ ಕಾನೂನು ಹಕ್ಕನ್ನು ಪ್ರತಿಪಾದಿಸುತ್ತಿಲ್ಲ.`
  );

  return { call1930, bank: bankMsg, incident };
}

// ---------------------------------------------------------------------------
// Step block builders
// ---------------------------------------------------------------------------

function copyBlocks(
  label: LocalizedText,
  text: LocalizedText,
  language: SupportedLanguage
): StepBlock[] {
  const blocks: StepBlock[] = [
    { type: "copy", label, text: pick(text, language) },
  ];
  if (language !== "en") {
    blocks.push({
      type: "copy",
      label: L(
        "Official English copy (for authorities / official forms)",
        "आधिकारिक अंग्रेज़ी प्रति (अधिकारियों / फॉर्म हेतु)",
        "ಅಧಿಕೃತ ಇಂಗ್ಲಿಷ್ ಪ್ರತಿ (ಅಧಿಕಾರಿಗಳು / ಅಧಿಕೃತ ನಮೂನೆಗಾಗಿ)"
      ),
      text: text.en,
    });
  }
  return blocks;
}

const LABELS = {
  call1930: L("1930 Script", "1930 स्क्रिप्ट", "1930 ಸ್ಕ್ರಿಪ್ಟ್"),
  bankMsg: L("Bank hold & dispute message", "बैंक फंड होल्ड और विवाद संदेश", "ಬ್ಯಾಂಕ್ ಹೋಲ್ಡ್ ಮತ್ತು ವಿವಾದ ಸಂದೇಶ"),
  incident: L("Incident description", "घटना विवरण", "ಘಟನೆಯ ವಿವರಣೆ"),
  dial1930: L("Dial 1930", "1930 पर कॉल करें", "1930 ಗೆ ಕರೆ ಮಾಡಿ"),
  emailBank: L("Email the bank", "बैंक को ईमेल करें", "ಬ್ಯಾಂಕಿಗೆ ಇಮೇಲ್ ಮಾಡಿ"),
  whatsapp: L("Share via WhatsApp", "WhatsApp पर साझा करें", "WhatsApp ನಲ್ಲಿ ಹಂಚಿಕೊಳ್ಳಿ"),
  openCybercrime: L("Open cybercrime.gov.in", "cybercrime.gov.in खोलें", "cybercrime.gov.in ತೆರೆಯಿರಿ"),
  reportChakshu: L("Report on Chakshu", "चक्षु पर रिपोर्ट करें", "ಚಕ್ಷು ನಲ್ಲಿ ವರದಿ ಮಾಡಿ"),
  openEvidence: L("Open Evidence Pack", "एविडेंस पैक खोलें", "ಸಾಕ್ಷ್ಯ ಪ್ಯಾಕ್ ತೆರೆಯಿರಿ"),
};

function bulletsBlock(
  language: SupportedLanguage,
  en: string[],
  hi: string[],
  kn: string[],
  heading?: LocalizedText
): StepBlock[] {
  const items = language === "hi" ? hi : language === "kn" ? kn : en;
  return [{ type: "bullets", heading, items }];
}

function b1930(ctx: IncidentContext, cfg: IncidentTypeConfig, language: SupportedLanguage): StepBlock[] {
  const scripts = buildScriptSet(cfg, ctx);
  return [
    ...copyBlocks(LABELS.call1930, scripts.call1930, language),
    {
      type: "actions",
      actions: [{ kind: "call", label: LABELS.dial1930, href: "tel:1930" }],
    },
  ];
}

function bBank(ctx: IncidentContext, cfg: IncidentTypeConfig, language: SupportedLanguage): StepBlock[] {
  const scripts = buildScriptSet(cfg, ctx);
  const subject = `URGENT Fraud Hold & Dispute Request — ${ans(ctx, "utr", "Case")}`;
  const mailto = `mailto:?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(scripts.bank.en)}`;
  const whatsapp = `https://wa.me/?text=${encodeURIComponent(pick(scripts.bank, language))}`;
  return [
    ...copyBlocks(LABELS.bankMsg, scripts.bank, language),
    {
      type: "actions",
      actions: [
        { kind: "email", label: LABELS.emailBank, href: mailto },
        { kind: "whatsapp", label: LABELS.whatsapp, href: whatsapp, external: true },
      ],
    },
  ];
}

function bCybercrime(ctx: IncidentContext, cfg: IncidentTypeConfig, language: SupportedLanguage): StepBlock[] {
  const scripts = buildScriptSet(cfg, ctx);

  const prepHeading = L("Before you start — have these ready", "शुरू करने से पहले — ये तैयार रखें", "ಪ್ರಾರಂಭಿಸುವ ಮುನ್ನ — ಇವನ್ನು ಸಿದ್ಧಪಡಿಸಿ");
  const stepsHeading = L("How to file on cybercrime.gov.in", "cybercrime.gov.in पर कैसे शिकायत दर्ज करें", "cybercrime.gov.in ನಲ್ಲಿ ಹೇಗೆ ದೂರು ಸಲ್ಲಿಸಬೇಕು");
  const afterHeading = L("After you submit", "जमा करने के बाद", "ಸಲ್ಲಿಸಿದ ನಂತರ");

  const prepItems = CYBERCRIME_PREPARATION.map((t: GuideLocalizedText) => pickGuide(t, language));
  const stepItems = CYBERCRIME_FILING_STEPS.map((s, i) => `${i + 1}. ${pickGuide(s.title, language)} — ${pickGuide(s.detail, language)}`);
  const afterItems = CYBERCRIME_AFTER_FILING.map((t: GuideLocalizedText) => pickGuide(t, language));

  return [
    {
      type: "bullets",
      heading: prepHeading,
      items: prepItems,
    },
    {
      type: "bullets",
      heading: stepsHeading,
      items: stepItems,
    },
    {
      type: "note",
      tone: "info",
      text: pickGuide(CYBERCRIME_ACKNOWLEDGMENT_NOTE, language),
    },
    {
      type: "kv",
      items: [
        { label: L("Date & time", "दिनांक और समय", "ದಿನಾಂಕ ಮತ್ತು ಸಮಯ"), value: formatWhen(ctx.paidAtIso) },
        { label: L("Amount involved (INR)", "शामिल राशि (INR)", "ಒಳಗೊಂಡ ಮೊತ್ತ (INR)"), value: ans(ctx, "amount") || ans(ctx, "amountPaid") || ans(ctx, "amountDemanded") || "—" },
        { label: L("UTR / Transaction ID", "UTR / ट्रांजैक्शन आईडी", "UTR / ವಹಿವಾಟು ಐಡಿ"), value: ans(ctx, "utr", "—") },
        { label: L("Suspect identifiers", "संदिग्ध पहचानकर्ता", "ಶಂಕಿತ ಗುರುತುಗಳು"), value: buildSuspectSummary(ctx) },
      ],
    },
    ...copyBlocks(LABELS.incident, scripts.incident, language),
    {
      type: "actions",
      actions: [{ kind: "link", label: LABELS.openCybercrime, href: CYBERCRIME_PORTAL_URL, external: true }],
    },
    {
      type: "bullets",
      heading: afterHeading,
      items: afterItems,
    },
  ];
}

// ---------------------------------------------------------------------------
// Escalation path — shown after the user completes all steps but the issue is
// still unresolved. Covers the bank dispute chain, RBI Ombudsman, police FIR,
// consumer court and realistic timeframe expectations. Never promises recovery.
// ---------------------------------------------------------------------------
function bEscalation(ctx: IncidentContext, cfg: IncidentTypeConfig, language: SupportedLanguage): StepBlock[] {
  const isMoney = cfg.type === "money_lost" || cfg.type === "shared_otp" || cfg.type === "fake_app";
  const isAccount = cfg.type === "account_hacked";
  const isThreat = cfg.type === "threats_extortion";

  const introNote =
    language === "hi"
      ? "यदि आपने ऊपर सभी चरण पूरे कर लिए हैं और अभी भी समस्या हल नहीं हुई है, तो नीचे दिए गए क्रमानुसार आगे बढ़ें। धन या खाते की वापसी की कोई गारंटी नहीं है, लेकिन इन कदमों से कानूनी रिकॉर्ड बनता है।"
      : language === "kn"
        ? "ನೀವು ಮೇಲಿನ ಎಲ್ಲಾ ಹಂತಗಳನ್ನು ಪೂರ್ಣಗೊಳಿಸಿದ್ದೀರಿ ಮತ್ತು ಸಮಸ್ಯೆ ಇನ್ನೂ ಪರಿಹರಿಸಲಾಗಿದೆ ವಾದದ್ದಿಲ್ಲ, ಕೆಳಗಿನ ಕ್ರಮಾನುಗುಣವಾಗಿ ಮುಂದುವರಿಸಿ. ಹಣ ಅಥವಾ ಖಾತೆ ಮರಳಿ ಸಿಗುವ ಖಾತರಿ ಇಲ್ಲ, ಆದರೆ ಈ ಹಂತಗಳು ಕಾನೂನು ದಾಖಲೆಯನ್ನು ರಚಿಸುತ್ತವೆ."
        : "If you have completed all the steps above and the issue is still not resolved, escalate in the order below. Recovery of money or account access is not guaranteed, but these steps create a formal legal record.";

  const bankChainItems = isMoney
    ? (language === "hi"
        ? [
            "अपनी शाखा में जाकर लिखित विवाद दर्ज कराएं और एक रसीद/स्वीकृति संख्या लें।",
            "30 दिनों में हल न होने पर शाखा के नोडल अधिकारी (Nodal Officer) से संपर्क करें — बैंक की वेबसाइट पर उनका नाम, ईमेल और फ़ोन मिलेगा।",
            "फिर भी हल न होने पर प्रधान नोडल अधिकारी (Principal Nodal Officer) को ईमेल करें।",
          ]
        : language === "kn"
          ? [
              "ನಿಮ್ಮ ಶಾಖೆಗೆ ಭೇಟಿ ನೀಡಿ ಲಿಖಿತ ವಿವಾದವನ್ನು ದಾಖಲಿಸಿ ಮತ್ತು ರಸೀದಿ/ಸ್ವೀಕೃತಿ ಸಂಖ್ಯೆ ಪಡೆದುಕೊಳ್ಳಿ.",
              "30 ದಿನಗಳಲ್ಲಿ ಪರಿಹರಿಸಲಾಗದಿದ್ದರೆ ಶಾಖೆಯ ನೋಡಲ್ ಅಧಿಕಾರಿಯನ್ನು ಸಂಪರ್ಕಿಸಿ — ಬ್ಯಾಂಕ್‌ನ ವೆಬ್‌ಸೈಟ್‌ನಲ್ಲಿ ಅವರ ಹೆಸರು, ಇಮೇಲ್ ಮತ್ತು ಫೋನ್ ಸಿಗುತ್ತದೆ.",
              "ಇನ್ನೂ ಪರಿಹರಿಸಲಾಗದಿದ್ದರೆ ಪ್ರಿನ್ಸಿಪಲ್ ನೋಡಲ್ ಅಧಿಕಾರಿಗೆ ಇಮೇಲ್ ಮಾಡಿ.",
            ]
          : [
              "Visit your branch and file a written dispute; get an acknowledgment receipt number.",
              "If not resolved in 30 days, contact the branch's Nodal Officer — name, email and phone are on the bank's website.",
              "If still unresolved, escalate to the Principal Nodal Officer by email.",
            ])
    : [];

  const rbiNote =
    language === "hi"
      ? "बैंक द्वारा 30 दिन में संतोषजनक जवाब न मिलने पर RBI ऑम्बड्समैन (RBI Integrated Ombudsman Scheme, 2021) के तहत ऑनलाइन शिकायत दर्ज करें।"
      : language === "kn"
        ? "ಬ್ಯಾಂಕ್ ನಿಂದ 30 ದಿನಗಳಲ್ಲಿ ತೃಪ್ತಿಕರ ಉತ್ತರ ಸಿಕ್ಕದಿದ್ದರೆ RBI ಆಂಬ್ಯಾಡ್ಸ್‌ಮ್ಯಾನ್ (RBI Integrated Ombudsman Scheme, 2021) ಅಡಿಯಲ್ಲಿ ಆನ್‌ಲೈನ್ ದೂರು ಸಲ್ಲಿಸಿ."
        : "If you do not get a satisfactory response from the bank within 30 days, file a complaint under the RBI Integrated Ombudsman Scheme, 2021.";

  const accountSteps = isAccount
    ? (language === "hi"
        ? [
            "सेवा प्रदाता (जैसे ईमेल, सोशल मीडिया, बैंक) के अकाउंट रिकवरी/हेल्प सेंटर से संपर्क करें।",
            "अपनी पहचान दस्तावेज़ जमा करके अकाउंट रिकवरी का अनुरोध करें।",
            "अगर अकाउंट में से पैसे निकाले गए हों, तो बैंक विवाद + RBI ऑम्बड्समैन का रास्ता अपनाएं।",
          ]
        : language === "kn"
          ? [
              "ಸೇವಾ ಪೂರೈಕೆದಾರರ (ಇಮೇಲ್, ಸೋಶಲ್ ಮೀಡಿಯಾ, ಬ್ಯಾಂಕ್) ಅಕೌಂಟ್ ರಿಕವರಿ/ಹೆಲ್ಪ್ ಸೆಂಟರ್ ಗೆ ಸಂಪರ್ಕಿಸಿ.",
              "ನಿಮ್ಮ ಗುರುತು ದಾಖಲೆಗಳನ್ನು ಸಲ್ಲಿಸಿ ಅಕೌಂಟ್ ಮರಳುಪಡೆಯುವಿಕೆಯು ವಿನಂತಿಸಿ.",
              "ಅಕೌಂಟ್‌ನಿಂದ ಹಣ ತೆಗೆದುಕೊಂಡಿದ್ದರೆ, ಬ್ಯಾಂಕ್ ವಿವಾದ + RBI ಆಂಬ್ಯಾಡ್ಸ್‌ಮ್ಯಾನ್ ಮಾರ್ಗವನ್ನು ಅವಲಂಬಿಸಿ.",
            ]
          : [
              "Contact the service provider's (email, social media, bank) account recovery/help centre.",
              "Submit identity documents and request account recovery.",
              "If money was taken from the account, follow the bank dispute + RBI Ombudsman path.",
            ])
    : [];

  const threatSteps = isThreat
    ? (language === "hi"
        ? [
            "तुरन्त 112 पर कॉल करें या नज़दीकी पुलिस स्टेशन में e-FIR / FIR दर्ज कराएं — धमकी/सेक्सटॉर्शन अपराध है।",
            "सभी चैट, कॉल रिकॉर्डिंग और स्क्रीनशॉट पुलिस को सुरक्षित तरीके से सौंपें।",
            "बचाव के लिए नो कॉन्टैक्ट (no-contact) रखें और अपने अकाउंट्स पर 2FA सक्षम करें।",
          ]
        : language === "kn"
          ? [
              "ತಕ್ಷಣ 112 ಗೆ ಕರೆ ಮಾಡಿ ಅಥವಾ ಹತ್ತಿರದ ಪೊಲೀಸ್ ಠಾಣೆಯಲ್ಲಿ e-FIR / FIR ದಾಖಲಿಸಿ — ಬೆದರಿಕೆ/ಸೆಕ್ಸ್ಟಾರ್ಷನ್ ಅಪರಾಧವಾಗಿದೆ.",
              "ಎಲ್ಲಾ ಚಾಟ್‌ಗಳು, ಕರೆ ರೆಕಾರ್ಡಿಂಗ್‌ಗಳು ಮತ್ತು ಸ್ಕ್ರೀನ್‌ಶಾಟ್‌ಗಳನ್ನು ಪೊಲೀಸ್‌ಗೆ ಸುರಕ್ಷಿತವಾಗಿ ಒಪ್ಪಿಸಿ.",
              "ರಕ್ಷಣೆಗಾಗಿ ಸಂಪರ್ಕವಿರದೆ ಇರಿ (no-contact) ಮತ್ತು ನಿಮ್ಮ ಖಾತೆಗಳಲ್ಲಿ 2FA ಶಕ್ತಗೊಳಿಸಿ.",
            ]
          : [
              "Call 112 immediately or file an e-FIR/FIR at the nearest police station — threats/sextortion are criminal offences.",
              "Hand over all chats, call recordings and screenshots to the police securely.",
              "Stay no-contact for safety and enable 2FA on your accounts.",
            ])
    : [];

  const firItems =
    language === "hi"
      ? [
          "अगर धन राशि शामिल है या मामला गंभीर है, तो निकटतम पुलिस स्टेशन में FIR दर्ज कराएं या https://police.gov.in के माध्यम से e-FIR करें (अपने राज्य की पुलिस पोर्टल का उपयोग करें)।",
          "अपनी शिकायत की प्रति, FIR संख्या और जांच अधिकारी (IO) का नाम सुरक्षित रखें।",
        ]
      : language === "kn"
        ? [
            "ಹಣ ಒಳಗೊಂಡಿದ್ದರೆ ಅಥವಾ ಪ್ರಕರಣ ಗಂಭೀರವಾಗಿದ್ದರೆ, ಹತ್ತಿರದ ಪೊಲೀಸ್ ಠಾಣೆಯಲ್ಲಿ FIR ದಾಖಲಿಸಿ ಅಥವಾ https://police.gov.in ಮೂಲಕ e-FIR ಮಾಡಿ (ನಿಮ್ಮ ರಾಜ್ಯ ಪೊಲೀಸ್ ಪೋರ್ಟಲ್ ಬಳಸಿ).",
            "ನಿಮ್ಮ ದೂರಿನ ಪ್ರತಿ, FIR ಸಂಖ್ಯೆ ಮತ್ತು ತನಿಖಾ ಅಧಿಕಾರಿಯ (IO) ಹೆಸರನ್ನು ಸುರಕ್ಷಿತವಾಗಿ ಇರಿಸಿ.",
          ]
        : [
            "If money is involved or the matter is serious, file an FIR at the nearest police station or e-FIR via https://police.gov.in (use your state police portal).",
            "Keep a copy of your complaint, the FIR number and the Investigating Officer's (IO) name.",
          ];

  const consumerItems =
    language === "hi"
      ? [
          "अगर किसी सेवा या उत्पाद से संबंधित है, तो जिला उपभोक्ता विवाद निवारण फोरम (District CDRF) या https://consumerhelpline.gov.in पर शिकायत दर्ज करें।",
          "केवल वास्तविक नुकसान और रसीदें दाखिल करें — झूठे दावे न करें।",
        ]
      : language === "kn"
        ? [
            "ಯಾವುದೇ ಸೇವೆ ಅಥವಾ ಉತ್ಪನ್ನಕ್ಕೆ ಸಂಬಂಧಿಸಿದ್ದರೆ, ಜಿಲ್ಲಾ ಗ್ರಾಹಕ ವಿವಾದ ನಿವಾರಣ ಫೋರಂ (District CDRF) ಅಥವಾ https://consumerhelpline.gov.in ನಲ್ಲಿ ದೂರು ಸಲ್ಲಿಸಿ.",
            "ನಿಜವಾದ ನಷ್ಟ ಮತ್ತು ರಸೀದಿಗಳನ್ನೇ ಸಲ್ಲಿಸಿ — ಸುಳ್ಳು ದಾವೆ ಹಾಕಬೇಡಿ.",
          ]
        : [
            "If it relates to a service or product, file a complaint with the District Consumer Disputes Redressal Forum (CDRF) or https://consumerhelpline.gov.in.",
            "Submit only real losses and receipts — do not make false claims.",
          ];

  const timeframeItems =
    language === "hi"
      ? [
          "बैंक विवाद: आमतौर पर 30–90 दिन।",
          "RBI ऑम्बड्समैन: आमतौर पर 45 दिन में प्रारंभिक जवाब।",
          "पुलिस FIR / कोर्ट: महीनों से वर्ष तक लग सकते हैं — धैर्य रखें और रिकॉर्ड बनाए रखें।",
          "ये साधारण मार्गदर्शन हैं — वास्तविक समय स्थिति पर निर्भर करता है। वसूली की कोई गारंटी नहीं।",
        ]
      : language === "kn"
        ? [
            "ಬ್ಯಾಂಕ್ ವಿವಾದ: ಸಾಮಾನ್ಯವಾಗಿ 30–90 ದಿನಗಳು.",
            "RBI ಆಂಬ್ಯಾಡ್ಸ್‌ಮ್ಯಾನ್: ಸಾಮಾನ್ಯವಾಗಿ 45 ದಿನಗಳಲ್ಲಿ ಪ್ರಾರಂಭಿಕ ಉತ್ತರ.",
            "ಪೊಲೀಸ್ FIR / ನ್ಯಾಯಾಲಯ: ತಿಂಗಳುಗಳಿಂದ ವರ್ಷಗಳವರೆಗೆ ತೆಗೆದುಕೊಳ್ಳಬಹುದು — ತಾಳ್ಮೆ ವಹಿಸಿ ದಾಖಲೆಗಳು ಇರಿಸಿ.",
            "ಇವು ಸಾಮಾನ್ಯ ಮಾರ್ಗದರ್ಶನಗಳು — ನಿಜವಾದ ಸಮಯ ಸ್ಥಿತಿಯನ್ನು ಅವಲಂಬಿಸಿರುತ್ತದೆ. ಮರುಪಡೆಯುವ ಖಾತರಿ ಇಲ್ಲ.",
          ]
        : [
            "Bank dispute: typically 30–90 days.",
            "RBI Ombudsman: initial response usually within 45 days.",
            "Police FIR / courts: can take months to years — stay patient and keep records.",
            "These are general guidelines — actual timelines depend on the situation. Recovery is not guaranteed.",
          ];

  const blocks: StepBlock[] = [
    { type: "note", tone: "info", text: introNote },
  ];

  if (isMoney) {
    blocks.push({
      type: "bullets",
      heading: L("1. Escalate within your bank", "1. बैंक के भीतर एस्कलेट करें", "1. ಬ್ಯಾಂಕ್‌ನೊಳಗೆ ಎಸ್ಕಲೇಟ್ ಮಾಡಿ"),
      items: bankChainItems,
    });
    blocks.push({ type: "note", tone: "warning", text: rbiNote });
    blocks.push({
      type: "actions",
      actions: [
        { kind: "link", label: L("RBI Ombudsman portal", "RBI ऑम्बड्समैन पोर्टल", "RBI ಆಂಬ್ಯಾಡ್ಸ್‌ಮ್ಯಾನ್ ಪೋರ್ಟಲ್"), href: "https://cms.rbi.org.in", external: true },
        { kind: "call", label: L("RBI helpline 1800-224-974", "RBI हेल्पलाइन 1800-224-974", "RBI ಸಹಾಯವಾಣಿ 1800-224-974"), href: "tel:1800224974" },
      ],
    });
  }

  if (isAccount) {
    blocks.push({
      type: "bullets",
      heading: L("1. Recover your accounts", "1. अपने अकाउंट रिकवर करें", "1. ನಿಮ್ಮ ಖಾತೆಗಳನ್ನು ಮರಳುಪಡೆಯಿರಿ"),
      items: accountSteps,
    });
  }

  if (isThreat) {
    blocks.push({
      type: "bullets",
      heading: L("1. Immediate police action", "1. तुरंत पुलिस कार्रवाई", "1. ತಕ್ಷಣ ಪೊಲೀಸ್ ಕಾರ್ಯಾಚರಣೆ"),
      items: threatSteps,
    });
  }

  blocks.push({
    type: "bullets",
    heading: L("Police FIR", "पुलिस FIR", "ಪೊಲೀಸ್ FIR"),
    items: firItems,
  });

  blocks.push({
    type: "bullets",
    heading: L("Consumer court (if applicable)", "उपभोक्ता न्यायालय (यदि लागू हो)", "ಗ್ರಾಹಕ ನ್ಯಾಯಾಲಯ (ಅನ್ವಯವಾಗಿದರೆ)"),
    items: consumerItems,
  });

  blocks.push({
    type: "bullets",
    heading: L("Realistic timeframe expectations", "वास्तविक समय सीमा अपेक्षाएँ", "ವಾಸ್ತವಿಕ ಸಮಯ ಮಿತಿ ನಿರೀಕ್ಷೆಗಳು"),
    items: timeframeItems,
  });

  blocks.push({
    type: "note",
    tone: "warning",
    text:
      language === "hi"
        ? "कभी भी किसी 'हेल्पर' को पैसे न दें जो वसूली का वादा करता है — वे अक्सर स्वयं स्कैमर होते हैं। केवल आधिकारिक चैनलों का उपयोग करें।"
        : language === "kn"
          ? "ಮರುಪಡೆಯುವ ಭರವಸೆ ನೀಡುವ 'ಹೆಲ್ಪರ್' ಗೆ ಎಂದಿಗೂ ಹಣ ಕೊಡಬೇಡಿ — ಅವರು ಸಾಮಾನ್ಯವಾಗಿ ಸ್ವಯಂ ವಂಚಕರಾಗಿರುತ್ತಾರೆ. ಕೇವಲ ಅಧಿಕೃತ ಮಾರ್ಗಗಳನ್ನು ಬಳಸಿ."
          : "Never pay any 'helper' who promises recovery — they are often scammers themselves. Use only official channels.",
  });

  return blocks;
}

function bPreserve(ctx: IncidentContext, language: SupportedLanguage): StepBlock[] {
  return [
    {
      type: "note",
      tone: "info",
      text:
        language === "hi"
          ? "बिना संपादित SMS अलर्ट, बैंक PDF स्टेटमेंट, कॉल रिकॉर्ड और स्क्रीनशॉट सुरक्षित रखें। समय-संकेत के लिए एक एविडेंस पैक बनाएं।"
          : language === "kn"
            ? "ಸಂಪಾದಿಸದ SMS ಎಚ್ಚರಿಕೆಗಳು, ಬ್ಯಾಂಕ್ PDF ಹೇಳಿಕೆಗಳು, ಕರೆ ದಾಖಲೆಗಳು ಮತ್ತು ಸ್ಕ್ರೀನ್‌ಶಾಟ್‌ಗಳನ್ನು ಉಳಿಸಿ. ಸಮಯರೇಖೆಗಾಗಿ ಸಾಕ್ಷ್ಯ ಪ್ಯಾಕ್ ತಯಾರಿಸಿ."
            : "Keep unedited SMS alerts, bank PDF statements, call records and screenshots. Generate a timestamped Evidence Pack.",
    },
    ...(ctx.caseId
      ? [
          {
            type: "actions" as const,
            actions: [{ kind: "link" as const, label: LABELS.openEvidence, href: `/cases/${ctx.caseId}/evidence` }],
          },
        ]
      : []),
  ];
}

function bChakshu(language: SupportedLanguage): StepBlock[] {
  return [
    {
      type: "note",
      tone: "info",
      text:
        language === "hi"
          ? "संदिग्ध फोन नंबर, SMS हेडर या फिशिंग लिंक को DoT के चक्षु पोर्टल पर रिपोर्ट करें।"
          : language === "kn"
            ? "ಶಂಕಿತ ಫೋನ್ ಸಂಖ್ಯೆ, SMS ಹೆಡರ್ ಅಥವಾ ಫಿಶಿಂಗ್ ಲಿಂಕ್ ಅನ್ನು DoT ಚಕ್ಷು ಪೋರ್ಟಲ್‌ನಲ್ಲಿ ವರದಿ ಮಾಡಿ."
            : "Report suspect phone numbers, SMS headers or phishing links to DoT's Chakshu portal.",
    },
    {
      type: "actions",
      actions: [
        { kind: "link", label: LABELS.reportChakshu, href: "https://sancharsaathi.gov.in/sfc/", external: true },
      ],
    },
  ];
}

function bLockdown(language: SupportedLanguage): StepBlock[] {
  return bulletsBlock(
    language,
    [
      "Freeze/hotlist affected debit & credit cards and disable international/online transactions in your bank app.",
      "Reset your UPI PIN, NetBanking password and email password from a clean device.",
      "Do not share OTPs, UPI PINs or passwords with anyone — no genuine bank ever asks for them.",
    ],
    [
      "प्रभावित डेबिट व क्रेडिट कार्ड होल्ड/हॉटलिस्ट करें और बैंक ऐप में इंटरनेशनल/ऑनलाइन लेन-देन बंद करें।",
      "स्वच्छ डिवाइस से UPI PIN, NetBanking पासवर्ड और ईमेल पासवर्ड बदलें।",
      "OTP, UPI PIN या पासवर्ड किसी से साझा न करें — कोई असली बैंक इन्हें नहीं मांगता।",
    ],
    [
      "ಬಾಧಿತ ಡೆಬಿಟ್ ಮತ್ತು ಕ್ರೆಡಿಟ್ ಕಾರ್ಡ್‌ಗಳನ್ನು ಹೋಲ್ಡ್/ಹಾಟ್‌ಲಿಸ್ಟ್ ಮಾಡಿ ಮತ್ತು ಬ್ಯಾಂಕ್ ಆ್ಯಪ್‌ನಲ್ಲಿ ಅಂತಾರಾಷ್ಟ್ರೀಯ/ಆನ್‌ಲೈನ್ ವಹಿವಾಟು ನಿಷ್ಕ್ರಿಯಗೊಳಿಸಿ.",
      "ಸ್ವಚ್ಛ ಸಾಧನದಿಂದ UPI PIN, NetBanking ಪಾಸ್‌ವರ್ಡ್ ಮತ್ತು ಇಮೇಲ್ ಪಾಸ್‌ವರ್ಡ್ ಬದಲಾಯಿಸಿ.",
      "OTP, UPI PIN ಅಥವಾ ಪಾಸ್‌ವರ್ಡ್ ಯಾರಿಗೂ ಹಂಚಿಕೊಳ್ಳಬೇಡಿ — ಯಾವುದೇ ನಿಜವಾದ ಬ್ಯಾಂಕ್ ಇವನ್ನು ಕೇಳುವುದಿಲ್ಲ.",
    ],
    L("Immediate account lockdown", "तत्काल खाता लॉकडाउन", "ತಕ್ಷಣ ಖಾತೆ ಲಾಕ್‌ಡೌನ್")
  );
}

function bRemoteAccess(language: SupportedLanguage): StepBlock[] {
  return bulletsBlock(
    language,
    [
      "Uninstall AnyDesk, TeamViewer, QuickSupport or any unfamiliar APK/side-loaded app immediately.",
      "Revoke Accessibility, SMS, Notification and Screen-Sharing permissions granted to unknown apps.",
      "Go offline briefly, then change bank/UPI/email passwords from a device you trust.",
    ],
    [
      "AnyDesk, TeamViewer, QuickSupport या कोई अनजान APK/साइड-लोडेड ऐप तुरंत अनइंस्टॉल करें।",
      "अनजान ऐप्स को दिए Accessibility, SMS, Notification और स्क्रीन-शेयरिंग अनुमतियाँ रद्द करें।",
      "थोड़ी देर ऑफ़लाइन रहें, फिर भरोसेमंद डिवाइस से बैंक/UPI/ईमेल पासवर्ड बदलें।",
    ],
    [
      "AnyDesk, TeamViewer, QuickSupport ಅಥವಾ ಯಾವುದೇ ಅಪರಿಚಿತ APK/ಸೈಡ್-ಲೋಡೆಡ್ ಆ್ಯಪ್ ಅನ್ನು ತಕ್ಷಣ ಅನ್‌ಇನ್‌ಸ್ಟಾಲ್ ಮಾಡಿ.",
      "ಅಪರಿಚಿತ ಆ್ಯಪ್‌ಗಳಿಗೆ ನೀಡಿದ Accessibility, SMS, Notification ಮತ್ತು ಸ್ಕ್ರೀನ್-ಶೇರಿಂಗ್ ಅನುಮತಿಗಳನ್ನು ರದ್ದುಮಾಡಿ.",
      "ಸ್ವಲ್ಪ ಸಮಯ ಆಫ್‌ಲೈನ್ ಆಗಿರಿ, ನಂತರ ನಂಬಿಕೆಯ ಸಾಧನದಿಂದ ಬ್ಯಾಂಕ್/UPI/ಇಮೇಲ್ ಪಾಸ್‌ವರ್ಡ್ ಬದಲಾಯಿಸಿ.",
    ],
    L("Remove remote-access & unfamiliar apps", "रिमोट-एक्सेस और अनजान ऐप हटाएं", "ರಿಮೋಟ್-ಆಕ್ಸೆಸ್ ಮತ್ತು ಅಪರಿಚಿತ ಆ್ಯಪ್ ತೆಗೆದುಹಾಕಿ")
  );
}

function bBlockSimBank(language: SupportedLanguage): StepBlock[] {
  return bulletsBlock(
    language,
    [
      "Ask your telecom operator to block the SIM and issue a duplicate only after a written complaint.",
      "Inform your bank that your phone/SIM may be compromised and request extra monitoring on the account.",
      "Enable transaction alerts on email so you keep seeing activity even if SMS is blocked.",
    ],
    [
      "अपने टेलीकॉम ऑपरेटर से SIM ब्लॉक करने को कहें और लिखित शिकायत के बाद ही डुप्लीकेट जारी कराएँ।",
      "बैंक को बताएं कि आपका फोन/SIM प्रभावित हो सकता है और खाते पर अतिरिक्त निगरानी माँगें।",
      "ईमेल पर लेन-देन अलर्ट चालू करें ताकि SMS ब्लॉक होने पर भी गतिविधि दिखे।",
    ],
    [
      "ನಿಮ್ಮ ಟೆಲಿಕಾಂ ಸಂಸ್ಥೆಯಿಂದ SIM ಬ್ಲಾಕ್ ಮಾಡಿಸಿ ಮತ್ತು ಲಿಖಿತ ದೂರಿನ ನಂತರವೇ ನಕಲು ಪಡೆಯಿರಿ.",
      "ನಿಮ್ಮ ಫೋನ್/SIM ರಾಜಿಯಾಗಿರಬಹುದು ಎಂದು ಬ್ಯಾಂಕಿಗೆ ತಿಳಿಸಿ ಮತ್ತು ಹೆಚ್ಚುವರಿ ಕಣ್ಗಾವಲು ಕೋರಿ.",
      "ಇಮೇಲ್‌ನಲ್ಲಿ ವಹಿವಾಟು ಎಚ್ಚರಿಕೆಗಳನ್ನು ಆನ್ ಮಾಡಿ, SMS ಬ್ಲಾಕ್ ಆದರೂ ಚಟುವಟಿಕೆ ಕಾಣುತ್ತದೆ.",
    ],
    L("Block SIM & notify bank / operator", "SIM ब्लॉक करें, बैंक/ऑपरेटर को सूचित करें", "SIM ಬ್ಲಾಕ್ ಮಾಡಿ, ಬ್ಯಾಂಕ್/ಸಂಸ್ಥೆಗೆ ತಿಳಿಸಿ")
  );
}

function bSecureAccounts(language: SupportedLanguage): StepBlock[] {
  return bulletsBlock(
    language,
    [
      "Confirm that the account, email and linked mobile number have been recovered — and that no recovery email/phone was changed.",
      "Change passwords, turn on two-factor authentication, and sign out of all active sessions on every device.",
      "Check registered email/phone and security settings for anything you did not set.",
    ],
    [
      "पुष्टि करें कि खाता, ईमेल और लिंक्ड मोबाइल नंबर आपके पास वापस हैं और कोई रिकवरी ईमेल/फोन बदला न गया हो।",
      "पासवर्ड बदलें, दो-चरणीय सत्यापन चालू करें और हर डिवाइस पर सभी सक्रिय सेशन से साइन आउट करें।",
      "पंजीकृत ईमेल/फोन और सुरक्षा सेटिंग्स जांचें कि कहीं आपके बिना कुछ सेट न हुआ हो।",
    ],
    [
      "ಖಾತೆ, ಇಮೇಲ್ ಮತ್ತು ಲಿಂಕ್ ಆದ ಮೊಬೈಲ್ ಸಂಖ್ಯೆ ನಿಮ್ಮ ವಶಕ್ಕೆ ಬಂದಿದೆ ಮತ್ತು ಯಾವುದೇ ರಿಕವರಿ ಇಮೇಲ್/ಫೋನ್ ಬದಲಾಗಿಲ್ಲ ಎಂದು ಖಚಿತಪಡಿಸಿ.",
      "ಪಾಸ್‌ವರ್ಡ್ ಬದಲಾಯಿಸಿ, ಎರಡು-ಹಂತದ ದೃಢೀಕರಣ ಆನ್ ಮಾಡಿ ಮತ್ತು ಎಲ್ಲಾ ಸಾಧನಗಳಲ್ಲಿ ಸಕ್ರಿಯ ಸೆಷನ್‌ಗಳಿಂದ ಸೈನ್ ಔಟ್ ಮಾಡಿ.",
      "ನೋಂದಾಯಿತ ಇಮೇಲ್/ಫೋನ್ ಮತ್ತು ಭದ್ರತಾ ಸೆಟ್ಟಿಂಗ್‌ಗಳನ್ನು ಪರಿಶೀಲಿಸಿ — ನೀವು ಮಾಡದ ಬದಲಾವಣೆಗಳಿದ್ದರೆ ಗಮನಿಸಿ.",
    ],
    L("Secure your accounts & enable 2FA", "खाते सुरक्षित करें और 2FA चालू करें", "ಖಾತೆಗಳನ್ನು ಸುರಕ್ಷಿತಗೊಳಿಸಿ ಮತ್ತು 2FA ಆನ್ ಮಾಡಿ")
  );
}

function bCreditCheck(language: SupportedLanguage): StepBlock[] {
  return bulletsBlock(
    language,
    [
      "Watch your credit report (CIBIL/Experian) and bank statements for loans or accounts you never opened.",
      "Consider placing a fraud alert / freeze on your credit report with the bureaus if misuse is suspected.",
      "Report any fraudulently opened account to the lender and to 1930 immediately.",
    ],
    [
      "अपनी क्रेडिट रिपोर्ट (CIBIL/Experian) और बैंक स्टेटमेंट देखें कि कोई ऐसा लोन/खाता न खुला हो जो आपने न खोला हो।",
      "गबन की आशंका हो तो ब्यूरो के साथ क्रेडिट रिपोर्ट पर फ्रॉड अलर्ट/फ्रीज़ पर विचार करें।",
      "धोखाधड़ी से खुले किसी भी खाते की शिकायत ऋणदाता और तुरंत 1930 पर करें।",
    ],
    [
      "ನೀವು ತೆರೆಯದ ಸಾಲಗಳು ಅಥವಾ ಖಾತೆಗಳಿಗಾಗಿ ನಿಮ್ಮ ಕ್ರೆಡಿಟ್ ವರದಿ (CIBIL/Experian) ಮತ್ತು ಬ್ಯಾಂಕ್ ಹೇಳಿಕೆಗಳನ್ನು ಗಮನಿಸಿ.",
      "ದುರುಪಯೋಗದ ಶಂಕೆ ಇದ್ದರೆ ಬ್ಯೂರೋಗಳೊಂದಿಗೆ ಕ್ರೆಡಿಟ್ ವರದಿಯಲ್ಲಿ ವಂಚನೆ ಎಚ್ಚರಿಕೆ/ಫ್ರೀಜ್ ಇಡುವುದನ್ನು ಪರಿಗಣಿಸಿ.",
      "ವಂಚನೆಯಿಂದ ತೆರೆದ ಯಾವುದೇ ಖಾತೆಯನ್ನು ಸಾಲದಾತ ಮತ್ತು ತಕ್ಷಣ 1930 ಗೆ ವರದಿ ಮಾಡಿ.",
    ],
    L("Check credit report & freeze if needed", "क्रेडिट रिपोर्ट जांचें, ज़रूरत पर फ्रीज़ करें", "ಕ್ರೆಡಿಟ್ ವರದಿ ಪರಿಶೀಲಿಸಿ, ಅಗತ್ಯವಿದ್ದರೆ ಫ್ರೀಜ್ ಮಾಡಿ")
  );
}

function bDoNotPay(language: SupportedLanguage): StepBlock[] {
  return [
    {
      type: "note",
      tone: "warning",
      text:
        language === "hi"
          ? "किसी भी धमकी या जबरन वसूली में तुरंत भुगतान न करें — भुगतान अक्सर मांग बढ़ाता है। सबूत सुरक्षित रखें और रिपोर्ट करें।"
          : language === "kn"
            ? "ಯಾವುದೇ ಬೆದರಿಕೆ ಅಥವಾ ಸುಲಿಗೆಯಲ್ಲಿ ತಕ್ಷಣ ಹಣ ಪಾವತಿಸಬೇಡಿ — ಪಾವತಿ ಹೆಚ್ಚಾಗಿ ಬೇಡಿಕೆಯನ್ನು ಹೆಚ್ಚಿಸುತ್ತದೆ. ಸಾಕ್ಷ್ಯ ಉಳಿಸಿ ಮತ್ತು ವರದಿ ಮಾಡಿ."
            : "Do not pay under threat or extortion — paying usually increases the demands. Preserve evidence and report instead.",
    },
    ...bulletsBlock(
      language,
      [
        "Save and screenshot every message, image, call recording and payment demand without replying.",
        "Do not delete the threatening chat; it is important evidence for the police.",
        "Tell someone you trust and, if you are in danger, call 112 or the local police.",
      ],
      [
        "हर संदेश, तस्वीर, कॉल रिकॉर्डिंग और भुगतान मांग को जवाब दिए बिना सुरक्षित और स्क्रीनशॉट करें।",
        "धमकी वाली चैट डिलीट न करें; यह पुलिस के लिए महत्वपूर्ण सबूत है।",
        "किसी भरोसेमंद व्यक्ति को बताएं और खतरे में हों तो 112 या स्थानीय पुलिस को कॉल करें।",
      ],
      [
        "ಪ್ರತಿ ಸಂದೇಶ, ಚಿತ್ರ, ಕರೆ ರೆಕಾರ್ಡಿಂಗ್ ಮತ್ತು ಹಣದ ಬೇಡಿಕೆಯನ್ನು ಉತ್ತರಿಸದೆ ಉಳಿಸಿ ಮತ್ತು ಸ್ಕ್ರೀನ್‌ಶಾಟ್ ಮಾಡಿ.",
        "ಬೆದರಿಕೆಯ ಚಾಟ್ ಅನ್ನು ಅಳಿಸಬೇಡಿ; ಅದು ಪೊಲೀಸರಿಗೆ ಪ್ರಮುಖ ಸಾಕ್ಷ್ಯ.",
        "ನಂಬಿಕೆಯ ವ್ಯಕ್ತಿಗೆ ತಿಳಿಸಿ ಮತ್ತು ಅಪಾಯದಲ್ಲಿದ್ದರೆ 112 ಅಥವಾ ಸ್ಥಳೀಯ ಪೊಲೀಸರಿಗೆ ಕರೆ ಮಾಡಿ.",
      ]
    ),
  ];
}

function bPlatformReport(language: SupportedLanguage): StepBlock[] {
  return bulletsBlock(
    language,
    [
      "Use the platform's in-app 'Report' option and block the account that is targeting you.",
      "If explicit images are involved, report to the platform's safety team and preserve the report reference.",
      "Do not send more photos, money or personal documents to the account.",
    ],
    [
      "प्लेटफ़ॉर्म के इन-ऐप 'Report' विकल्प का उपयोग करें और निशाना बनाने वाले खाते को ब्लॉक करें।",
      "यदि आपत्तिजनक तस्वीरें शामिल हैं, तो प्लेटफ़ॉर्म की सेफ़्टी टीम को रिपोर्ट करें और संदर्भ सुरक्षित रखें।",
      "उस खाते को और फ़ोटो, पैसे या व्यक्तिगत दस्तावेज़ न भेजें।",
    ],
    [
      "ವೇದಿಕೆಯ ಇನ್-ಆ್ಯಪ್ 'Report' ಆಯ್ಕೆಯನ್ನು ಬಳಸಿ ಮತ್ತು ಕಿರುಕುಳ ನೀಡುವ ಖಾತೆಯನ್ನು ಬ್ಲಾಕ್ ಮಾಡಿ.",
      "ಅಶ್ಲೀಲ ಚಿತ್ರಗಳು ಸೇರಿದ್ದರೆ ವೇದಿಕೆಯ ಸುರಕ್ಷತಾ ತಂಡಕ್ಕೆ ವರದಿ ಮಾಡಿ ಮತ್ತು ಉಲ್ಲೇಖವನ್ನು ಉಳಿಸಿ.",
      "ಆ ಖಾತೆಗೆ ಇನ್ನಷ್ಟು ಫೋಟೋ, ಹಣ ಅಥವಾ ವೈಯಕ್ತಿಕ ದಾಖಲೆಗಳನ್ನು ಕಳುಹಿಸಬೇಡಿ.",
    ],
    L("Report the account to the platform", "प्लेटफ़ॉर्म पर खाते की रिपोर्ट करें", "ವೇದಿಕೆಯಲ್ಲಿ ಖಾತೆಯನ್ನು ವರದಿ ಮಾಡಿ")
  );
}

// ---------------------------------------------------------------------------
// Evidence section factories
// ---------------------------------------------------------------------------

function fieldDetailsSection(
  fields: IncidentField[],
  heading: LocalizedText
): IncidentEvidenceSection {
  return {
    key: "details",
    heading,
    build: (ctx) => [
      {
        type: "kv",
        items: fields.map((f) => ({
          label: f.label,
          value: ans(ctx, f.name) || "—",
          mono: f.name.toLowerCase().includes("upi") || f.name.toLowerCase().includes("account") || f.name.toLowerCase().includes("utr"),
        })),
      },
    ],
  };
}

function suspectSection(heading: LocalizedText): IncidentEvidenceSection {
  return {
    key: "identifiers",
    heading,
    build: (ctx) => [{ type: "pre", text: buildSuspectSummary(ctx) }],
  };
}

function contentSection(heading: LocalizedText): IncidentEvidenceSection {
  return {
    key: "content",
    heading,
    build: (ctx) => [
      {
        type: "pre",
        text: ctx.rawSourceText.trim() || "No raw message text recorded.",
      },
    ],
  };
}

function timelineSection(heading: LocalizedText): IncidentEvidenceSection {
  return {
    key: "timeline",
    heading,
    build: (ctx) => {
      const items: string[] = [];
      items.push(
        `${formatWhen(ctx.paidAtIso)} IST: Incident reported as occurring.`
      );
      if (ctx.createdAtIso) {
        items.push(
          `${formatWhen(ctx.createdAtIso)} IST: Golden Hour case opened in Satark Saathi.`
        );
      }
      for (const s of ctx.steps ?? []) {
        const stamp =
          s.done && s.doneAt ? `${formatWhen(s.doneAt)} IST` : "Pending";
        items.push(`${stamp}: ${s.title}`);
      }
      return [{ type: "list", items }];
    },
  };
}

function complaintSection(heading: LocalizedText): IncidentEvidenceSection {
  return {
    key: "complaint",
    heading,
    build: (ctx, language) => {
      const cfg = getIncidentConfig(ctx.incidentType);
      const scripts = buildScriptSet(cfg, ctx);
      const blocks: EvidenceBlock[] = [
        { type: "paragraph", text: "Complaint summary (localized):" },
        { type: "pre", text: pick(scripts.incident, language) },
      ];
      if (language !== "en") {
        blocks.push({ type: "paragraph", text: "Official English copy:" });
        blocks.push({ type: "pre", text: scripts.incident.en });
      }
      return blocks;
    },
  };
}

function bankSection(heading: LocalizedText): IncidentEvidenceSection {
  return {
    key: "bank",
    heading,
    build: (ctx) => {
      const cfg = getIncidentConfig(ctx.incidentType);
      const scripts = buildScriptSet(cfg, ctx);
      return [{ type: "pre", text: scripts.bank.en }];
    },
  };
}

// ---------------------------------------------------------------------------
// Extraction builder
// ---------------------------------------------------------------------------

function makeExtraction(
  type: IncidentType,
  prompt: string,
  fieldNames: string[]
): ExtractionConfig {
  const shape: z.ZodRawShape = {};
  const properties: Record<string, unknown> = {};
  for (const name of fieldNames) {
    shape[name] = z.string().default("");
    properties[name] = { type: "string" };
  }
  shape.extracted_text = z.string().default("");
  properties.extracted_text = { type: "string" };

  return {
    prompt,
    schema: z.object(shape),
    jsonSchema: {
      name: `satark_saathi_${type}_extraction`,
      strict: true,
      schema: {
        type: "object",
        additionalProperties: false,
        properties,
        required: [...fieldNames, "extracted_text"],
      },
    },
  };
}

// ---------------------------------------------------------------------------
// Per-type configuration
// ---------------------------------------------------------------------------

const moneyLostFields: IncidentField[] = [
  {
    name: "amount",
    type: "number",
    required: true,
    label: L("Amount lost (INR)", "खोई गई राशि (INR)", "ಕಳೆದುಹೋದ ಮೊತ್ತ (INR)"),
    help: L("Numbers only, e.g. 45000", "केवल संख्याएँ, जैसे 45000", "ಸಂಖ್ಯೆಗಳು ಮಾತ್ರ, ಉದಾ. 45000"),
    placeholder: L("45000", "45000", "45000"),
  },
  { name: "utr", type: "text", required: false, label: L("UTR / UPI Ref / Txn ID", "UTR / UPI रेफ / ट्रांजैक्शन आईडी", "UTR / UPI ರೆಫ್ / ವಹಿವಾಟು ಐಡಿ") },
  {
    name: "paymentMethod",
    type: "select",
    required: false,
    label: L("Payment method", "भुगतान का तरीका", "ಪಾವತಿ ವಿಧಾನ"),
    options: ["UPI", "IMPS", "NEFT", "RTGS", "Debit Card", "Credit Card", "NetBanking", "Wallet", "Other"].map(
      (m) => ({ value: m, label: L(m, m, m) })
    ),
  },
  { name: "bankName", type: "text", required: true, label: L("Your bank name", "आपके बैंक का नाम", "ನಿಮ್ಮ ಬ್ಯಾಂಕಿನ ಹೆಸರು"), placeholder: L("HDFC Bank / SBI / ICICI", "HDFC Bank / SBI / ICICI", "HDFC Bank / SBI / ICICI") },
  { name: "receiverName", type: "text", required: false, label: L("Receiver / beneficiary name", "प्राप्तकर्ता का नाम", "ಸ್ವೀಕರಿಸುವವರ ಹೆಸರು") },
  { name: "receiverUpi", type: "text", required: false, label: L("Receiver UPI ID", "प्राप्तकर्ता UPI आईडी", "ಸ್ವೀಕರಿಸುವವರ UPI ಐಡಿ"), placeholder: L("fraudster@okicici", "fraudster@okicici", "fraudster@okicici") },
  { name: "receiverAccount", type: "text", required: false, label: L("Receiver account number (if IMPS/NEFT)", "प्राप्तकर्ता खाता संख्या (IMPS/NEFT हो तो)", "ಸ್ವೀಕರಿಸುವವರ ಖಾತೆ ಸಂಖ್ಯೆ (IMPS/NEFT ಆದರೆ)") },
  { name: "scammerContact", type: "text", required: false, label: L("Scammer phone / contact", "ठग का फोन / संपर्क", "ವಂಚಕರ ಫೋನ್ / ಸಂಪರ್ಕ"), placeholder: L("+91 9xxxxxxxxx", "+91 9xxxxxxxxx", "+91 9xxxxxxxxx") },
  { name: "incidentSummary", type: "textarea", required: false, label: L("Short incident description", "संक्षिप्त घटना विवरण", "ಸಂಕ್ಷಿಪ್ತ ಘಟನೆ ವಿವರಣೆ"), help: L("How were you induced to pay?", "आपको भुगतान के लिए कैसे प्रेरित किया गया?", "ಪಾವತಿಸಲು ನಿಮ್ಮನ್ನು ಹೇಗೆ ಪ್ರೇರೇಪಿಸಿದರು?") },
];

const sharedOtpFields: IncidentField[] = [
  { name: "scammerContact", type: "text", required: true, label: L("Scammer phone / number that called", "ठग का फोन / जिस नंबर से कॉल आया", "ವಂಚಕರ ಫೋನ್ / ಕರೆ ಮಾಡಿದ ಸಂಖ್ಯೆ"), placeholder: L("+91 9xxxxxxxxx", "+91 9xxxxxxxxx", "+91 9xxxxxxxxx") },
  { name: "otpSharedWith", type: "text", required: false, label: L("Who did you share the OTP / PIN with?", "आपने OTP / PIN किसके साथ साझा किया?", "OTP / PIN ಅನ್ನು ಯಾರಿಗೆ ಹಂಚಿಕೊಂಡಿರಿ?") },
  { name: "amount", type: "number", required: false, label: L("Amount debited (if any)", "डेबिट राशि (यदि कोई)", "ಡೆಬಿಟ್ ಆದ ಮೊತ್ತ (ಇದ್ದರೆ)") },
  { name: "utr", type: "text", required: false, label: L("UTR / Txn ID (if any)", "UTR / ट्रांजैक्शन आईडी (यदि कोई)", "UTR / ವಹಿವಾಟು ಐಡಿ (ಇದ್ದರೆ)") },
  { name: "bankName", type: "text", required: false, label: L("Your bank name", "आपके बैंक का नाम", "ನಿಮ್ಮ ಬ್ಯಾಂಕಿನ ಹೆಸರು") },
  {
    name: "sharedOn",
    type: "select",
    required: false,
    label: L("Where did you share it?", "आपने कहाँ साझा किया?", "ಎಲ್ಲಿ ಹಂಚಿಕೊಂಡಿರಿ?"),
    options: [
      { value: "call", label: L("Phone call", "फोन कॉल", "ಫೋನ್ ಕರೆ") },
      { value: "sms", label: L("SMS", "SMS", "SMS") },
      { value: "whatsapp", label: L("WhatsApp", "WhatsApp", "WhatsApp") },
      { value: "app", label: L("App / website", "ऐप / वेबसाइट", "ಆ್ಯಪ್ / ವೆಬ್‌ಸೈಟ್") },
      { value: "other", label: L("Other", "अन्य", "ಇತರೆ") },
    ],
  },
  { name: "incidentSummary", type: "textarea", required: false, label: L("Short incident description", "संक्षिप्त घटना विवरण", "ಸಂಕ್ಷಿಪ್ತ ಘಟನೆ ವಿವರಣೆ") },
];

const fakeAppFields: IncidentField[] = [
  { name: "appName", type: "text", required: true, label: L("Fake / suspicious app name", "फर्जी / संदिग्ध ऐप का नाम", "ನಕಲಿ / ಅನುಮಾನಾಸ್ಪದ ಆ್ಯಪ್ ಹೆಸರು") },
  { name: "appSource", type: "text", required: false, label: L("Where did you download it?", "आपने इसे कहाँ से डाउनलोड किया?", "ಎಲ್ಲಿಂದ ಡೌನ್‌ಲೋಡ್ ಮಾಡಿದಿರಿ?"), placeholder: L("APK link / WhatsApp file / website", "APK लिंक / WhatsApp फ़ाइल / वेबसाइट", "APK ಲಿಂಕ್ / WhatsApp ಫೈಲ್ / ವೆಬ್‌ಸೈಟ್") },
  { name: "permissionsGranted", type: "textarea", required: false, label: L("Permissions you granted", "आपने कौन-कौन सी अनुमतियाँ दीं", "ನೀವು ನೀಡಿದ ಅನುಮತಿಗಳು"), help: L("e.g. SMS, Contacts, Accessibility, Screen share", "जैसे SMS, Contacts, Accessibility, स्क्रीन शेयर", "ಉದಾ. SMS, Contacts, Accessibility, ಸ್ಕ್ರೀನ್ ಶೇರ್") },
  { name: "amount", type: "number", required: false, label: L("Amount lost / demanded (INR)", "खोई / मांगी गई राशि (INR)", "ಕಳೆದುಹೋದ / ಬೇಡಿಕೆಯ ಮೊತ್ತ (INR)") },
  { name: "utr", type: "text", required: false, label: L("UTR / Txn ID (if any)", "UTR / ट्रांजैक्शन आईडी (यदि कोई)", "UTR / ವಹಿವಾಟು ಐಡಿ (ಇದ್ದರೆ)") },
  { name: "scammerContact", type: "text", required: false, label: L("Scammer phone / contact", "ठग का फोन / संपर्क", "ವಂಚಕರ ಫೋನ್ / ಸಂಪರ್ಕ") },
  { name: "incidentSummary", type: "textarea", required: false, label: L("Short incident description", "संक्षिप्त घटना विवरण", "ಸಂಕ್ಷಿಪ್ತ ಘಟನೆ ವಿವರಣೆ") },
];

const sharedDocumentsFields: IncidentField[] = [
  { name: "docTypes", type: "textarea", required: true, label: L("Which documents / data did you share?", "आपने कौन-कौन से दस्तावेज़ / डेटा साझा किए?", "ನೀವು ಯಾವ ದಾಖಲೆಗಳನ್ನು / ಡೇಟಾವನ್ನು ಹಂಚಿಕೊಂಡಿರಿ?"), help: L("e.g. Aadhaar, PAN, bank passbook, selfie, OTP", "जैसे आधार, PAN, बैंक पासबुक, सेल्फ़ी, OTP", "ಉದಾ. ಆಧಾರ್, PAN, ಬ್ಯಾಂಕ್ ಪಾಸ್‌ಬುಕ್, ಸೆಲ್ಫಿ, OTP") },
  { name: "sharedWith", type: "text", required: false, label: L("Who / which app did you share it with?", "किसको / किस ऐप को साझा किया?", "ಯಾರಿಗೆ / ಯಾವ ಆ್ಯಪ್‌ಗೆ ಹಂಚಿಕೊಂಡಿರಿ?") },
  { name: "scammerContact", type: "text", required: false, label: L("Scammer phone / contact", "ठग का फोन / संपर्क", "ವಂಚಕರ ಫೋನ್ / ಸಂಪರ್ಕ") },
  { name: "riskNotes", type: "textarea", required: false, label: L("How might the data be misused?", "डेटा का दुरुपयोग कैसे हो सकता है?", "ಡೇಟಾ ಹೇಗೆ ದುರುಪಯೋಗವಾಗಬಹುದು?"), help: L("e.g. loans in your name, SIM swap, blackmail", "जैसे आपके नाम पर लोन, SIM स्वैप, ब्लैकमेल", "ಉದಾ. ನಿಮ್ಮ ಹೆಸರಿನಲ್ಲಿ ಸಾಲ, SIM ಸ್ವಾಪ್, ಬ್ಲಾಕ್‌ಮೇಲ್") },
  { name: "incidentSummary", type: "textarea", required: false, label: L("Short incident description", "संक्षिप्त घटना विवरण", "ಸಂಕ್ಷಿಪ್ತ ಘಟನೆ ವಿವರಣೆ") },
];

const accountHackedFields: IncidentField[] = [
  {
    name: "accountType",
    type: "select",
    required: true,
    label: L("Type of account hacked", "हैक हुए खाते का प्रकार", "ಹ್ಯಾಕ್ ಆದ ಖಾತೆಯ ಪ್ರಕಾರ"),
    options: [
      { value: "email", label: L("Email", "ईमेल", "ಇಮೇಲ್") },
      { value: "social", label: L("Social media", "सोशल मीडिया", "ಸೋಶಿಯಲ್ ಮೀಡಿಯಾ") },
      { value: "bank", label: L("Bank / UPI", "बैंक / UPI", "ಬ್ಯಾಂಕ್ / UPI") },
      { value: "other", label: L("Other", "अन्य", "ಇತರೆ") },
    ],
  },
  { name: "accountIdentifier", type: "text", required: true, label: L("Account email / handle / number", "खाता ईमेल / हैंडल / नंबर", "ಖಾತೆ ಇಮೇಲ್ / ಹ್ಯಾಂಡಲ್ / ಸಂಖ್ಯೆ") },
  { name: "unauthorizedActions", type: "textarea", required: false, label: L("What did the attacker change or do?", "हमलावर ने क्या बदला या किया?", "ದಾಳಿಕೋರರು ಏನು ಬದಲಾಯಿಸಿದರು ಅಥವಾ ಮಾಡಿದರು?"), help: L("e.g. password changed, emails deleted, transactions", "जैसे पासवर्ड बदला, ईमेल हटाए, लेन-देन", "ಉದಾ. ಪಾಸ್‌ವರ್ಡ್ ಬದಲು, ಇಮೇಲ್ ಅಳಿಸಲಾಗಿದೆ, ವಹಿವಾಟು") },
  { name: "bankName", type: "text", required: false, label: L("Linked bank name (if any)", "लिंक्ड बैंक का नाम (यदि कोई)", "ಲಿಂಕ್ ಆದ ಬ್ಯಾಂಕ್ ಹೆಸರು (ಇದ್ದರೆ)") },
  { name: "amount", type: "number", required: false, label: L("Unauthorized amount (INR)", "अनधिकृत राशि (INR)", "ಅನಧಿಕೃತ ಮೊತ್ತ (INR)") },
  { name: "utr", type: "text", required: false, label: L("UTR / Txn ID (if any)", "UTR / ट्रांजैक्शन आईडी (यदि कोई)", "UTR / ವಹಿವಾಟು ಐಡಿ (ಇದ್ದರೆ)") },
  { name: "scammerContact", type: "text", required: false, label: L("Suspected attacker contact", "संदिग्ध हमलावर का संपर्क", "ಶಂಕಿತ ದಾಳಿಕೋರರ ಸಂಪರ್ಕ") },
  { name: "incidentSummary", type: "textarea", required: false, label: L("Short incident description", "संक्षिप्त घटना विवरण", "ಸಂಕ್ಷಿಪ್ತ ಘಟನೆ ವಿವರಣೆ") },
];

const threatsExtortionFields: IncidentField[] = [
  {
    name: "threatType",
    type: "select",
    required: true,
    label: L("Type of threat", "धमकी का प्रकार", "ಬೆದರಿಕೆಯ ಪ್ರಕಾರ"),
    options: [
      { value: "sextortion", label: L("Sextortion / intimate images", "सेक्स्टॉर्शन / निजी तस्वीरें", "ಸೆಕ್ಸ್ಟಾರ್ಷನ್ / ಖಾಸಗಿ ಚಿತ್ರಗಳು") },
      { value: "digital_arrest", label: L("Fake digital arrest / police", "फर्जी डिजिटल अरेस्ट / पुलिस", "ನಕಲಿ ಡಿಜಿಟಲ್ ಅರೆಸ್ಟ್ / ಪೊಲೀಸ್") },
      { value: "blackmail", label: L("Blackmail / data threat", "ब्लैकमेल / डेटा धमकी", "ಬ್ಲಾಕ್‌ಮೇಲ್ / ಡೇಟಾ ಬೆದರಿಕೆ") },
      { value: "loan_recovery", label: L("Loan-app recovery threat", "लोन-ऐप वसूली धमकी", "ಸಾಲ-ಆ್ಯಪ್ ವಸೂಲಿ ಬೆದರಿಕೆ") },
      { value: "other", label: L("Other", "अन्य", "ಇತರೆ") },
    ],
  },
  { name: "scammerContact", type: "text", required: false, label: L("Scammer phone / handle / channel", "ठग का फोन / हैंडल / चैनल", "ವಂಚಕರ ಫೋನ್ / ಹ್ಯಾಂಡಲ್ / ಚಾನೆಲ್") },
  { name: "amountDemanded", type: "number", required: false, label: L("Amount demanded (INR)", "मांगी गई राशि (INR)", "ಬೇಡಿಕೆಯ ಮೊತ್ತ (INR)") },
  { name: "amountPaid", type: "number", required: false, label: L("Amount already paid (INR)", "पहले ही भुगतान राशि (INR)", "ಈಗಾಗಲೇ ಪಾವತಿಸಿದ ಮೊತ್ತ (INR)") },
  { name: "incidentSummary", type: "textarea", required: false, label: L("Short incident description", "संक्षिप्त घटना विवरण", "ಸಂಕ್ಷಿಪ್ತ ಘಟನೆ ವಿವರಣೆ"), help: L("What are they threatening, and since when?", "वे क्या धमका रहे हैं और कब से?", "ಅವರು ಏನು ಬೆದರಿಸುತ್ತಿದ್ದಾರೆ ಮತ್ತು ಯಾವಾಗಿನಿಂದ?") },
  { name: "evidenceDetails", type: "textarea", required: false, label: L("Evidence you have saved", "आपने जो सबूत सहेजे हैं", "ನೀವು ಉಳಿಸಿದ ಸಾಕ್ಷ್ಯ"), help: L("e.g. screenshots, chat export, call recordings", "जैसे स्क्रीनशॉट, चैट एक्सपोर्ट, कॉल रिकॉर्डिंग", "ಉದಾ. ಸ್ಕ್ರೀನ್‌ಶಾಟ್, ಚಾಟ್ ಎಕ್ಸ್‌ಪೋರ್ಟ್, ಕರೆ ರೆಕಾರ್ಡಿಂಗ್") },
];

function makeMoneyLostConfig(): IncidentTypeConfig {
  const fields = moneyLostFields;
  const cfg: IncidentTypeConfig = {
    type: "money_lost",
    label: L("Money lost to a scammer", "ठग को पैसे गए", "ವಂಚಕರಿಗೆ ಹಣ ನಷ್ಟ"),
    description: L("You transferred money to a fraudster via UPI, bank transfer or card.", "आपने UPI, बैंक ट्रांसफर या कार्ड से ठग को पैसे भेजे हैं।", "ನೀವು UPI, ಬ್ಯಾಂಕ್ ವರ್ಗಾವಣೆ ಅಥವಾ ಕಾರ್ಡ್ ಮೂಲಕ ವಂಚಕರಿಗೆ ಹಣ ಕಳುಹಿಸಿದ್ದೀರಿ."),
    headlineField: "amount",
    fields,
    identifierKinds: ["upi", "account", "phone", "domain"],
    extraction: makeExtraction(
      "money_lost",
      `You extract transaction fields from Indian payment screenshots (GPay, PhonePe, Paytm, BHIM), bank SMS alerts and netbanking receipts. Fields: amount (numbers only), utr (12-digit UPI Reference / UTR / RRN / IMPS / NEFT id), paymentMethod (one of UPI, IMPS, NEFT, RTGS, Debit Card, Credit Card, NetBanking, Wallet, Other), bankName (victim bank), receiverName, receiverUpi, receiverAccount, scammerContact (phone/WhatsApp of the fraudster if shown), incidentSummary (one or two sentences). Leave unknown fields as empty string "". In extracted_text transcribe visible text (or copy SMS text if text-only).`,
      fields.map((f) => f.name)
    ),
    steps: [],
    evidenceSections: [],
    escalation: (ctx, lang) => bEscalation(ctx, cfg, lang),
    disclaimer: L(
      "This pack summarises what you provided to help you file a complaint on 1930, cybercrime.gov.in or with your bank. It is not a legal document, forensic report or FIR, and does not guarantee recovery of funds.",
      "यह पैक आपके द्वारा दी गई जानकारी का सारांश है ताकि आप 1930, cybercrime.gov.in या बैंक में शिकायत दर्ज कर सकें। यह कानूनी दस्तावेज़, फॉरेंसिक रिपोर्ट या FIR नहीं है और राशि वापसी की गारंटी नहीं देता।",
      "ಈ ಪ್ಯಾಕ್ ನೀವು ನೀಡಿದ ಮಾಹಿತಿಯ ಸಾರಾಂಶವಾಗಿದ್ದು 1930, cybercrime.gov.in ಅಥವಾ ಬ್ಯಾಂಕ್‌ನಲ್ಲಿ ದೂರು ಸಲ್ಲಿಸಲು ಸಹಾಯ ಮಾಡುತ್ತದೆ. ಇದು ಕಾನೂನು ದಾಖಲೆ, ಫೊರೆನ್ಸಿಕ್ ವರದಿ ಅಥವಾ FIR ಅಲ್ಲ ಮತ್ತು ಹಣ ಮರುಪಡೆಯುವಿಕೆಗೆ ಖಾತರಿ ನೀಡುವುದಿಲ್ಲ."
    ),
  };
  cfg.steps = [
    { stepKey: "call_1930", title: L("Call National Cybercrime Helpline 1930 & read your script", "1930 हेल्पलाइन पर कॉल करें और स्क्रिप्ट पढ़ें", "1930 ಸಹಾಯವಾಣಿಗೆ ಕರೆ ಮಾಡಿ ಮತ್ತು ಸ್ಕ್ರಿಪ್ಟ್ ಓದಿ"), build: (ctx, lang) => b1930(ctx, cfg, lang) },
    { stepKey: "bank_dispute", title: L("Send freeze/hold & dispute request to your bank", "बैंक को फंड होल्ड और विवाद अनुरोध भेजें", "ಬ್ಯಾಂಕಿಗೆ ಹೋಲ್ಡ್ ಮತ್ತು ವಿವಾದ ವಿನಂತಿ ಕಳುಹಿಸಿ"), build: (ctx, lang) => bBank(ctx, cfg, lang) },
    { stepKey: "block_credentials", title: L("Lock down cards, UPI and passwords", "कार्ड, UPI और पासवर्ड लॉक करें", "ಕಾರ್ಡ್, UPI ಮತ್ತು ಪಾಸ್‌ವರ್ಡ್ ಲಾಕ್ ಮಾಡಿ"), build: (_ctx, lang) => bLockdown(lang) },
    { stepKey: "cybercrime_portal", title: L("File complaint on cybercrime.gov.in", "cybercrime.gov.in पर शिकायत दर्ज करें", "cybercrime.gov.in ನಲ್ಲಿ ದೂರು ಸಲ್ಲಿಸಿ"), build: (ctx, lang) => bCybercrime(ctx, cfg, lang) },
    { stepKey: "preserve_evidence", title: L("Preserve evidence & download your evidence pack", "साक्ष्य सुरक्षित रखें और एविडेंस पैक डाउनलोड करें", "ಸಾಕ್ಷ್ಯ ಉಳಿಸಿ ಮತ್ತು ಸಾಕ್ಷ್ಯ ಪ್ಯಾಕ್ ಡೌನ್‌ಲೋಡ್ ಮಾಡಿ"), build: (ctx, lang) => bPreserve(ctx, lang) },
    { stepKey: "chakshu_report", title: L("Optional: report suspect number/link on Chakshu", "वैकल्पिक: चक्षु पर संदिग्ध नंबर/लिंक रिपोर्ट करें", "ಐಚ್ಛಿಕ: ಚಕ್ಷು ನಲ್ಲಿ ಸಂಖ್ಯೆ/ಲಿಂಕ್ ವರದಿ ಮಾಡಿ"), build: (_ctx, lang) => bChakshu(lang) },
  ];
  cfg.evidenceSections = [
    fieldDetailsSection(fields, L("Transaction details", "लेन-देन विवरण", "ವಹಿವಾಟಿನ ವಿವರಗಳು")),
    suspectSection(L("Suspect identifiers", "संदिग्ध पहचानकर्ता", "ಶಂಕಿತ ಗುರುತುಗಳು")),
    contentSection(L("Scam content & alert text", "स्कैम सामग्री और अलर्ट टेक्स्ट", "ವಂಚನೆ ವಿಷಯ ಮತ್ತು ಎಚ್ಚರಿಕೆ ಪಠ್ಯ")),
    timelineSection(L("Incident & response timeline", "घटना और प्रतिक्रिया समयरेखा", "ಘಟನೆ ಮತ್ತು ಪ್ರತಿಕ್ರಿಯೆ ಸಮಯರೇಖೆ")),
    complaintSection(L("Complaint summary (cybercrime.gov.in / bank dispute)", "शिकायत सारांश (cybercrime.gov.in / बैंक विवाद)", "ದೂರಿನ ಸಾರಾಂಶ (cybercrime.gov.in / ಬ್ಯಾಂಕ್ ವಿವಾದ)")),
    bankSection(L("Bank hold & dispute request", "बैंक फंड होल्ड और विवाद अनुरोध", "ಬ್ಯಾಂಕ್ ಹೋಲ್ಡ್ ಮತ್ತು ವಿವಾದ ವಿನಂತಿ")),
  ];
  return cfg;
}

function makeSharedOtpConfig(): IncidentTypeConfig {
  const fields = sharedOtpFields;
  const cfg: IncidentTypeConfig = {
    type: "shared_otp",
    label: L("Shared an OTP / UPI PIN", "OTP / UPI PIN साझा किया", "OTP / UPI PIN ಹಂಚಿಕೊಂಡಿದ್ದೀರಿ"),
    description: L("You shared an OTP, UPI PIN, CVV or password with a fraudster.", "आपने किसी ठग के साथ OTP, UPI PIN, CVV या पासवर्ड साझा किया है।", "ನೀವು ವಂಚಕರೊಂದಿಗೆ OTP, UPI PIN, CVV ಅಥವಾ ಪಾಸ್‌ವರ್ಡ್ ಹಂಚಿಕೊಂಡಿದ್ದೀರಿ."),
    headlineField: "amount",
    fields,
    identifierKinds: ["phone", "upi", "domain"],
    extraction: makeExtraction(
      "shared_otp",
      `You extract details from Indian fraud messages/calls where a victim shared an OTP or UPI PIN. Fields: scammerContact (phone/WhatsApp that called or messaged), otpSharedWith (bank/app/person the victim shared with), amount (numbers only if money was debited, else ""), utr (transaction id if present), bankName (victim bank), sharedOn (call|sms|whatsapp|app|other), incidentSummary. Leave unknown fields as empty string "". In extracted_text transcribe visible text.`,
      fields.map((f) => f.name)
    ),
    steps: [],
    evidenceSections: [],
    escalation: (ctx, lang) => bEscalation(ctx, cfg, lang),
    disclaimer: L(
      "This pack summarises what you provided to help you report the incident on 1930, cybercrime.gov.in or with your bank. It is not a legal document, forensic report or FIR, and does not guarantee that funds or account access will be recovered.",
      "यह पैक आपकी दी गई जानकारी का सारांश है ताकि आप 1930, cybercrime.gov.in या बैंक में घटना दर्ज करा सकें। यह कानूनी दस्तावेज़, फॉरेंसिक रिपोर्ट या FIR नहीं है और राशि या खाता पहुँच वापसी की गारंटी नहीं देता।",
      "ಈ ಪ್ಯಾಕ್ ನೀವು ನೀಡಿದ ಮಾಹಿತಿಯ ಸಾರಾಂಶವಾಗಿದ್ದು 1930, cybercrime.gov.in ಅಥವಾ ಬ್ಯಾಂಕ್‌ನಲ್ಲಿ ಘಟನೆಯನ್ನು ವರದಿ ಮಾಡಲು ಸಹಾಯ ಮಾಡುತ್ತದೆ. ಇದು ಕಾನೂನು ದಾಖಲೆ, ಫೊರೆನ್ಸಿಕ್ ವರದಿ ಅಥವಾ FIR ಅಲ್ಲ ಮತ್ತು ಹಣ ಅಥವಾ ಖಾತೆ ಪ್ರವೇಶ ಮರುಪಡೆಯುವಿಕೆಗೆ ಖಾತರಿ ನೀಡುವುದಿಲ್ಲ."
    ),
  };
  cfg.steps = [
    { stepKey: "call_1930", title: L("Call 1930 & report the OTP/PIN fraud immediately", "1930 पर कॉल करें और OTP/PIN धोखाधड़ी तुरंत दर्ज करें", "1930 ಗೆ ಕರೆ ಮಾಡಿ ಮತ್ತು OTP/PIN ವಂಚನೆಯನ್ನು ತಕ್ಷಣ ವರದಿ ಮಾಡಿ"), build: (ctx, lang) => b1930(ctx, cfg, lang) },
    { stepKey: "block_credentials", title: L("Change PINs, passwords & lock cards", "PIN, पासवर्ड बदलें और कार्ड लॉक करें", "PIN, ಪಾಸ್‌ವರ್ಡ್ ಬದಲಾಯಿಸಿ ಮತ್ತು ಕಾರ್ಡ್ ಲಾಕ್ ಮಾಡಿ"), build: (_ctx, lang) => bLockdown(lang) },
    { stepKey: "bank_dispute", title: L("Inform your bank to hold/dispute the debit", "बैंक को डेबिट होल्ड/विवाद की सूचना दें", "ಡೆಬಿಟ್ ಹೋಲ್ಡ್/ವಿವಾದದ ಬಗ್ಗೆ ಬ್ಯಾಂಕಿಗೆ ತಿಳಿಸಿ"), build: (ctx, lang) => bBank(ctx, cfg, lang) },
    { stepKey: "cybercrime_portal", title: L("File complaint on cybercrime.gov.in", "cybercrime.gov.in पर शिकायत दर्ज करें", "cybercrime.gov.in ನಲ್ಲಿ ದೂರು ಸಲ್ಲಿಸಿ"), build: (ctx, lang) => bCybercrime(ctx, cfg, lang) },
    { stepKey: "preserve_evidence", title: L("Preserve evidence & download your evidence pack", "साक्ष्य सुरक्षित रखें और एविडेंस पैक डाउनलोड करें", "ಸಾಕ್ಷ್ಯ ಉಳಿಸಿ ಮತ್ತು ಸಾಕ್ಷ್ಯ ಪ್ಯಾಕ್ ಡೌನ್‌ಲೋಡ್ ಮಾಡಿ"), build: (ctx, lang) => bPreserve(ctx, lang) },
  ];
  cfg.evidenceSections = [
    fieldDetailsSection(fields, L("Incident details", "घटना विवरण", "ಘಟನೆಯ ವಿವರಗಳು")),
    suspectSection(L("Suspect identifiers", "संदिग्ध पहचानकर्ता", "ಶಂಕಿತ ಗುರುತುಗಳು")),
    contentSection(L("Message / call content", "संदेश / कॉल सामग्री", "ಸಂದೇಶ / ಕರೆ ವಿಷಯ")),
    timelineSection(L("Incident & response timeline", "घटना और प्रतिक्रिया समयरेखा", "ಘಟನೆ ಮತ್ತು ಪ್ರತಿಕ್ರಿಯೆ ಸಮಯರೇಖೆ")),
    complaintSection(L("Complaint summary (cybercrime.gov.in / bank dispute)", "शिकायत सारांश (cybercrime.gov.in / बैंक विवाद)", "ದೂರಿನ ಸಾರಾಂಶ (cybercrime.gov.in / ಬ್ಯಾಂಕ್ ವಿವಾದ)")),
    bankSection(L("Bank hold & dispute request", "बैंक फंड होल्ड और विवाद अनुरोध", "ಬ್ಯಾಂಕ್ ಹೋಲ್ಡ್ ಮತ್ತು ವಿವಾದ ವಿನಂತಿ")),
  ];
  return cfg;
}

function makeFakeAppConfig(): IncidentTypeConfig {
  const fields = fakeAppFields;
  const cfg: IncidentTypeConfig = {
    type: "fake_app",
    label: L("Fake / malicious app installed", "फर्जी / खतरनाक ऐप इंस्टॉल", "ನಕಲಿ / ಅಪಾಯಕಾರಿ ಆ್ಯಪ್ ಇನ್‌ಸ್ಟಾಲ್"),
    description: L("You installed a fake app, APK or remote-access tool used by scammers.", "आपने ठगों द्वारा इस्तेमाल किया गया फर्जी ऐप, APK या रिमोट-एक्सेस टूल इंस्टॉल किया है।", "ನೀವು ವಂಚಕರು ಬಳಸುವ ನಕಲಿ ಆ್ಯಪ್, APK ಅಥವಾ ರಿಮೋಟ್-ಆಕ್ಸೆಸ್ ಸಾಧನವನ್ನು ಇನ್‌ಸ್ಟಾಲ್ ಮಾಡಿದ್ದೀರಿ."),
    headlineField: "amount",
    fields,
    identifierKinds: ["phone", "domain", "upi"],
    extraction: makeExtraction(
      "fake_app",
      `You extract details about a fake or malicious mobile app (loan apps, APK scams, remote-access tools) from screenshots and pasted text. Fields: appName, appSource (APK link/website/WhatsApp file), permissionsGranted (SMS, Contacts, Accessibility, Screen share etc.), amount (numbers only if money lost/demanded, else ""), utr (transaction id if present), scammerContact (phone/WhatsApp/website), incidentSummary. Leave unknown fields as empty string "". In extracted_text transcribe visible text and any URLs.`,
      fields.map((f) => f.name)
    ),
    steps: [],
    evidenceSections: [],
    escalation: (ctx, lang) => bEscalation(ctx, cfg, lang),
    disclaimer: L(
      "This pack summarises what you provided to help you report on 1930, cybercrime.gov.in or with your bank. It is not a legal document, forensic report or FIR, and does not guarantee recovery of funds or removal of the app.",
      "यह पैक आपकी दी गई जानकारी का सारांश है ताकि आप 1930, cybercrime.gov.in या बैंक में शिकायत कर सकें। यह कानूनी दस्तावेज़, फॉरेंसिक रिपोर्ट या FIR नहीं है और राशि वापसी या ऐप हटाने की गारंटी नहीं देता।",
      "ಈ ಪ್ಯಾಕ್ ನೀವು ನೀಡಿದ ಮಾಹಿತಿಯ ಸಾರಾಂಶವಾಗಿದ್ದು 1930, cybercrime.gov.in ಅಥವಾ ಬ್ಯಾಂಕ್‌ನಲ್ಲಿ ವರದಿ ಮಾಡಲು ಸಹಾಯ ಮಾಡುತ್ತದೆ. ಇದು ಕಾನೂನು ದಾಖಲೆ, ಫೊರೆನ್ಸಿಕ್ ವರದಿ ಅಥವಾ FIR ಅಲ್ಲ ಮತ್ತು ಹಣ ಮರುಪಡೆಯುವಿಕೆ ಅಥವಾ ಆ್ಯಪ್ ತೆಗೆಯುವಿಕೆಗೆ ಖಾತರಿ ನೀಡುವುದಿಲ್ಲ."
    ),
  };
  cfg.steps = [
    { stepKey: "remove_remote_access", title: L("Remove the fake app & revoke permissions", "फर्जी ऐप हटाएं और अनुमतियाँ रद्द करें", "ನಕಲಿ ಆ್ಯಪ್ ತೆಗೆದುಹಾಕಿ ಮತ್ತು ಅನುಮತಿಗಳನ್ನು ರದ್ದುಮಾಡಿ"), build: (_ctx, lang) => bRemoteAccess(lang) },
    { stepKey: "block_credentials", title: L("Change passwords & lock cards", "पासवर्ड बदलें और कार्ड लॉक करें", "ಪಾಸ್‌ವರ್ಡ್ ಬದಲಾಯಿಸಿ ಮತ್ತು ಕಾರ್ಡ್ ಲಾಕ್ ಮಾಡಿ"), build: (_ctx, lang) => bLockdown(lang) },
    { stepKey: "call_1930", title: L("Call 1930 to report the app & any loss", "1930 पर कॉल करें और ऐप व नुकसान दर्ज करें", "1930 ಗೆ ಕರೆ ಮಾಡಿ ಮತ್ತು ಆ್ಯಪ್ ಮತ್ತು ನಷ್ಟವನ್ನು ವರದಿ ಮಾಡಿ"), build: (ctx, lang) => b1930(ctx, cfg, lang) },
    { stepKey: "bank_dispute", title: L("Send freeze/hold & dispute request to your bank", "बैंक को फंड होल्ड और विवाद अनुरोध भेजें", "ಬ್ಯಾಂಕಿಗೆ ಹೋಲ್ಡ್ ಮತ್ತು ವಿವಾದ ವಿನಂತಿ ಕಳುಹಿಸಿ"), build: (ctx, lang) => bBank(ctx, cfg, lang) },
    { stepKey: "cybercrime_portal", title: L("File complaint on cybercrime.gov.in", "cybercrime.gov.in पर शिकायत दर्ज करें", "cybercrime.gov.in ನಲ್ಲಿ ದೂರು ಸಲ್ಲಿಸಿ"), build: (ctx, lang) => bCybercrime(ctx, cfg, lang) },
    { stepKey: "preserve_evidence", title: L("Preserve evidence & download your evidence pack", "साक्ष्य सुरक्षित रखें और एविडेंस पैक डाउनलोड करें", "ಸಾಕ್ಷ್ಯ ಉಳಿಸಿ ಮತ್ತು ಸಾಕ್ಷ್ಯ ಪ್ಯಾಕ್ ಡೌನ್‌ಲೋಡ್ ಮಾಡಿ"), build: (ctx, lang) => bPreserve(ctx, lang) },
  ];
  cfg.evidenceSections = [
    fieldDetailsSection(fields, L("App & fraud details", "ऐप और धोखाधड़ी विवरण", "ಆ್ಯಪ್ ಮತ್ತು ವಂಚನೆ ವಿವರಗಳು")),
    suspectSection(L("Suspect identifiers", "संदिग्ध पहचानकर्ता", "ಶಂಕಿತ ಗುರುತುಗಳು")),
    contentSection(L("Scam content & alert text", "स्कैम सामग्री और अलर्ट टेक्स्ट", "ವಂಚನೆ ವಿಷಯ ಮತ್ತು ಎಚ್ಚರಿಕೆ ಪಠ್ಯ")),
    timelineSection(L("Incident & response timeline", "घटना और प्रतिक्रिया समयरेखा", "ಘಟನೆ ಮತ್ತು ಪ್ರತಿಕ್ರಿಯೆ ಸಮಯರೇಖೆ")),
    complaintSection(L("Complaint summary (cybercrime.gov.in / bank dispute)", "शिकायत सारांश (cybercrime.gov.in / बैंक विवाद)", "ದೂರಿನ ಸಾರಾಂಶ (cybercrime.gov.in / ಬ್ಯಾಂಕ್ ವಿವಾದ)")),
    bankSection(L("Bank hold & dispute request", "बैंक फंड होल्ड और विवाद अनुरोध", "ಬ್ಯಾಂಕ್ ಹೋಲ್ಡ್ ಮತ್ತು ವಿವಾದ ವಿನಂತಿ")),
  ];
  return cfg;
}

function makeSharedDocumentsConfig(): IncidentTypeConfig {
  const fields = sharedDocumentsFields;
  const cfg: IncidentTypeConfig = {
    type: "shared_documents",
    label: L("Shared personal documents / KYC", "व्यक्तिगत दस्तावेज़ / KYC साझा किए", "ವೈಯಕ್ತಿಕ ದಾಖಲೆಗಳು / KYC ಹಂಚಿಕೊಂಡಿದ್ದೀರಿ"),
    description: L("You shared Aadhaar, PAN, bank documents or a selfie with a fraudster.", "आपने किसी ठग के साथ आधार, PAN, बैंक दस्तावेज़ या सेल्फ़ी साझा किया है।", "ನೀವು ವಂಚಕರೊಂದಿಗೆ ಆಧಾರ್, PAN, ಬ್ಯಾಂಕ್ ದಾಖಲೆಗಳು ಅಥವಾ ಸೆಲ್ಫಿ ಹಂಚಿಕೊಂಡಿದ್ದೀರಿ."),
    fields,
    identifierKinds: ["phone", "domain"],
    extraction: makeExtraction(
      "shared_documents",
      `You extract details about shared personal documents/KYC data (Aadhaar, PAN, passbook, selfie) from pasted text and screenshots. Fields: docTypes (which documents), sharedWith (person/app/website), scammerContact (phone/WhatsApp/website), riskNotes (possible misuse), incidentSummary. Leave unknown fields as empty string "". In extracted_text transcribe visible text and any URLs.`,
      fields.map((f) => f.name)
    ),
    steps: [],
    evidenceSections: [],
    escalation: (ctx, lang) => bEscalation(ctx, cfg, lang),
    disclaimer: L(
      "This pack summarises what you provided to help you report on 1930 or cybercrime.gov.in. It is not a legal document, forensic report or FIR, and does not guarantee that misuse of your documents can be prevented or reversed.",
      "यह पैक आपकी दी गई जानकारी का सारांश है ताकि आप 1930 या cybercrime.gov.in पर शिकायत कर सकें। यह कानूनी दस्तावेज़, फॉरेंसिक रिपोर्ट या FIR नहीं है और दस्तावेज़ों के दुरुपयोग को रोकने या पलटने की गारंटी नहीं देता।",
      "ಈ ಪ್ಯಾಕ್ ನೀವು ನೀಡಿದ ಮಾಹಿತಿಯ ಸಾರಾಂಶವಾಗಿದ್ದು 1930 ಅಥವಾ cybercrime.gov.in ನಲ್ಲಿ ವರದಿ ಮಾಡಲು ಸಹಾಯ ಮಾಡುತ್ತದೆ. ಇದು ಕಾನೂನು ದಾಖಲೆ, ಫೊರೆನ್ಸಿಕ್ ವರದಿ ಅಥವಾ FIR ಅಲ್ಲ ಮತ್ತು ನಿಮ್ಮ ದಾಖಲೆಗಳ ದುರುಪಯೋಗವನ್ನು ತಡೆಯುವ ಅಥವಾ ತಿದ್ದುವ ಖಾತರಿ ನೀಡುವುದಿಲ್ಲ."
    ),
  };
  cfg.steps = [
    { stepKey: "credit_check", title: L("Check credit report & freeze if needed", "क्रेडिट रिपोर्ट जांचें, ज़रूरत पर फ्रीज़ करें", "ಕ್ರೆಡಿಟ್ ವರದಿ ಪರಿಶೀಲಿಸಿ, ಅಗತ್ಯವಿದ್ದರೆ ಫ್ರೀಜ್ ಮಾಡಿ"), build: (_ctx, lang) => bCreditCheck(lang) },
    { stepKey: "block_sim_bank", title: L("Block SIM & notify bank / operator", "SIM ब्लॉक करें, बैंक/ऑपरेटर को सूचित करें", "SIM ಬ್ಲಾಕ್ ಮಾಡಿ, ಬ್ಯಾಂಕ್/ಸಂಸ್ಥೆಗೆ ತಿಳಿಸಿ"), build: (_ctx, lang) => bBlockSimBank(lang) },
    { stepKey: "call_1930", title: L("Call 1930 to report the data misuse risk", "1930 पर कॉल करें और डेटा दुरुपयोग का जोखिम दर्ज करें", "1930 ಗೆ ಕರೆ ಮಾಡಿ ಮತ್ತು ಡೇಟಾ ದುರುಪಯೋಗದ ಅಪಾಯವನ್ನು ವರದಿ ಮಾಡಿ"), build: (ctx, lang) => b1930(ctx, cfg, lang) },
    { stepKey: "cybercrime_portal", title: L("File complaint on cybercrime.gov.in", "cybercrime.gov.in पर शिकायत दर्ज करें", "cybercrime.gov.in ನಲ್ಲಿ ದೂರು ಸಲ್ಲಿಸಿ"), build: (ctx, lang) => bCybercrime(ctx, cfg, lang) },
    { stepKey: "preserve_evidence", title: L("Preserve evidence & download your evidence pack", "साक्ष्य सुरक्षित रखें और एविडेंस पैक डाउनलोड करें", "ಸಾಕ್ಷ್ಯ ಉಳಿಸಿ ಮತ್ತು ಸಾಕ್ಷ್ಯ ಪ್ಯಾಕ್ ಡೌನ್‌ಲೋಡ್ ಮಾಡಿ"), build: (ctx, lang) => bPreserve(ctx, lang) },
    { stepKey: "chakshu_report", title: L("Optional: report suspect number/app on Chakshu", "वैकल्पिक: चक्षु पर संदिग्ध नंबर/ऐप रिपोर्ट करें", "ಐಚ್ಛಿಕ: ಚಕ್ಷು ನಲ್ಲಿ ಸಂಖ್ಯೆ/ಆ್ಯಪ್ ವರದಿ ಮಾಡಿ"), build: (_ctx, lang) => bChakshu(lang) },
  ];
  cfg.evidenceSections = [
    fieldDetailsSection(fields, L("Shared documents & details", "साझा दस्तावेज़ और विवरण", "ಹಂಚಿಕೊಂಡ ದಾಖಲೆಗಳು ಮತ್ತು ವಿವರಗಳು")),
    suspectSection(L("Suspect identifiers", "संदिग्ध पहचानकर्ता", "ಶಂಕಿತ ಗುರುತುಗಳು")),
    contentSection(L("Scam content & alert text", "स्कैम सामग्री और अलर्ट टेक्स्ट", "ವಂಚನೆ ವಿಷಯ ಮತ್ತು ಎಚ್ಚರಿಕೆ ಪಠ್ಯ")),
    timelineSection(L("Incident & response timeline", "घटना और प्रतिक्रिया समयरेखा", "ಘಟನೆ ಮತ್ತು ಪ್ರತಿಕ್ರಿಯೆ ಸಮಯರೇಖೆ")),
    complaintSection(L("Complaint summary (cybercrime.gov.in)", "शिकायत सारांश (cybercrime.gov.in)", "ದೂರಿನ ಸಾರಾಂಶ (cybercrime.gov.in)")),
  ];
  return cfg;
}

function makeAccountHackedConfig(): IncidentTypeConfig {
  const fields = accountHackedFields;
  const cfg: IncidentTypeConfig = {
    type: "account_hacked",
    label: L("Account hacked / taken over", "खाता हैक / हाईजैक", "ಖಾತೆ ಹ್ಯಾಕ್ / ವಶಪಡಿಸಿಕೊಳ್ಳಲಾಗಿದೆ"),
    description: L("Your email, social media, bank or UPI account was hacked or taken over.", "आपका ईमेल, सोशल मीडिया, बैंक या UPI खाता हैक या हाईजैक हुआ है।", "ನಿಮ್ಮ ಇಮೇಲ್, ಸೋಶಿಯಲ್ ಮೀಡಿಯಾ, ಬ್ಯಾಂಕ್ ಅಥವಾ UPI ಖಾತೆ ಹ್ಯಾಕ್ ಆಗಿದೆ ಅಥವಾ ವಶಪಡಿಸಿಕೊಳ್ಳಲಾಗಿದೆ."),
    headlineField: "amount",
    fields,
    identifierKinds: ["phone", "domain", "upi"],
    extraction: makeExtraction(
      "account_hacked",
      `You extract details about a hacked/taken-over account (email, social media, bank, UPI) from pasted text and screenshots. Fields: accountType (email|social|bank|other), accountIdentifier (email/handle/number), unauthorizedActions (password change, deletion, transactions), bankName (linked bank if any), amount (unauthorized amount, numbers only, else ""), utr (transaction id if present), scammerContact (suspected attacker contact), incidentSummary. Leave unknown fields as empty string "". In extracted_text transcribe visible text and any URLs.`,
      fields.map((f) => f.name)
    ),
    steps: [],
    evidenceSections: [],
    escalation: (ctx, lang) => bEscalation(ctx, cfg, lang),
    disclaimer: L(
      "This pack summarises what you provided to help you report on 1930, cybercrime.gov.in or with your bank/platform. It is not a legal document, forensic report or FIR, and does not guarantee that the account or funds will be recovered.",
      "यह पैक आपकी दी गई जानकारी का सारांश है ताकि आप 1930, cybercrime.gov.in या बैंक/प्लेटफ़ॉर्म पर शिकायत कर सकें। यह कानूनी दस्तावेज़, फॉरेंसिक रिपोर्ट या FIR नहीं है और खाता या राशि वापसी की गारंटी नहीं देता।",
      "ಈ ಪ್ಯಾಕ್ ನೀವು ನೀಡಿದ ಮಾಹಿತಿಯ ಸಾರಾಂಶವಾಗಿದ್ದು 1930, cybercrime.gov.in ಅಥವಾ ಬ್ಯಾಂಕ್/ವೇದಿಕೆಯಲ್ಲಿ ವರದಿ ಮಾಡಲು ಸಹಾಯ ಮಾಡುತ್ತದೆ. ಇದು ಕಾನೂನು ದಾಖಲೆ, ಫೊರೆನ್ಸಿಕ್ ವರದಿ ಅಥವಾ FIR ಅಲ್ಲ ಮತ್ತು ಖಾತೆ ಅಥವಾ ಹಣ ಮರುಪಡೆಯುವಿಕೆಗೆ ಖಾತರಿ ನೀಡುವುದಿಲ್ಲ."
    ),
  };
  cfg.steps = [
    { stepKey: "secure_accounts", title: L("Secure the account & enable 2FA", "खाता सुरक्षित करें और 2FA चालू करें", "ಖಾತೆಯನ್ನು ಸುರಕ್ಷಿತಗೊಳಿಸಿ ಮತ್ತು 2FA ಆನ್ ಮಾಡಿ"), build: (_ctx, lang) => bSecureAccounts(lang) },
    { stepKey: "block_credentials", title: L("Lock linked cards, UPI & change passwords", "लिंक्ड कार्ड, UPI लॉक करें और पासवर्ड बदलें", "ಲಿಂಕ್ ಆದ ಕಾರ್ಡ್, UPI ಲಾಕ್ ಮಾಡಿ ಮತ್ತು ಪಾಸ್‌ವರ್ಡ್ ಬದಲಾಯಿಸಿ"), build: (_ctx, lang) => bLockdown(lang) },
    { stepKey: "block_sim_bank", title: L("Block SIM & notify bank / operator", "SIM ब्लॉक करें, बैंक/ऑपरेटर को सूचित करें", "SIM ಬ್ಲಾಕ್ ಮಾಡಿ, ಬ್ಯಾಂಕ್/ಸಂಸ್ಥೆಗೆ ತಿಳಿಸಿ"), build: (_ctx, lang) => bBlockSimBank(lang) },
    { stepKey: "call_1930", title: L("Call 1930 to report the account takeover", "1930 पर कॉल करें और खाता हैक दर्ज करें", "1930 ಗೆ ಕರೆ ಮಾಡಿ ಮತ್ತು ಖಾತೆ ವಶಪಡಿಸಿಕೊಳ್ಳುವಿಕೆಯನ್ನು ವರದಿ ಮಾಡಿ"), build: (ctx, lang) => b1930(ctx, cfg, lang) },
    { stepKey: "bank_dispute", title: L("Send freeze/hold & dispute request to your bank", "बैंक को फंड होल्ड और विवाद अनुरोध भेजें", "ಬ್ಯಾಂಕಿಗೆ ಹೋಲ್ಡ್ ಮತ್ತು ವಿವಾದ ವಿನಂತಿ ಕಳುಹಿಸಿ"), build: (ctx, lang) => bBank(ctx, cfg, lang) },
    { stepKey: "cybercrime_portal", title: L("File complaint on cybercrime.gov.in", "cybercrime.gov.in पर शिकायत दर्ज करें", "cybercrime.gov.in ನಲ್ಲಿ ದೂರು ಸಲ್ಲಿಸಿ"), build: (ctx, lang) => bCybercrime(ctx, cfg, lang) },
    { stepKey: "preserve_evidence", title: L("Preserve evidence & download your evidence pack", "साक्ष्य सुरक्षित रखें और एविडेंस पैक डाउनलोड करें", "ಸಾಕ್ಷ್ಯ ಉಳಿಸಿ ಮತ್ತು ಸಾಕ್ಷ್ಯ ಪ್ಯಾಕ್ ಡೌನ್‌ಲೋಡ್ ಮಾಡಿ"), build: (ctx, lang) => bPreserve(ctx, lang) },
  ];
  cfg.evidenceSections = [
    fieldDetailsSection(fields, L("Account & takeover details", "खाता और हैक विवरण", "ಖಾತೆ ಮತ್ತು ವಶಪಡಿಸಿಕೊಳ್ಳುವಿಕೆ ವಿವರಗಳು")),
    suspectSection(L("Suspect identifiers", "संदिग्ध पहचानकर्ता", "ಶಂಕಿತ ಗುರುತುಗಳು")),
    contentSection(L("Scam content & alert text", "स्कैम सामग्री और अलर्ट टेक्स्ट", "ವಂಚನೆ ವಿಷಯ ಮತ್ತು ಎಚ್ಚರಿಕೆ ಪಠ್ಯ")),
    timelineSection(L("Incident & response timeline", "घटना और प्रतिक्रिया समयरेखा", "ಘಟನೆ ಮತ್ತು ಪ್ರತಿಕ್ರಿಯೆ ಸಮಯರೇಖೆ")),
    complaintSection(L("Complaint summary (cybercrime.gov.in / bank dispute)", "शिकायत सारांश (cybercrime.gov.in / बैंक विवाद)", "ದೂರಿನ ಸಾರಾಂಶ (cybercrime.gov.in / ಬ್ಯಾಂಕ್ ವಿವಾದ)")),
    bankSection(L("Bank hold & dispute request", "बैंक फंड होल्ड और विवाद अनुरोध", "ಬ್ಯಾಂಕ್ ಹೋಲ್ಡ್ ಮತ್ತು ವಿವಾದ ವಿನಂತಿ")),
  ];
  return cfg;
}

function makeThreatsExtortionConfig(): IncidentTypeConfig {
  const fields = threatsExtortionFields;
  const cfg: IncidentTypeConfig = {
    type: "threats_extortion",
    label: L("Threats, extortion or sextortion", "धमकी, जबरन वसूली या सेक्स्टॉर्शन", "ಬೆದರಿಕೆ, ಸುಲಿಗೆ ಅಥವಾ ಸೆಕ್ಸ್ಟಾರ್ಷನ್"),
    description: L("You are being threatened, blackmailed or extorted online.", "आपको ऑनलाइन धमकाया, ब्लैकमेल या जबरन वसूली की जा रही है।", "ನಿಮ್ಮನ್ನು ಆನ್‌ಲೈನ್‌ನಲ್ಲಿ ಬೆದರಿಸಲಾಗುತ್ತಿದೆ, ಬ್ಲಾಕ್‌ಮೇಲ್ ಅಥವಾ ಸುಲಿಗೆ ಮಾಡಲಾಗುತ್ತಿದೆ."),
    headlineField: "amountDemanded",
    fields,
    identifierKinds: ["phone", "domain", "upi", "account"],
    extraction: makeExtraction(
      "threats_extortion",
      `You extract details about online threats, blackmail, sextortion or extortion from pasted text and screenshots. Fields: threatType (sextortion|digital_arrest|blackmail|loan_recovery|other), scammerContact (phone/handle/channel), amountDemanded (numbers only, else ""), amountPaid (numbers only, else ""), incidentSummary, evidenceDetails. Leave unknown fields as empty string "". In extracted_text transcribe visible text and any URLs.`,
      fields.map((f) => f.name)
    ),
    steps: [],
    evidenceSections: [],
    escalation: (ctx, lang) => bEscalation(ctx, cfg, lang),
    disclaimer: L(
      "This pack summarises what you provided to help you report on 1930 or cybercrime.gov.in and, if you are in danger, to contact the police. It is not a legal document, forensic report or FIR, and does not guarantee any outcome. If you are in immediate danger, call 112.",
      "यह पैक आपकी दी गई जानकारी का सारांश है ताकि आप 1930 या cybercrime.gov.in पर शिकायत कर सकें और खतरे में हों तो पुलिस से संपर्क करें। यह कानूनी दस्तावेज़, फॉरेंसिक रिपोर्ट या FIR नहीं है और किसी परिणाम की गारंटी नहीं देता। तत्काल खतरे में 112 पर कॉल करें।",
      "ಈ ಪ್ಯಾಕ್ ನೀವು ನೀಡಿದ ಮಾಹಿತಿಯ ಸಾರಾಂಶವಾಗಿದ್ದು 1930 ಅಥವಾ cybercrime.gov.in ನಲ್ಲಿ ವರದಿ ಮಾಡಲು ಮತ್ತು ಅಪಾಯದಲ್ಲಿದ್ದರೆ ಪೊಲೀಸರನ್ನು ಸಂಪರ್ಕಿಸಲು ಸಹಾಯ ಮಾಡುತ್ತದೆ. ಇದು ಕಾನೂನು ದಾಖಲೆ, ಫೊರೆನ್ಸಿಕ್ ವರದಿ ಅಥವಾ FIR ಅಲ್ಲ ಮತ್ತು ಯಾವುದೇ ಫಲಿತಾಂಶಕ್ಕೆ ಖಾತರಿ ನೀಡುವುದಿಲ್ಲ. ತಕ್ಷಣ ಅಪಾಯದಲ್ಲಿದ್ದರೆ 112 ಗೆ ಕರೆ ಮಾಡಿ."
    ),
  };
  cfg.steps = [
    { stepKey: "do_not_pay", title: L("Do not pay or engage; preserve all threats", "भुगतान न करें; सभी धमकियाँ सुरक्षित रखें", "ಪಾವತಿಸಬೇಡಿ; ಎಲ್ಲಾ ಬೆದರಿಕೆಗಳನ್ನು ಉಳಿಸಿ"), build: (_ctx, lang) => bDoNotPay(lang) },
    { stepKey: "platform_report", title: L("Report & block the account on the platform", "प्लेटफ़ॉर्म पर खाते की रिपोर्ट और ब्लॉक करें", "ವೇದಿಕೆಯಲ್ಲಿ ಖಾತೆಯನ್ನು ವರದಿ ಮಾಡಿ ಮತ್ತು ಬ್ಲಾಕ್ ಮಾಡಿ"), build: (_ctx, lang) => bPlatformReport(lang) },
    { stepKey: "call_1930", title: L("Call 1930 to report the threat", "1930 पर कॉल करें और धमकी दर्ज करें", "1930 ಗೆ ಕರೆ ಮಾಡಿ ಮತ್ತು ಬೆದರಿಕೆಯನ್ನು ವರದಿ ಮಾಡಿ"), build: (ctx, lang) => b1930(ctx, cfg, lang) },
    { stepKey: "cybercrime_portal", title: L("File complaint on cybercrime.gov.in", "cybercrime.gov.in पर शिकायत दर्ज करें", "cybercrime.gov.in ನಲ್ಲಿ ದೂರು ಸಲ್ಲಿಸಿ"), build: (ctx, lang) => bCybercrime(ctx, cfg, lang) },
    { stepKey: "preserve_evidence", title: L("Preserve evidence & download your evidence pack", "साक्ष्य सुरक्षित रखें और एविडेंस पैक डाउनलोड करें", "ಸಾಕ್ಷ್ಯ ಉಳಿಸಿ ಮತ್ತು ಸಾಕ್ಷ್ಯ ಪ್ಯಾಕ್ ಡೌನ್‌ಲೋಡ್ ಮಾಡಿ"), build: (ctx, lang) => bPreserve(ctx, lang) },
    { stepKey: "chakshu_report", title: L("Optional: report suspect number on Chakshu", "वैकल्पिक: चक्षु पर संदिग्ध नंबर रिपोर्ट करें", "ಐಚ್ಛಿಕ: ಚಕ್ಷು ನಲ್ಲಿ ಸಂಖ್ಯೆ ವರದಿ ಮಾಡಿ"), build: (_ctx, lang) => bChakshu(lang) },
  ];
  cfg.evidenceSections = [
    fieldDetailsSection(fields, L("Threat & extortion details", "धमकी और जबरन वसूली विवरण", "ಬೆದರಿಕೆ ಮತ್ತು ಸುಲಿಗೆ ವಿವರಗಳು")),
    suspectSection(L("Suspect identifiers", "संदिग्ध पहचानकर्ता", "ಶಂಕಿತ ಗುರುತುಗಳು")),
    contentSection(L("Threat content & evidence text", "धमकी सामग्री और साक्ष्य टेक्स्ट", "ಬೆದರಿಕೆ ವಿಷಯ ಮತ್ತು ಸಾಕ್ಷ್ಯ ಪಠ್ಯ")),
    timelineSection(L("Incident & response timeline", "घटना और प्रतिक्रिया समयरेखा", "ಘಟನೆ ಮತ್ತು ಪ್ರತಿಕ್ರಿಯೆ ಸಮಯರೇಖೆ")),
    complaintSection(L("Complaint summary (cybercrime.gov.in)", "शिकायत सारांश (cybercrime.gov.in)", "ದೂರಿನ ಸಾರಾಂಶ (cybercrime.gov.in)")),
  ];
  return cfg;
}

export const INCIDENT_TYPE_CONFIGS: Record<IncidentType, IncidentTypeConfig> = {
  money_lost: makeMoneyLostConfig(),
  shared_otp: makeSharedOtpConfig(),
  fake_app: makeFakeAppConfig(),
  shared_documents: makeSharedDocumentsConfig(),
  account_hacked: makeAccountHackedConfig(),
  threats_extortion: makeThreatsExtortionConfig(),
};

export function getIncidentConfig(type: string): IncidentTypeConfig {
  return (
    (INCIDENT_TYPE_CONFIGS as Record<string, IncidentTypeConfig>)[type] ??
    INCIDENT_TYPE_CONFIGS.money_lost
  );
}

export function getIncidentLabel(
  type: IncidentTypeType,
  language: SupportedLanguage
): string {
  return pick(getIncidentConfig(type).label, language);
}

// Convenience alias so callers can avoid importing IncidentType separately.
type IncidentTypeType = IncidentType;

/** Required field names that are still empty. */
export function getMissingRequiredFields(
  cfg: IncidentTypeConfig,
  answers: Record<string, string>
): string[] {
  return cfg.fields
    .filter((f) => f.required && !(answers[f.name] ?? "").trim())
    .map((f) => f.name);
}

/** Primary display value for a case row (e.g. the amount), if configured. */
export function getCaseHeadline(
  cfg: IncidentTypeConfig,
  answers: Record<string, string>
): string {
  if (!cfg.headlineField) return "";
  return (answers[cfg.headlineField] ?? "").trim();
}
