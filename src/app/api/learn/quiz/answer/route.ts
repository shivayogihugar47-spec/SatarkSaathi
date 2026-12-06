import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getServerSession } from "@/lib/auth-helpers";
import { recordQuizAttempt, verifyQuizToken } from "@/lib/learn/scam-library";

const answerSchema = z.object({
  token: z.string().min(10),
  guess: z.enum(["scam", "legit"]),
});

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

  const parsed = answerSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Validation failed" }, { status: 400 });
  }

  const payload = verifyQuizToken(parsed.data.token);
  if (!payload) {
    return NextResponse.json(
      { error: "Quiz challenge expired or invalid. Generate a new one." },
      { status: 400 }
    );
  }

  const userGuessedScam = parsed.data.guess === "scam";
  const correct = userGuessedScam === payload.isScam;
  const scoreState = await recordQuizAttempt(session.user.id, correct);

  return NextResponse.json({
    correct,
    actualVerdict: payload.isScam ? "scam" : "legit",
    scamType: payload.scamType,
    explanation: payload.explanation,
    signals: payload.signals ?? [],
    saferAction: payload.saferAction ?? payload.explanation,
    scoreState,
  });
}
