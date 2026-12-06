import { ArrowUpRight, Newspaper } from "lucide-react";
import {
  type FraudNewsArticle,
} from "@/lib/fraud-news";

const PUBLISHER_PAGES = [
  {
    name: "The420 · Cyber Crime",
    url: "https://the420.in/category/cyber-crime/",
  },
  {
    name: "The420 · Economic Fraud",
    url: "https://the420.in/category/economic-fraud/",
  },
  {
    name: "The Indian Express",
    url: "https://indianexpress.com/about/cyber-fraud/",
  },
  {
    name: "Hindustan Times",
    url: "https://www.hindustantimes.com/topic/cyber-fraud",
  },
];

function publishedDate(article: FraudNewsArticle): string {
  return new Intl.DateTimeFormat("en-IN", {
    day: "numeric",
    month: "short",
    timeZone: "Asia/Kolkata",
  }).format(new Date(article.publishedAt));
}

function NewsCard({
  article,
  index,
}: {
  article: FraudNewsArticle;
  index: number;
}) {
  return (
    <article className="flex min-h-52 flex-col border-t-2 border-slate-800 bg-white p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="font-mono text-[9px] font-bold uppercase tracking-[0.14em] text-[#d71920]">
          {article.publisher} · {article.section}
        </span>
        <time
          dateTime={article.publishedAt}
          className="font-mono text-[9px] uppercase tracking-wide text-slate-500"
        >
          {publishedDate(article)}
        </time>
      </div>
      <span
        aria-hidden="true"
        className="mt-5 font-mono text-3xl font-black text-[#0f4c81]/25"
      >
        0{index + 1}
      </span>
      <h3 className="mt-2 flex-1 font-serif text-lg font-bold leading-snug text-[#12253c]">
        <a
          href={article.url}
          target="_blank"
          rel="noopener noreferrer"
          className="break-words decoration-[#d71920] decoration-2 underline-offset-4 hover:underline focus-visible:underline"
        >
          {article.title}
        </a>
      </h3>
      <a
        href={article.url}
        target="_blank"
        rel="noopener noreferrer"
        aria-label={`Read “${article.title}” at ${article.publisher}`}
        className="mt-5 inline-flex items-center gap-1.5 text-xs font-bold text-[#0f4c81] hover:underline"
      >
        Read at {article.publisher}
        <ArrowUpRight className="h-3.5 w-3.5" />
      </a>
    </article>
  );
}

export async function FraudNewsDesk({
  articlesPromise,
}: {
  articlesPromise: Promise<FraudNewsArticle[]>;
}) {
  const articles = await articlesPromise;

  return (
    <section
      aria-labelledby="fraud-news-title"
      className="border-y border-slate-300 bg-[#f4f6f9]"
    >
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-14">
        <div className="flex flex-col gap-4 border-b-2 border-slate-800 pb-5 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="flex items-center gap-2 font-mono text-[10px] font-bold uppercase tracking-[0.16em] text-[#d71920]">
              <Newspaper className="h-3.5 w-3.5" />
              The daily fraud desk · India
            </p>
            <h2
              id="fraud-news-title"
              className="mt-2 font-serif text-3xl font-bold tracking-[-0.04em] text-[#12253c] sm:text-4xl"
            >
              The latest reports.
            </h2>
            <p className="mt-2 max-w-2xl text-xs leading-5 text-slate-600">
              Recent fraud and cybercrime coverage from Indian publishers.
              Headlines link to the original reporting.
            </p>
          </div>
          <span className="w-fit border border-slate-300 bg-white px-3 py-2 font-mono text-[9px] font-bold uppercase tracking-[0.12em] text-[#0f4c81]">
            Publisher feeds · checked hourly
          </span>
        </div>

        {articles.length > 0 ? (
          <div className="grid gap-4 pt-5 sm:grid-cols-2 lg:grid-cols-3">
            {articles.map((article, index) => (
              <NewsCard
                key={`${article.url}-${article.publishedAt}`}
                article={article}
                index={index}
              />
            ))}
          </div>
        ) : (
          <div className="border-b border-slate-300 py-6">
            <p className="font-serif text-lg font-bold text-[#12253c]">
              The live feed is unavailable right now.
            </p>
            <p className="mt-1 text-xs leading-5 text-slate-600">
              Open a publisher&apos;s cyber-fraud coverage directly:
            </p>
            <div className="mt-4 flex flex-wrap gap-x-5 gap-y-3">
              {PUBLISHER_PAGES.map((publisher) => (
                <a
                  key={publisher.name}
                  href={publisher.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-xs font-bold text-[#0f4c81] hover:underline"
                >
                  {publisher.name}
                  <ArrowUpRight className="h-3 w-3" />
                </a>
              ))}
            </div>
          </div>
        )}

        <p className="mt-4 text-[10px] leading-4 text-slate-500">
          Independent news coverage, not official advisories. Reporting and
          headlines belong to their publishers; verify important safety
          guidance with official sources.
        </p>
      </div>
    </section>
  );
}

export function FraudNewsDeskSkeleton() {
  return (
    <section
      aria-labelledby="fraud-news-loading-title"
      aria-busy="true"
      className="border-y border-slate-300 bg-[#f4f6f9]"
    >
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-14">
        <p className="font-mono text-[10px] font-bold uppercase tracking-[0.16em] text-[#d71920]">
          The daily fraud desk · India
        </p>
        <h2
          id="fraud-news-loading-title"
          className="mt-2 font-serif text-3xl font-bold text-[#12253c] sm:text-4xl"
        >
          Checking the latest publisher feeds…
        </h2>
        <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 3 }, (_, index) => (
            <div
              key={index}
              className="min-h-40 border-t-2 border-slate-300 bg-white p-5"
            >
              <div className="h-3 w-2/5 bg-slate-200" />
              <div className="mt-7 h-4 w-full bg-slate-200" />
              <div className="mt-2 h-4 w-4/5 bg-slate-200" />
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
