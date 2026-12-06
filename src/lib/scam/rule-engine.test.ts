import { describe, expect, it } from "vitest";
import { extractIdentifiers } from "./identifiers";
import { computeRuleOnlyRiskScore, levenshtein, runRuleEngine } from "./rule-engine";
import { SCAM_SAMPLES } from "./samples";

describe("rule-engine", () => {
  it("computes levenshtein edit distance accurately", () => {
    expect(levenshtein("paytm", "paytn")).toBe(1);
    expect(levenshtein("flipkart", "f1ipkrt")).toBe(2);
  });

  it("flags lookalike Indian brand domains and suspicious TLDs", () => {
    const findings = runRuleEngine({
      url: "https://sbi-kyc-update.xyz/login",
    });
    const ids = findings.map((f) => f.id);
    expect(ids).toContain("lookalike_brand_sbi");
    expect(ids).toContain("url_suspicious_tld");
  });

  it("flags typosquatted domains, @ userinfo tricks, punycode, IP hosts, shorteners, and excessive subdomains", () => {
    const typo = runRuleEngine({ url: "https://paytn.com/refund" });
    expect(typo.some((f) => f.id === "lookalike_typo_paytm")).toBe(true);

    const atUrl = runRuleEngine({ url: "https://sbi.co.in@evil.top/login" });
    expect(atUrl.some((f) => f.id === "url_at_symbol")).toBe(true);

    const puny = runRuleEngine({ url: "https://xn--hdfc-91a.com" });
    expect(puny.some((f) => f.id === "url_punycode")).toBe(true);

    const ipHost = runRuleEngine({ url: "http://192.168.1.45/kyc" });
    expect(ipHost.some((f) => f.id === "url_ip_host")).toBe(true);

    const shortener = runRuleEngine({ url: "https://bit.ly/claim-now" });
    expect(shortener.some((f) => f.id === "url_shortener")).toBe(true);

    const deepSub = runRuleEngine({
      url: "https://a.b.c.d.example.com/login",
    });
    expect(deepSub.some((f) => f.id === "url_excessive_subdomains")).toBe(true);
  });

  it("does NOT falsely flag official Indian bank domains or genuine bank OTPs", () => {
    const legitSample = SCAM_SAMPLES.find((s) => s.id === "legit-bank-otp")!;
    const findings = runRuleEngine({ text: legitSample.text });
    expect(findings).toHaveLength(0);
    expect(computeRuleOnlyRiskScore(findings)).toBe(0);
  });

  it("flags all 5 realistic Indian scam samples", () => {
    const scamSamples = SCAM_SAMPLES.filter((s) => !s.isExpectedSafe);
    expect(scamSamples).toHaveLength(5);
    for (const sample of scamSamples) {
      const findings = runRuleEngine({ text: sample.text, url: sample.url });
      expect(findings.length).toBeGreaterThan(0);
      expect(computeRuleOnlyRiskScore(findings)).toBeGreaterThanOrEqual(24);
    }
  });
});

describe("extractIdentifiers", () => {
  it("extracts and normalizes UPI IDs, phone numbers, domains, and account numbers without confusing emails or 1930", () => {
    const text =
      "Contact +91 98204-11290 or 8100239481. Pay to Verify.Help@OKICICI, visit https://www.sbi-kyc-update.xyz/login, email help@gmail.com, A/c 123456789012, or call 1930.";
    const extracted = extractIdentifiers(text);
    expect(extracted).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          kind: "domain",
          valueNormalized: "sbi-kyc-update.xyz",
        }),
        expect.objectContaining({
          kind: "upi",
          valueNormalized: "verify.help@okicici",
        }),
        expect.objectContaining({
          kind: "phone",
          valueNormalized: "+919820411290",
        }),
        expect.objectContaining({
          kind: "phone",
          valueNormalized: "+918100239481",
        }),
        expect.objectContaining({
          kind: "account",
          valueNormalized: "123456789012",
        }),
      ])
    );

    // Must not confuse email with UPI ID or 1930 with phone
    expect(
      extracted.some((e) => e.valueNormalized.includes("gmail.com"))
    ).toBe(false);
    expect(extracted.some((e) => e.valueNormalized === "1930")).toBe(false);
  });
});
