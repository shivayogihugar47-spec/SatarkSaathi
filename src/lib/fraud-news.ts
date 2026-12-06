import { XMLParser } from "fast-xml-parser";

export interface FraudNewsArticle {
  title: string;
  url: string;
  publisher: string;
  section: string;
  publishedAt: string;
}

export interface FraudNewsFeed {
  feedUrl: string;
  publisher: string;
  section: string;
  allowedHosts: string[];
}

const NEWS_FEEDS: FraudNewsFeed[] = [
  {
    feedUrl: "https://the420.in/category/cyber-crime/feed/",
    publisher: "The420",
    section: "Cyber Crime",
    allowedHosts: ["the420.in"],
  },
  {
    feedUrl: "https://the420.in/category/economic-fraud/feed/",
    publisher: "The420",
    section: "Economic Fraud",
    allowedHosts: ["the420.in"],
  },
  {
    feedUrl: "https://indianexpress.com/section/india/feed/",
    publisher: "The Indian Express",
    section: "India",
    allowedHosts: ["indianexpress.com"],
  },
  {
    feedUrl: "https://www.hindustantimes.com/feeds/rss/india-news/rssfeed.xml",
    publisher: "Hindustan Times",
    section: "India",
    allowedHosts: ["hindustantimes.com"],
  },
];

const RELEVANT_FRAUD_TERMS =
  /\b(?:fraud|fraudsters?|scam(?:mers?)?|phish(?:ing)?|upi|digital arrest|cyber[\s-]?crime|cyber[\s-]?fraud|online theft|mule accounts?)\b/i;
const MAX_ARTICLE_AGE_MS = 14 * 24 * 60 * 60 * 1000;
const MAX_FEED_BYTES = 2_000_000;
const MAX_ARTICLES = 5;
const REFRESH_SECONDS = 60 * 60;

const parser = new XMLParser({
  ignoreAttributes: true,
  removeNSPrefix: true,
  parseTagValue: false,
  trimValues: true,
});

function decodeCommonHtmlEntities(value: string): string {
  const namedEntities: Record<string, string> = {
    amp: "&",
    apos: "'",
    gt: ">",
    hellip: "…",
    ldquo: "“",
    lsquo: "‘",
    lt: "<",
    mdash: "—",
    nbsp: " ",
    ndash: "–",
    quot: '"',
    rdquo: "”",
    rsquo: "’",
  };

  return value.replace(
    /&(#x[\da-f]+|#\d+|[a-z]+);/gi,
    (entity, reference: string) => {
      if (reference.startsWith("#")) {
        const codePoint = reference[1]?.toLowerCase() === "x"
          ? Number.parseInt(reference.slice(2), 16)
          : Number.parseInt(reference.slice(1), 10);

        if (
          Number.isInteger(codePoint) &&
          codePoint > 0 &&
          codePoint <= 0x10ffff
        ) {
          return String.fromCodePoint(codePoint);
        }
        return entity;
      }

      return namedEntities[reference.toLowerCase()] ?? entity;
    }
  );
}

function asText(value: unknown): string {
  if (typeof value !== "string" && typeof value !== "number") return "";

  return decodeCommonHtmlEntities(
    String(value)
      .replace(/<[^>]*>/g, " ")
      .replace(/[\u200b-\u200f\ufeff]/g, "")
      .replace(/\s+/g, " ")
  ).trim();
}

function asItems(value: unknown): Record<string, unknown>[] {
  const items = Array.isArray(value) ? value : value ? [value] : [];
  return items.filter(
    (item): item is Record<string, unknown> =>
      typeof item === "object" && item !== null
  );
}

function isAllowedPublisherUrl(
  value: string,
  allowedHosts: string[]
): boolean {
  try {
    const url = new URL(value);
    return (
      url.protocol === "https:" &&
      allowedHosts.some(
        (host) => url.hostname === host || url.hostname.endsWith(`.${host}`)
      )
    );
  } catch {
    return false;
  }
}

export function parseFraudNewsFeed(
  xml: string,
  feed: FraudNewsFeed,
  now = Date.now()
): FraudNewsArticle[] {
  const parsed = parser.parse(xml) as {
    rss?: { channel?: { item?: unknown } };
  };
  const items = asItems(parsed.rss?.channel?.item);

  return items.flatMap((item) => {
    const title = asText(item.title);
    const description = asText(item.description);
    const url = asText(item.link);
    const publishedAt = asText(item.pubDate);
    const publishedTimestamp = Date.parse(publishedAt);

    if (
      !title ||
      !RELEVANT_FRAUD_TERMS.test(`${title} ${description}`) ||
      !isAllowedPublisherUrl(url, feed.allowedHosts) ||
      !Number.isFinite(publishedTimestamp) ||
      now - publishedTimestamp > MAX_ARTICLE_AGE_MS ||
      publishedTimestamp - now > 2 * 60 * 60 * 1000
    ) {
      return [];
    }

    return [
      {
        title,
        url,
        publisher: feed.publisher,
        section: feed.section,
        publishedAt: new Date(publishedTimestamp).toISOString(),
      },
    ];
  });
}

async function fetchFeed(feed: FraudNewsFeed): Promise<FraudNewsArticle[]> {
  try {
    const response = await fetch(feed.feedUrl, {
      headers: {
        Accept: "application/rss+xml, application/xml, text/xml",
        "User-Agent": "SatarkSaathi/1.0 (+https://satarksaathi.vercel.app)",
      },
      next: { revalidate: REFRESH_SECONDS },
      signal: AbortSignal.timeout(6500),
    });

    if (!response.ok) return [];

    const contentLength = Number(response.headers.get("content-length"));
    if (Number.isFinite(contentLength) && contentLength > MAX_FEED_BYTES) {
      return [];
    }

    const xml = await response.text();
    if (xml.length > MAX_FEED_BYTES) return [];

    return parseFraudNewsFeed(xml, feed);
  } catch {
    return [];
  }
}

export async function getLatestFraudNews(): Promise<FraudNewsArticle[]> {
  const results = await Promise.allSettled(NEWS_FEEDS.map(fetchFeed));
  const articles = results.flatMap((result) =>
    result.status === "fulfilled" ? result.value : []
  );
  const seen = new Set<string>();

  return articles
    .sort(
      (first, second) =>
        Date.parse(second.publishedAt) - Date.parse(first.publishedAt)
    )
    .filter((article) => {
      const key = article.title
        .toLowerCase()
        .replace(/[^\p{L}\p{N}]+/gu, " ")
        .trim();
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    })
    .slice(0, MAX_ARTICLES);
}
