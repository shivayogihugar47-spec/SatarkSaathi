import { extractUrlsFromText } from "./identifiers";
import type { RuleFinding, RuleSeverity } from "./types";

interface BrandDefinition {
  key: string;
  displayName: string;
  tokens: string[];
  officialDomains: string[];
  minTokenLengthForFuzzy: number;
}

const INDIAN_BRANDS: BrandDefinition[] = [
  {
    key: "sbi",
    displayName: "State Bank of India (SBI)",
    tokens: ["sbi", "onlinesbi", "sbicard", "yonosbi"],
    officialDomains: ["sbi.co.in", "onlinesbi.sbi", "onlinesbi.com", "sbicard.com", "sbi.bank.in", "yonobusiness.sbi"],
    minTokenLengthForFuzzy: 3,
  },
  {
    key: "hdfc",
    displayName: "HDFC Bank",
    tokens: ["hdfc", "hdfcbank"],
    officialDomains: ["hdfcbank.com", "hdfc.com", "hdfclife.com", "hdfcergo.com", "hdfcbk.io"],
    minTokenLengthForFuzzy: 4,
  },
  {
    key: "icici",
    displayName: "ICICI Bank",
    tokens: ["icici", "icicibank"],
    officialDomains: ["icicibank.com", "icicidirect.com", "iciciprulife.com", "icicilombard.com"],
    minTokenLengthForFuzzy: 4,
  },
  {
    key: "axis",
    displayName: "Axis Bank",
    tokens: ["axis", "axisbank"],
    officialDomains: ["axisbank.com", "axisdirect.in", "axis.bank.in"],
    minTokenLengthForFuzzy: 4,
  },
  {
    key: "kotak",
    displayName: "Kotak Mahindra Bank",
    tokens: ["kotak", "kotakbank"],
    officialDomains: ["kotak.com", "kotakbank.com", "kotak.bank.in"],
    minTokenLengthForFuzzy: 5,
  },
  {
    key: "paytm",
    displayName: "Paytm",
    tokens: ["paytm", "paytmbank"],
    officialDomains: ["paytm.com", "paytmbank.com", "p-y.tm"],
    minTokenLengthForFuzzy: 5,
  },
  {
    key: "phonepe",
    displayName: "PhonePe",
    tokens: ["phonepe"],
    officialDomains: ["phonepe.com", "phon.pe"],
    minTokenLengthForFuzzy: 5,
  },
  {
    key: "gpay",
    displayName: "Google Pay",
    tokens: ["gpay", "googlepay"],
    officialDomains: ["pay.google.com", "google.com", "g.co"],
    minTokenLengthForFuzzy: 4,
  },
  {
    key: "npci",
    displayName: "NPCI / BHIM",
    tokens: ["npci", "bhimupi"],
    officialDomains: ["npci.org.in", "bhimupi.org.in"],
    minTokenLengthForFuzzy: 4,
  },
  {
    key: "irctc",
    displayName: "IRCTC",
    tokens: ["irctc"],
    officialDomains: ["irctc.co.in", "indianrail.gov.in"],
    minTokenLengthForFuzzy: 5,
  },
  {
    key: "amazon",
    displayName: "Amazon India",
    tokens: ["amazon"],
    officialDomains: ["amazon.in", "amazon.com", "amzn.to", "amzn.in"],
    minTokenLengthForFuzzy: 5,
  },
  {
    key: "flipkart",
    displayName: "Flipkart",
    tokens: ["flipkart"],
    officialDomains: ["flipkart.com", "fkrt.it"],
    minTokenLengthForFuzzy: 6,
  },
  {
    key: "indiapost",
    displayName: "India Post",
    tokens: ["indiapost", "daksevak"],
    officialDomains: ["indiapost.gov.in"],
    minTokenLengthForFuzzy: 6,
  },
  {
    key: "uidai",
    displayName: "UIDAI / Aadhaar",
    tokens: ["uidai", "aadhaar", "aadhar"],
    officialDomains: ["uidai.gov.in", "myaadhaar.uidai.gov.in"],
    minTokenLengthForFuzzy: 5,
  },
  {
    key: "epfo",
    displayName: "EPFO",
    tokens: ["epfo", "epfindia"],
    officialDomains: ["epfindia.gov.in"],
    minTokenLengthForFuzzy: 4,
  },
  {
    key: "bluedart",
    displayName: "Blue Dart",
    tokens: ["bluedart"],
    officialDomains: ["bluedart.com"],
    minTokenLengthForFuzzy: 6,
  },
  {
    key: "delhivery",
    displayName: "Delhivery",
    tokens: ["delhivery"],
    officialDomains: ["delhivery.com"],
    minTokenLengthForFuzzy: 6,
  },
  {
    key: "airtel",
    displayName: "Airtel",
    tokens: ["airtel"],
    officialDomains: ["airtel.in", "airtel.com"],
    minTokenLengthForFuzzy: 5,
  },
  {
    key: "jio",
    displayName: "Jio",
    tokens: ["jiomart", "myjio"],
    officialDomains: ["jio.com", "jiomart.com"],
    minTokenLengthForFuzzy: 5,
  },
];

const URL_SHORTENERS = new Set([
  "bit.ly",
  "tinyurl.com",
  "t.co",
  "goo.gl",
  "rb.gy",
  "cutt.ly",
  "shorturl.at",
  "is.gd",
  "ow.ly",
  "tiny.cc",
  "rebrand.ly",
  "v.gd",
  "short.io",
  "clck.ru",
  "s.id",
  "t.ly",
  "tiny.one",
  "bitly.com",
]);

const SUSPICIOUS_TLDS = new Set([
  "xyz",
  "top",
  "buzz",
  "tk",
  "ml",
  "ga",
  "cf",
  "gq",
  "click",
  "link",
  "vip",
  "icu",
  "work",
  "loan",
  "win",
  "pw",
  "cfd",
  "sbs",
  "rest",
  "monster",
  "support",
]);

export function levenshtein(a: string, b: string): number {
  const m = a.length;
  const n = b.length;
  if (m === 0) return n;
  if (n === 0) return m;

  const dp: number[] = Array.from({ length: n + 1 }, (_, j) => j);
  for (let i = 1; i <= m; i++) {
    let prev = dp[0];
    dp[0] = i;
    for (let j = 1; j <= n; j++) {
      const temp = dp[j];
      if (a[i - 1] === b[j - 1]) {
        dp[j] = prev;
      } else {
        dp[j] = 1 + Math.min(prev, dp[j], dp[j - 1]);
      }
      prev = temp;
    }
  }
  return dp[n];
}

function normalizeHomoglyphs(input: string): string {
  return input
    .toLowerCase()
    .replace(/0/g, "o")
    .replace(/1/g, "i")
    .replace(/3/g, "e")
    .replace(/5/g, "s")
    .replace(/@/g, "a")
    .replace(/rn/g, "m")
    .replace(/vv/g, "w");
}

function isOfficialDomainForBrand(host: string, brand: BrandDefinition): boolean {
  return brand.officialDomains.some(
    (official) => host === official || host.endsWith(`.${official}`)
  );
}

function isAnyOfficialDomain(host: string): boolean {
  return INDIAN_BRANDS.some((brand) => isOfficialDomainForBrand(host, brand));
}

function getRegistrableSegments(host: string): string[] {
  const parts = host.split(".").filter(Boolean);
  if (parts.length <= 1) return parts;
  // Drop TLD (and common 2-part Indian TLDs like co.in, org.in, gov.in)
  const lastTwo = parts.slice(-2).join(".");
  const withoutTld =
    ["co.in", "org.in", "gov.in", "nic.in", "ac.in", "net.in"].includes(lastTwo) &&
    parts.length >= 3
      ? parts.slice(0, -2)
      : parts.slice(0, -1);

  const tokens: string[] = [];
  for (const label of withoutTld) {
    tokens.push(label);
    for (const sub of label.split("-")) {
      if (sub.length >= 3) tokens.push(sub);
    }
  }
  return tokens;
}

function analyzeSingleUrl(rawUrl: string): RuleFinding[] {
  const findings: RuleFinding[] = [];
  const trimmed = rawUrl.trim();
  if (!trimmed) return findings;

  const withProtocol = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
  let parsed: URL;
  try {
    parsed = new URL(withProtocol);
  } catch {
    return findings;
  }

  // 1. Check '@' in authority section (userinfo spoofing)
  const authorityPart = withProtocol.replace(/^https?:\/\//i, "").split(/[/?#]/)[0] ?? "";
  if (authorityPart.includes("@")) {
    findings.push({
      id: "url_at_symbol",
      title: "Deceptive '@' symbol in URL",
      severity: "critical",
      category: "url",
      detail:
        "URLs with '@' before the real host hide the true destination after '@', a classic phishing trick.",
      matched: trimmed,
    });
  }

  const host = parsed.hostname.toLowerCase().replace(/\.$/, "");
  const cleanHost = host.replace(/^www\./, "");

  // 2. IP literal host
  const isIpv4 = /^\d{1,3}(?:\.\d{1,3}){3}$/.test(cleanHost);
  const isIpv6 = cleanHost.startsWith("[") && cleanHost.endsWith("]");
  if (isIpv4 || isIpv6) {
    findings.push({
      id: "url_ip_host",
      title: "Raw IP address used instead of domain",
      severity: "high",
      category: "url",
      detail:
        "Legitimate Indian banks, courier services, and government portals never send payment or KYC links pointing to raw IP addresses.",
      matched: cleanHost,
    });
  }

  // 3. Punycode IDN
  if (cleanHost.split(".").some((label) => label.startsWith("xn--"))) {
    findings.push({
      id: "url_punycode",
      title: "Punycode / internationalized lookalike domain",
      severity: "high",
      category: "url",
      detail:
        "Domain uses 'xn--' Punycode encoding, often abused to render visually identical spoofed characters.",
      matched: cleanHost,
    });
  }

  // 4. URL Shortener
  if (URL_SHORTENERS.has(cleanHost)) {
    findings.push({
      id: "url_shortener",
      title: "URL shortener hides final destination",
      severity: "medium",
      category: "url",
      detail:
        "Shortened links obscure the real website. Banks and government agencies rarely require shortened links for KYC or refunds.",
      matched: cleanHost,
    });
  }

  // 5. Suspicious TLD
  const tld = cleanHost.split(".").pop() ?? "";
  if (SUSPICIOUS_TLDS.has(tld) && !isAnyOfficialDomain(cleanHost)) {
    findings.push({
      id: "url_suspicious_tld",
      title: `High-risk top-level domain (.${tld})`,
      severity: "medium",
      category: "url",
      detail: `The '.${tld}' extension is heavily abused in SMS phishing and fake KYC/delivery campaigns.`,
      matched: cleanHost,
    });
  }

  // 6. Excessive subdomains (>= 5 labels / >= 4 dots)
  const labels = cleanHost.split(".").filter(Boolean);
  if (!isIpv4 && labels.length >= 5) {
    findings.push({
      id: "url_excessive_subdomains",
      title: "Excessive subdomains in URL",
      severity: "medium",
      category: "url",
      detail:
        "Attackers prepend multiple trusted-sounding subdomains (e.g. sbi.kyc.verify.example.xyz) to hide the real root domain.",
      matched: cleanHost,
    });
  }

  // 7. Brand impersonation / Levenshtein lookalike check
  if (!isIpv4 && !isIpv6 && !isAnyOfficialDomain(cleanHost)) {
    const segments = getRegistrableSegments(cleanHost);
    const fullDomainBase = labels.slice(0, -1).join(".");

    brandLoop: for (const brand of INDIAN_BRANDS) {
      if (isOfficialDomainForBrand(cleanHost, brand)) continue;

      // Exact brand token embedded inside non-official domain (e.g., sbi-kyc-update.xyz)
      for (const token of brand.tokens) {
        const hasEmbeddedToken =
          segments.some((seg) => seg === token) ||
          (token.length >= 4 && fullDomainBase.includes(token));

        if (hasEmbeddedToken) {
          findings.push({
            id: `lookalike_brand_${brand.key}`,
            title: `Possible ${brand.displayName} impersonation domain`,
            severity: "high",
            category: "lookalike",
            detail: `Domain '${cleanHost}' references '${token}' outside official ${brand.displayName} domains (${brand.officialDomains.slice(0, 2).join(", ")}).`,
            matched: cleanHost,
          });
          break brandLoop;
        }
      }

      // Fuzzy Levenshtein + homoglyph check (e.g. sb1, paytn, amaz0n, hdfcbnk)
      for (const seg of segments) {
        const normalizedSeg = normalizeHomoglyphs(seg);
        for (const token of brand.tokens) {
          if (seg.length < brand.minTokenLengthForFuzzy) continue;
          const distRaw = levenshtein(seg, token);
          const distHomoglyph = levenshtein(normalizedSeg, token);
          const minDist = Math.min(distRaw, distHomoglyph);
          const maxAllowedDist = token.length >= 6 ? 2 : 1;

          if (
            minDist > 0 &&
            minDist <= maxAllowedDist &&
            Math.abs(seg.length - token.length) <= 2
          ) {
            findings.push({
              id: `lookalike_typo_${brand.key}`,
              title: `Typosquatted lookalike of ${brand.displayName}`,
              severity: "critical",
              category: "lookalike",
              detail: `Segment '${seg}' in '${cleanHost}' closely mimics '${token}' (edit distance ${minDist}).`,
              matched: cleanHost,
            });
            break brandLoop;
          }
          if (distRaw > 0 && distHomoglyph === 0) {
            findings.push({
              id: `lookalike_homoglyph_${brand.key}`,
              title: `Homoglyph spoofing of ${brand.displayName}`,
              severity: "critical",
              category: "lookalike",
              detail: `Segment '${seg}' uses lookalike characters (0/1/3/rn) to imitate '${token}'.`,
              matched: cleanHost,
            });
            break brandLoop;
          }
        }
      }
    }
  }

  return findings;
}

interface KeywordRule {
  id: string;
  title: string;
  severity: RuleSeverity;
  detail: string;
  pattern: RegExp;
  negativeGuard?: RegExp;
}

const KEYWORD_RULES: KeywordRule[] = [
  {
    id: "kw_urgency_threat",
    title: "Urgent account suspension / disconnection threat",
    severity: "high",
    detail:
      "Scammers manufacture artificial deadlines (2 hours, tonight, immediate block) to stop you from verifying calmly.",
    pattern:
      /\b(account\s+(?:will\s+be\s+)?(?:blocked|suspended|frozen|deactivated|closed)|power\s+(?:will\s+be\s+)?disconnected|electricity\s+(?:supply\s+)?(?:will\s+be\s+)?disconnected|within\s+\d+\s*(?:hours?|hrs?|minutes?|mins?)|immediately|turant|band\s+ho\s+jayega)\b/i,
    negativeGuard: /\b(if\s+you\s+did\s+not\s+make\s+this|call\s+official\s+customer\s+care)\b/i,
  },
  {
    id: "kw_digital_arrest",
    title: "Digital arrest / fake law-enforcement coercion",
    severity: "critical",
    detail:
      "Indian police, CBI, NCB, ED, RBI, and Customs NEVER conduct 'digital arrests' or demand money/verification over WhatsApp/Skype video calls.",
    pattern:
      /\b(digital\s+arrest|arrest\s+warrant|non[-\s]?bailable|money\s+laundering|narcotics|cbi\s+officer|ncb\s+officer|cyber\s+cell\s+case|stay\s+on\s+(?:video\s+)?call|trai\s+(?:will\s+)?(?:block|disconnect))\b/i,
  },
  {
    id: "kw_credential_or_remote_app",
    title: "Request for OTP, UPI PIN, or remote-access app",
    severity: "critical",
    detail:
      "Legitimate banks or support staff never ask you to share an OTP, enter a UPI PIN to receive money, or install screen-sharing apps.",
    pattern:
      /\b(share\s+(?:the\s+)?otp|send\s+(?:the\s+)?otp|enter\s+(?:your\s+)?upi\s*pin|upi\s*pin\s+to\s+(?:receive|claim)|anydesk|teamviewer|quicksupport|rustdesk|download\s+apk|\.apk)\b/i,
    negativeGuard:
      /\b(do\s+not\s+share\s+(?:this\s+)?otp|never\s+share\s+(?:your\s+)?otp|don't\s+share\s+otp)\b/i,
  },
  {
    id: "kw_kyc_or_refund_lure",
    title: "Unsolicited KYC / PAN update or UPI refund lure",
    severity: "medium",
    detail:
      "Fake KYC expiry alerts and 'scan QR / click to claim refund' prompts are among India's top UPI fraud vectors.",
    pattern:
      /\b(update\s+(?:your\s+)?(?:kyc|pan)|kyc\s+(?:pending|expired|update)|claim\s+(?:your\s+)?(?:refund|cashback|reward|prize)|lottery\s+winner|pre[-\s]?approved\s+loan\s+disbursed)\b/i,
  },
];

export function runRuleEngine(params: { text?: string; url?: string }): RuleFinding[] {
  const combinedText = [params.text, params.url].filter(Boolean).join("\n");
  const urls = extractUrlsFromText(combinedText);
  if (params.url?.trim() && !urls.includes(params.url.trim())) {
    urls.unshift(params.url.trim());
  }

  const findings: RuleFinding[] = [];
  const seenKey = new Set<string>();

  const pushFinding = (f: RuleFinding) => {
    const key = `${f.id}:${f.matched ?? ""}`;
    if (seenKey.has(key)) return;
    seenKey.add(key);
    findings.push(f);
  };

  for (const url of urls) {
    for (const finding of analyzeSingleUrl(url)) {
      pushFinding(finding);
    }
  }

  for (const rule of KEYWORD_RULES) {
    const match = combinedText.match(rule.pattern);
    if (!match) continue;
    if (rule.negativeGuard && rule.negativeGuard.test(combinedText)) {
      continue;
    }
    pushFinding({
      id: rule.id,
      title: rule.title,
      severity: rule.severity,
      category: "keyword",
      detail: rule.detail,
      matched: match[0],
    });
  }

  return findings;
}

export function computeRuleOnlyRiskScore(findings: RuleFinding[]): number {
  const weights: Record<RuleSeverity, number> = {
    low: 12,
    medium: 24,
    high: 40,
    critical: 60,
  };
  const total = findings.reduce((acc, f) => acc + weights[f.severity], 0);
  return Math.min(95, total);
}
