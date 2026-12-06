import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "@/lib/auth-helpers";
import { extractIncidentDetails } from "@/lib/cases/extract";
import { extractRequestSchema } from "@/lib/cases/types";
import { checkAndConsumeLlmRateLimit } from "@/lib/rate-limit";

const MAX_IMAGE_BYTES = 4 * 1024 * 1024;

function estimateBase64Bytes(base64Input: string): number {
  const clean = base64Input.replace(/^data:image\/[a-zA-Z+]+;base64,/, "");
  const padding = clean.endsWith("==") ? 2 : clean.endsWith("=") ? 1 : 0;
  return Math.floor((clean.length * 3) / 4) - padding;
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

  const parsed = extractRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: "Validation failed",
        details: parsed.error.flatten().fieldErrors,
      },
      { status: 400 }
    );
  }

  const { incidentType, text, images } = parsed.data;
  if (text.trim().length < 3 && images.length === 0) {
    return NextResponse.json(
      {
        error:
          "Please paste the scam message/call notes or upload at least 1 screenshot.",
      },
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

  const rateLimit = await checkAndConsumeLlmRateLimit(
    session.user.id,
    "cases_extract"
  );
  if (!rateLimit.allowed) {
    return NextResponse.json(
      {
        error: `Hourly extraction limit reached (${rateLimit.limit}/hour). Please edit fields manually or retry later.`,
        rateLimit,
      },
      { status: 429 }
    );
  }

  const extracted = await extractIncidentDetails({
    incidentType,
    text,
    images,
  });

  return NextResponse.json({
    extracted: extracted.data,
    usedFallback: extracted.usedFallback,
    rateLimit,
  });
}
