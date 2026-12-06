import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getServerSession } from "@/lib/auth-helpers";
import { generateSpotTheScamDrill } from "@/lib/learn/scam-library";
import { checkAndConsumeLlmRateLimit } from "@/lib/rate-limit";
import { SUPPORTED_LANGUAGES } from "@/lib/scam/types";

export const maxDuration = 90;

const quizRequestSchema = z.object({
  language: z.enum(SUPPORTED_LANGUAGES).default("en"),
});

export async function POST(request: NextRequest) {
  const session = await getServerSession();
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let body: unknown = {};
  try {
    body = await request.json();
  } catch {
    body = {};
  }

  const parsed = quizRequestSchema.safeParse(body);
  const language = parsed.success ? parsed.data.language : "en";

  const rateLimit = await checkAndConsumeLlmRateLimit(
    session.user.id,
    "learn_quiz"
  );
  if (!rateLimit.allowed) {
    return NextResponse.json(
      {
        error: `Hourly quiz limit reached (${rateLimit.limit}/hour). Please try again later.`,
        rateLimit,
      },
      { status: 429 }
    );
  }

  const drill = await generateSpotTheScamDrill(language);
  return NextResponse.json({
    ...drill,
    rateLimit,
  });
}
