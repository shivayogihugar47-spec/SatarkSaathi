import { afterEach, beforeEach, describe, expect, it } from "vitest";
import {
  signQuizPayload,
  verifyQuizToken,
  type SignedQuizPayload,
} from "./scam-library";

function basePayload(
  overrides: Partial<SignedQuizPayload> = {}
): SignedQuizPayload {
  return {
    isScam: true,
    scamType: "UPI collect trap",
    explanation: "A collect request asks you to approve a debit.",
    signals: ["Unknown payee", "Urgency"],
    saferAction: "Decline the request and verify in your bank app.",
    exp: Date.now() + 60_000,
    ...overrides,
  };
}

describe("quiz token signing", () => {
  const originalSecret = process.env.BETTER_AUTH_SECRET;

  beforeEach(() => {
    process.env.BETTER_AUTH_SECRET = "unit-test-signing-secret";
  });

  afterEach(() => {
    if (originalSecret === undefined) {
      delete process.env.BETTER_AUTH_SECRET;
    } else {
      process.env.BETTER_AUTH_SECRET = originalSecret;
    }
  });

  it("round-trips a signed payload", () => {
    const token = signQuizPayload(basePayload());
    const verified = verifyQuizToken(token);
    expect(verified).not.toBeNull();
    expect(verified?.isScam).toBe(true);
    expect(verified?.scamType).toBe("UPI collect trap");
  });

  it("rejects a token with a tampered signature", () => {
    const token = signQuizPayload(basePayload());
    const [encoded] = token.split(".");
    expect(verifyQuizToken(`${encoded}.deadbeef`)).toBeNull();
  });

  it("rejects a token whose payload was swapped without re-signing", () => {
    const token = signQuizPayload(basePayload({ isScam: true }));
    const signature = token.split(".")[1];
    const forgedPayload = Buffer.from(
      JSON.stringify(basePayload({ isScam: false })),
      "utf8"
    ).toString("base64url");
    expect(verifyQuizToken(`${forgedPayload}.${signature}`)).toBeNull();
  });

  it("rejects expired tokens", () => {
    const token = signQuizPayload(basePayload({ exp: Date.now() - 1000 }));
    expect(verifyQuizToken(token)).toBeNull();
  });

  it("rejects malformed tokens", () => {
    expect(verifyQuizToken("")).toBeNull();
    expect(verifyQuizToken("not-a-valid-token")).toBeNull();
    expect(verifyQuizToken("a.b.c")).toBeNull();
  });

  it("throws instead of using a hardcoded fallback when the secret is missing", () => {
    delete process.env.BETTER_AUTH_SECRET;
    expect(() => signQuizPayload(basePayload())).toThrow();
  });
});
