import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/db";
import { scans } from "@/db/schema";
import { getServerSession } from "@/lib/auth-helpers";
import { checkAndConsumeLlmRateLimit } from "@/lib/rate-limit";
import { extractIdentifiers } from "@/lib/scam/identifiers";
import { analyzeWithOpenRouter } from "@/lib/scam/openrouter";
import { runRuleEngine } from "@/lib/scam/rule-engine";
import {
  getUserRecentScans,
  lookupReportedIdentifiers,
  upsertUserLanguageSetting,
} from "@/lib/scam/service";
import {
  scanRequestSchema,
  type RuleFinding,
  type StoredScanResult,
} from "@/lib/scam/types";

const MAX_IMAGE_BYTES = 4 * 1024 * 1024; // 4 MB

const GUIDANCE_NOTE_BY_LANG = {
  en: "This analysis is AI-assisted guidance, not a legal or financial guarantee. Always verify through your bank's official app or helpline.",
  hi: "यह विश्लेषण केवल सहायता के लिए मार्गदर्शन है, कोई कानूनी या वित्तीय गारंटी नहीं। हमेशा अपने बैंक के आधिकारिक ऐप या हेल्पलाइन से पुष्टि करें।",
  kn: "ಈ ವಿಶ್ಲೇಷಣೆಯು ಮಾರ್ಗದರ್ಶನ ಮಾತ್ರ, ಕಾನೂನು ಅಥವಾ ಆರ್ಥಿಕ ಖಾತರಿಯಲ್ಲ. ಯಾವಾಗಲೂ ನಿಮ್ಮ ಬ್ಯಾಂಕಿನ ಅಧಿಕೃತ ಆ್ಯಪ್ ಅಥವಾ ಸಹಾಯವಾಣಿಯಿಂದ ಪರಿಶೀಲಿಸಿ.",
} as const;

function estimateBase64Bytes(base64Input: string): number {
  const clean = base64Input.replace(/^data:image\/[a-zA-Z+]+;base64,/, "");
  const padding = clean.endsWith("==") ? 2 : clean.endsWith("=") ? 1 : 0;
  return Math.floor((clean.length * 3) / 4) - padding;
}

export async function GET() {
  const session = await getServerSession();
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const recentScans = await getUserRecentScans(session.user.id, 15);
  return NextResponse.json({ scans: recentScans });
}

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

  const parsed = scanRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: "Validation failed",
        details: parsed.error.flatten().fieldErrors,
      },
      { status: 400 }
    );
  }

  const { inputType, text, url, language, images } = parsed.data;
  const trimmedText = text.trim();
  const trimmedUrl = url.trim();

  if (inputType === "text" && trimmedText.length < 3) {
    return NextResponse.json(
      { error: "Please paste a message of at least 3 characters." },
      { status: 400 }
    );
  }
  if (inputType === "url" && trimmedUrl.length < 4) {
    return NextResponse.json(
      { error: "Please enter a valid URL or domain to check." },
      { status: 400 }
    );
  }
  if (inputType === "screenshot" && images.length === 0) {
    return NextResponse.json(
      { error: "Please upload at least 1 screenshot (up to 3)." },
      { status: 400 }
    );
  }

  for (const img of images) {
    if (estimateBase64Bytes(img.base64) > MAX_IMAGE_BYTES) {
      return NextResponse.json(
        { error: "Each screenshot must be 4 MB or smaller." },
        { status: 400 }
      );
    }
  }

  // Enforce DB-backed per-user rate limit (20 calls/hour)
  const rateLimit = await checkAndConsumeLlmRateLimit(session.user.id, "scan");
  if (!rateLimit.allowed) {
    return NextResponse.json(
      {
        error: `Hourly scan limit reached (${rateLimit.limit} scans/hour). Please try again later.`,
        rateLimit,
      },
      { status: 429 }
    );
  }

  // Step 1: Deterministic rule engine
  let ruleFindings: RuleFinding[] = runRuleEngine({
    text: trimmedText,
    url: trimmedUrl,
  });

  // Step 2: Regex identifier extraction & community DB lookup
  let extractedIdentifiers = extractIdentifiers(trimmedText, trimmedUrl);
  let identifierMatches = await lookupReportedIdentifiers(extractedIdentifiers);

  // Step 3: OpenRouter LLM call (with retry + rule-engine fallback)
  const { ai, usedFallback, fallbackReason } = await analyzeWithOpenRouter({
    inputType,
    text: trimmedText,
    url: trimmedUrl,
    language,
    images,
    ruleFindings,
    identifiers: identifierMatches,
  });

  // Step 4: If vision model extracted text from screenshots, run rules & identifier lookup on it too
  const extractedFromImage = ai.extracted_text?.trim() ?? "";
  if (extractedFromImage) {
    const imageFindings = runRuleEngine({ text: extractedFromImage });
    const existingKeys = new Set(
      ruleFindings.map((f) => `${f.id}:${f.matched ?? ""}`)
    );
    for (const f of imageFindings) {
      const k = `${f.id}:${f.matched ?? ""}`;
      if (!existingKeys.has(k)) {
        existingKeys.add(k);
        ruleFindings = [...ruleFindings, f];
      }
    }

    const combinedText = [trimmedText, trimmedUrl, extractedFromImage]
      .filter(Boolean)
      .join("\n");
    extractedIdentifiers = extractIdentifiers(combinedText, trimmedUrl);
    identifierMatches = await lookupReportedIdentifiers(extractedIdentifiers);
  }

  // Never store raw images; only extracted/submitted text
  const storedInputText =
    [trimmedText, trimmedUrl, extractedFromImage]
      .filter(Boolean)
      .join("\n\n")
      .slice(0, 12000) || "[Screenshot scanned — no readable text extracted]";

  const resultPayload: StoredScanResult = {
    ai,
    ruleFindings,
    identifiers: identifierMatches,
    usedFallback,
    fallbackReason,
    guidanceNote: GUIDANCE_NOTE_BY_LANG[language],
  };

  const db = getDb();
  const [inserted] = await db
    .insert(scans)
    .values({
      userId: session.user.id,
      inputType,
      inputText: storedInputText,
      language,
      verdict: ai.verdict,
      riskScore: ai.risk_score,
      scamType: ai.scam_type,
      tactics: ai.tactics,
      result: resultPayload,
    })
    .returning();

  // Persist user's preferred language
  await upsertUserLanguageSetting(session.user.id, language).catch(() => {});

  return NextResponse.json({
    scan: inserted,
    rateLimit,
  });
}
