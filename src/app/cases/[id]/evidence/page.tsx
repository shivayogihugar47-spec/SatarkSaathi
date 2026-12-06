import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ArrowLeft, ShieldCheck } from "lucide-react";
import { Navbar } from "@/components/navbar";
import { PrintButton } from "@/components/print-button";
import { Button } from "@/components/ui/button";
import { getServerSession } from "@/lib/auth-helpers";
import { getUserCaseDetail } from "@/lib/cases/service";
import {
  getIncidentConfig,
  type EvidenceBlock,
  type IncidentContext,
  type LocalizedText,
} from "@/lib/incident-types";
import { getUserLanguageSetting } from "@/lib/scam/service";
import type { SupportedLanguage } from "@/lib/scam/types";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Evidence Pack",
};

const INDEPENDENCE_DISCLAIMER =
  "Satark Saathi is an independent project and is not affiliated with or endorsed by the Government of India or any government agency. For official help call 1930 or visit cybercrime.gov.in.";

function localize(text: LocalizedText, language: SupportedLanguage): string {
  return text[language] || text.en;
}

function EvidenceBlocks({
  blocks,
  language,
}: {
  blocks: EvidenceBlock[];
  language: SupportedLanguage;
}) {
  return (
    <>
      {blocks.map((block, i) => {
        if (block.type === "kv") {
          return (
            <dl
              key={i}
              className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-2 text-sm"
            >
              {block.items.map((item, j) => (
                <div
                  key={j}
                  className="flex justify-between gap-4 border-b border-slate-100 py-1"
                >
                  <dt className="text-slate-500">{localize(item.label, language)}:</dt>
                  <dd
                    className={`font-semibold text-slate-900 text-right break-words ${
                      item.mono ? "font-mono" : ""
                    }`}
                  >
                    {item.value}
                  </dd>
                </div>
              ))}
            </dl>
          );
        }

        if (block.type === "paragraph") {
          return (
            <p key={i} className="text-xs text-slate-600">
              {block.text}
            </p>
          );
        }

        if (block.type === "pre") {
          return (
            <div
              key={i}
              className="rounded border border-slate-200 bg-slate-50 p-3 text-xs sm:text-sm text-slate-800 whitespace-pre-wrap font-mono"
            >
              {block.text}
            </div>
          );
        }

        // list
        return (
          <ul key={i} className="space-y-1.5 text-xs sm:text-sm text-slate-800">
            {block.items.map((item, j) => (
              <li key={j}>{item}</li>
            ))}
          </ul>
        );
      })}
    </>
  );
}

export default async function CaseEvidencePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const session = await getServerSession();
  if (!session?.user) {
    redirect("/sign-in?callbackUrl=/cases");
  }

  const { id } = await params;
  const [detail, languageSetting] = await Promise.all([
    getUserCaseDetail(session.user.id, id),
    getUserLanguageSetting(session.user.id),
  ]);

  if (!detail) {
    notFound();
  }

  const { caseRecord, steps, linkedScan } = detail;
  const extracted = caseRecord.extracted;
  const language: SupportedLanguage = extracted.language || languageSetting;
  const cfg = getIncidentConfig(extracted.incidentType);

  const context: IncidentContext = {
    incidentType: extracted.incidentType,
    answers: extracted.answers,
    paidAtIso: new Date(caseRecord.paidAt).toISOString(),
    rawSourceText: extracted.rawSourceText || linkedScan?.inputText || "",
    phoneNumbers: extracted.phoneNumbers,
    domains: extracted.domains,
    caseId: caseRecord.id,
    createdAtIso: new Date(caseRecord.createdAt).toISOString(),
    steps: steps.map((s) => ({
      stepKey: s.stepKey,
      title: s.title,
      done: s.done,
      doneAt: s.doneAt ? new Date(s.doneAt).toISOString() : null,
    })),
    language,
  };

  return (
    <div className="min-h-screen flex flex-col bg-white print:bg-white">
      <Navbar
        user={{
          id: session.user.id,
          name: session.user.name,
          email: session.user.email,
        }}
        language={languageSetting}
      />

      <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-8 sm:px-6 print:p-0">
        {/* Non-print toolbar */}
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3 print:hidden">
          <Button variant="outline" size="sm" asChild>
            <Link href={`/cases/${caseRecord.id}`}>
              <ArrowLeft className="h-4 w-4" />
              Back to Golden Hour Case
            </Link>
          </Button>
          <PrintButton />
        </div>

        {/* Printable Document */}
        <article className="space-y-6 rounded-xl border border-slate-300 bg-white p-6 sm:p-8 print:border-0 print:p-0">
          <header className="border-b border-slate-300 pb-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#0f4c81] text-white print:border print:border-slate-800 print:text-slate-900 print:bg-white">
                <ShieldCheck className="h-6 w-6" />
              </div>
              <div>
                <h1 className="text-xl font-bold text-slate-900">
                  Satark Saathi — Cyber Fraud Evidence Pack
                </h1>
                <p className="text-xs text-slate-500">
                  {localize(cfg.label, language)} · Case ID: {caseRecord.id}
                </p>
              </div>
            </div>
            <div className="text-xs text-slate-600 sm:text-right">
              <p>Prepared for: {session.user.name || session.user.email}</p>
              <p>Generated: {new Date().toLocaleString("en-IN", { timeZone: "Asia/Kolkata" })} IST</p>
            </div>
          </header>

          {/* Disclaimer */}
          <div className="rounded-lg border border-amber-300 bg-amber-50 p-3 text-xs text-amber-950">
            <strong>Disclaimer:</strong> This evidence pack is a user-assisted summary prepared to help you file complaints on 1930, cybercrime.gov.in, or with your bank. It is <strong>not</strong> a legal document, forensic certificate, or official police FIR. {localize(cfg.disclaimer, language)}
          </div>

          {/* Incident-specific sections, rendered in config order */}
          {cfg.evidenceSections.map((section, index) => {
            const blocks = section.build(context, language);
            return (
              <section key={section.key} className="space-y-2">
                <h2 className="text-sm font-bold uppercase tracking-wider text-slate-700 border-b border-slate-200 pb-1">
                  {index + 1}. {localize(section.heading, language)}
                </h2>
                <EvidenceBlocks blocks={blocks} language={language} />
              </section>
            );
          })}

          <footer className="border-t border-slate-300 pt-4 text-xs leading-5 text-slate-600 print:text-slate-800">
            {INDEPENDENCE_DISCLAIMER}
          </footer>
        </article>
      </main>
    </div>
  );
}
