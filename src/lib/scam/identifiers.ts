import type { ExtractedIdentifier } from "./types";

const OFFICIAL_HELPLINE_NUMBERS = new Set([
  "1930",
  "112",
  "100",
  "1091",
  "14404",
  "1800112211",
  "18004253800",
]);

const URL_REGEX =
  /\b(?:https?:\/\/|www\.)[^\s<>"'()]+|(?:[a-zA-Z0-9-]+\.)+(?:com|in|co\.in|org\.in|gov\.in|nic\.in|net|org|xyz|top|buzz|tk|ml|ga|cf|gq|click|link|vip|icu|work|loan|win|pw|cfd|sbs|info|online|site|ly|gy|gl|at|gd|cc|club)(?:\/[^\s<>"'()]*)?/gi;

const UPI_REGEX = /\b([a-zA-Z0-9][a-zA-Z0-9._-]{1,63})@([a-zA-Z][a-zA-Z0-9]{1,31})\b/g;

// Matches Indian mobile numbers (+91 / 91 / 0 / bare 10 digits starting with 6-9)
// and international numbers starting with + followed by 8-14 digits.
const INDIAN_PHONE_REGEX =
  /(?<![\dA-Za-z])(?:\+?91[\s.-]?|0)?([6-9]\d{4}[\s.-]?\d{5})(?!\d)/g;
const INTL_PHONE_REGEX = /(?<![\dA-Za-z])(\+(?!91\b)[1-9]\d{7,14})(?!\d)/g;

const ACCOUNT_REGEX =
  /\b(?:a\/c|acct|account(?:\s*(?:no|number|#))?)[:\s.-]*([0-9]{9,18})\b/gi;

function cleanTrailingPunctuation(raw: string): string {
  return raw.replace(/[),.;:!?'"\]]+$/, "");
}

export function extractUrlsFromText(text: string): string[] {
  if (!text) return [];
  const seen = new Set<string>();
  const urls: string[] = [];

  for (const match of text.matchAll(URL_REGEX)) {
    const rawMatch = match[0];
    const matchIndex = match.index ?? 0;
    const prevChar = matchIndex > 0 ? text[matchIndex - 1] : "";

    // Skip domain part of email addresses like help@gmail.com or user@sbi.co.in
    if (prevChar === "@" && !/^https?:\/\//i.test(rawMatch)) {
      continue;
    }

    const cleaned = cleanTrailingPunctuation(rawMatch.trim());
    if (!cleaned) continue;
    if (cleaned.includes("@") && !/^https?:\/\//i.test(cleaned)) {
      continue;
    }
    if (!seen.has(cleaned)) {
      seen.add(cleaned);
      urls.push(cleaned);
    }
  }
  return urls;
}

export function normalizeDomainFromUrl(rawUrl: string): string | null {
  try {
    const withProtocol = /^https?:\/\//i.test(rawUrl) ? rawUrl : `https://${rawUrl}`;
    const parsed = new URL(withProtocol);
    const host = parsed.hostname.toLowerCase().replace(/^www\./, "").replace(/\.$/, "");
    if (!host || !host.includes(".")) {
      // Allow IPv4 hosts as well
      if (/^\d{1,3}(?:\.\d{1,3}){3}$/.test(host)) {
        return host;
      }
      return null;
    }
    return host;
  } catch {
    return null;
  }
}

export function extractIdentifiers(text: string, explicitUrl?: string): ExtractedIdentifier[] {
  const combinedText = [text, explicitUrl].filter(Boolean).join("\n");
  const results: ExtractedIdentifier[] = [];
  const dedupe = new Set<string>();

  const pushUnique = (item: ExtractedIdentifier) => {
    const key = `${item.kind}:${item.valueNormalized}`;
    if (dedupe.has(key)) return;
    dedupe.add(key);
    results.push(item);
  };

  // 1. Extract URLs & Domains (also collect raw URLs to avoid confusing URL @userinfo with UPI IDs)
  const urls = extractUrlsFromText(combinedText);
  if (explicitUrl?.trim()) {
    const cleanedExplicit = cleanTrailingPunctuation(explicitUrl.trim());
    if (cleanedExplicit && !urls.includes(cleanedExplicit)) {
      urls.unshift(cleanedExplicit);
    }
  }

  for (const u of urls) {
    const domain = normalizeDomainFromUrl(u);
    if (domain) {
      pushUnique({
        kind: "domain",
        raw: u,
        valueNormalized: domain,
      });
    }
  }

  // 2. Extract UPI IDs (mask out URL substrings so https://sbi.co.in@evil.com isn't parsed as UPI)
  let textWithoutUrls = combinedText;
  for (const u of urls) {
    textWithoutUrls = textWithoutUrls.split(u).join(" ");
  }

  for (const match of textWithoutUrls.matchAll(UPI_REGEX)) {
    const full = match[0];
    const handle = match[2].toLowerCase();
    // Exclude obvious non-UPI suffixes or trailing dot-less typos if needed;
    // Note: regex only matches letters/digits without dots after @, which excludes standard emails like @gmail.com.
    // Still exclude common top-level handles if immediately followed by a dot in original text.
    const idx = match.index ?? 0;
    const nextChar = textWithoutUrls[idx + full.length];
    if (nextChar === ".") {
      continue;
    }
    if (handle.length < 2) continue;
    pushUnique({
      kind: "upi",
      raw: full,
      valueNormalized: full.toLowerCase(),
    });
  }

  // 3. Extract Phone numbers
  for (const match of textWithoutUrls.matchAll(INDIAN_PHONE_REGEX)) {
    const digits = match[1].replace(/[^\d]/g, "");
    if (digits.length !== 10) continue;
    if (OFFICIAL_HELPLINE_NUMBERS.has(digits)) continue;
    pushUnique({
      kind: "phone",
      raw: match[0].trim(),
      valueNormalized: `+91${digits}`,
    });
  }

  for (const match of textWithoutUrls.matchAll(INTL_PHONE_REGEX)) {
    const normalized = `+${match[1].replace(/[^\d]/g, "")}`;
    if (normalized.length < 9 || normalized.length > 16) continue;
    pushUnique({
      kind: "phone",
      raw: match[0].trim(),
      valueNormalized: normalized,
    });
  }

  // 4. Extract explicitly labeled bank account numbers
  for (const match of textWithoutUrls.matchAll(ACCOUNT_REGEX)) {
    const digits = match[1].replace(/[^\d]/g, "");
    if (digits.length >= 9 && digits.length <= 18) {
      pushUnique({
        kind: "account",
        raw: match[0].trim(),
        valueNormalized: digits,
      });
    }
  }

  return results;
}
