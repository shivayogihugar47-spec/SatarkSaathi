import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => {
  const limit = vi.fn();
  const where = vi.fn(() => ({ limit }));
  const from = vi.fn(() => ({ where }));
  const select = vi.fn(() => ({ from }));
  const getDb = vi.fn(() => ({ select }));
  const getServerSession = vi.fn();
  const checkAndConsumeLlmRateLimit = vi.fn();
  const callOpenRouterJson = vi.fn();
  return {
    limit,
    where,
    from,
    select,
    getDb,
    getServerSession,
    checkAndConsumeLlmRateLimit,
    callOpenRouterJson,
  };
});

vi.mock("@/lib/auth-helpers", () => ({ getServerSession: mocks.getServerSession }));
vi.mock("@/db", () => ({ getDb: mocks.getDb }));
vi.mock("@/lib/rate-limit", () => ({
  checkAndConsumeLlmRateLimit: mocks.checkAndConsumeLlmRateLimit,
}));
vi.mock("@/lib/scam/openrouter", () => ({
  callOpenRouterJson: mocks.callOpenRouterJson,
  escapeUntrustedDelimiters: (raw: string) => raw,
}));

import { POST } from "./route";

const VALID_ID = "11111111-1111-4111-8111-111111111111";

const scanRowFixture = {
  id: VALID_ID,
  userId: "u1",
  language: "en",
  inputText: "Pay now at sbi-kyc-update.xyz",
  result: {
    ai: {
      verdict: "scam",
      risk_score: 92,
      scam_type: "phishing",
      tactics: ["urgency"],
      explanation: "Classic KYC phishing.",
      red_flags: [{ quote_from_input: "click here", why_risky: "credential theft" }],
    },
  },
};

function callPost(id: string) {
  const request = new Request("http://localhost/api/scan/example/followup", {
    method: "POST",
  });
  return POST(request, { params: Promise.resolve({ id }) });
}

describe("POST /api/scan/[id]/followup guards", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("returns 401 when there is no session", async () => {
    mocks.getServerSession.mockResolvedValue(null);

    const res = await callPost(VALID_ID);

    expect(res.status).toBe(401);
    expect(mocks.getDb).not.toHaveBeenCalled();
  });

  it("returns 400 for a non-UUID id without touching the database", async () => {
    mocks.getServerSession.mockResolvedValue({ user: { id: "u1" } });

    const res = await callPost("not-a-uuid");

    expect(res.status).toBe(400);
    expect(mocks.getDb).not.toHaveBeenCalled();
  });

  it("returns 404 when the scan is not found for this user (ownership scope)", async () => {
    mocks.getServerSession.mockResolvedValue({ user: { id: "u1" } });
    // The ownership-scoped query returns no row for a scan owned by someone else.
    mocks.limit.mockResolvedValue([]);

    const res = await callPost(VALID_ID);

    expect(res.status).toBe(404);
    expect(mocks.where).toHaveBeenCalledTimes(1);
  });

  it("returns 429 when the hourly LLM rate limit is exhausted", async () => {
    mocks.getServerSession.mockResolvedValue({ user: { id: "u1" } });
    mocks.limit.mockResolvedValue([scanRowFixture]);
    mocks.checkAndConsumeLlmRateLimit.mockResolvedValue({
      allowed: false,
      limit: 20,
      used: 20,
      remaining: 0,
    });

    const res = await callPost(VALID_ID);

    expect(res.status).toBe(429);
    expect(mocks.callOpenRouterJson).not.toHaveBeenCalled();
  });

  it("returns the generated follow-up questions on the happy path", async () => {
    mocks.getServerSession.mockResolvedValue({ user: { id: "u1" } });
    mocks.limit.mockResolvedValue([scanRowFixture]);
    mocks.checkAndConsumeLlmRateLimit.mockResolvedValue({
      allowed: true,
      limit: 20,
      used: 1,
      remaining: 19,
    });
    mocks.callOpenRouterJson.mockResolvedValue({
      ok: true,
      data: {
        intro: "A few questions to tailor your plan.",
        questions: [
          {
            id: "q1",
            question: "Did you share the OTP?",
            type: "single_choice",
            options: ["Yes", "No"],
            placeholder: "",
            required: true,
          },
        ],
      },
    });

    const res = await callPost(VALID_ID);

    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.followup.intro).toBe("A few questions to tailor your plan.");
    expect(body.followup.questions).toHaveLength(1);
  });
});
