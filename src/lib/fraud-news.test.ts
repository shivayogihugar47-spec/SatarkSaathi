import { describe, expect, it } from "vitest";
import {
  parseFraudNewsFeed,
  type FraudNewsFeed,
} from "./fraud-news";

const TEST_FEED: FraudNewsFeed = {
  feedUrl: "https://the420.in/category/cyber-crime/feed/",
  publisher: "The420",
  section: "Cyber Crime",
  allowedHosts: ["the420.in"],
};

function rssItem({
  title,
  link,
  pubDate,
  description = "",
}: {
  title: string;
  link: string;
  pubDate: string;
  description?: string;
}) {
  return `<item><title>${title}</title><link>${link}</link><pubDate>${pubDate}</pubDate><description>${description}</description></item>`;
}

describe("parseFraudNewsFeed", () => {
  const now = Date.parse("2026-12-06T12:00:00.000Z");

  it("returns recent, relevant headlines with trusted publisher attribution", () => {
    const xml = `<rss><channel>
      ${rssItem({
        title: "Digital Arrest Scam Reported in Bengaluru",
        link: "https://the420.in/bengaluru-digital-arrest-scam/",
        pubDate: "Sun, 06 Dec 2026 10:00:00 GMT",
      })}
      ${rssItem({
        title: "A harmless local event",
        link: "https://the420.in/local-event/",
        pubDate: "Sun, 06 Dec 2026 09:00:00 GMT",
      })}
    </channel></rss>`;

    expect(parseFraudNewsFeed(xml, TEST_FEED, now)).toEqual([
      {
        title: "Digital Arrest Scam Reported in Bengaluru",
        url: "https://the420.in/bengaluru-digital-arrest-scam/",
        publisher: "The420",
        section: "Cyber Crime",
        publishedAt: "2026-12-06T10:00:00.000Z",
      },
    ]);
  });

  it("rejects non-HTTPS, off-publisher, stale, and future article links", () => {
    const xml = `<rss><channel>
      ${rssItem({
        title: "UPI Fraud Reported",
        link: "https://evil.example/upi-fraud",
        pubDate: "Sun, 06 Dec 2026 10:00:00 GMT",
      })}
      ${rssItem({
        title: "Cyber Fraud Reported",
        link: "http://the420.in/cyber-fraud",
        pubDate: "Sun, 06 Dec 2026 10:00:00 GMT",
      })}
      ${rssItem({
        title: "Old phishing fraud",
        link: "https://the420.in/old-phishing/",
        pubDate: "Mon, 01 Jan 2024 10:00:00 GMT",
      })}
      ${rssItem({
        title: "Future scam report",
        link: "https://the420.in/future-scam/",
        pubDate: "Mon, 07 Dec 2026 10:00:00 GMT",
      })}
    </channel></rss>`;

    expect(parseFraudNewsFeed(xml, TEST_FEED, now)).toEqual([]);
  });

  it("decodes common publisher entities without returning descriptions", () => {
    const xml = `<rss><channel>${rssItem({
      title: "Bank&#8217;s fraud alert",
      link: "https://the420.in/banks-fraud-alert/",
      pubDate: "Sun, 06 Dec 2026 10:00:00 GMT",
      description: "A scam warning with an OTP request.",
    })}</channel></rss>`;

    const [article] = parseFraudNewsFeed(xml, TEST_FEED, now);
    expect(article.title).toBe("Bank’s fraud alert");
    expect(article).not.toHaveProperty("description");
  });
});
