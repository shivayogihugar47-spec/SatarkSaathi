"use client";

import { useState } from "react";
import {
  ChevronDown,
  ChevronUp,
  ExternalLink,
  PhoneCall,
  FileCheck2,
  ClipboardList,
  ListChecks,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  CYBERCRIME_ACKNOWLEDGMENT_NOTE,
  CYBERCRIME_AFTER_FILING,
  CYBERCRIME_FILING_STEPS,
  CYBERCRIME_PORTAL_URL,
  CYBERCRIME_PREPARATION,
  pick,
} from "@/lib/cybercrime-guide";
import type { SupportedLanguage } from "@/lib/scam/types";

interface CybercrimeFilingGuideProps {
  language: SupportedLanguage;
  /** When true, the guide is collapsed by default for lower-risk scans. */
  defaultOpen?: boolean;
  scanId?: string;
}

const SECTION_HEADINGS: Record<SupportedLanguage, { prep: string; steps: string; after: string; title: string; subtitle: string; openNow: string; call1930: string; expand: string; collapse: string }> = {
  en: {
    prep: "Before you start — have these ready",
    steps: "How to register a complaint on cybercrime.gov.in",
    after: "After you submit",
    title: "File a complaint on cybercrime.gov.in",
    subtitle: "A step-by-step walkthrough of the official National Cyber Crime Reporting Portal (NCRP). Filing does not guarantee recovery.",
    openNow: "Open cybercrime.gov.in",
    call1930: "Call 1930 first",
    expand: "Show full filing guide",
    collapse: "Hide filing guide",
  },
  hi: {
    prep: "शुरू करने से पहले — ये तैयार रखें",
    steps: "cybercrime.gov.in पर शिकायत कैसे दर्ज करें",
    after: "जमा करने के बाद",
    title: "cybercrime.gov.in पर शिकायत दर्ज करें",
    subtitle: "आधिकारिक राष्ट्रीय साइबर अपराध रिपोर्टिंग पोर्टल (NCRP) का चरण-दर-चरण मार्गदर्शन। शिकायत से वसूली की गारंटी नहीं है।",
    openNow: "cybercrime.gov.in खोलें",
    call1930: "पहले 1930 कॉल करें",
    expand: "पूरी गाइड दिखाएं",
    collapse: "गाइड छुपाएं",
  },
  kn: {
    prep: "ಪ್ರಾರಂಭಿಸುವ ಮುನ್ನ — ಇವನ್ನು ಸಿದ್ಧಪಡಿಸಿ",
    steps: "cybercrime.gov.in ನಲ್ಲಿ ದೂರು ಹೇಗೆ ಸಲ್ಲಿಸಬೇಕು",
    after: "ಸಲ್ಲಿಸಿದ ನಂತರ",
    title: "cybercrime.gov.in ನಲ್ಲಿ ದೂರು ಸಲ್ಲಿಸಿ",
    subtitle: "ಅಧಿಕೃತ ರಾಷ್ಟ್ರೀಯ ಸೈಬರ್ ಅಪರಾಧ ವರದಿ ಪೋರ್ಟಲ್ (NCRP) ನ ಹಂತ-ಹಂತ ಮಾರ್ಗದರ್ಶನ. ದೂರಿನಿಂದ ಮರುಪಡೆಯುವ ಖಾತರಿ ಇಲ್ಲ.",
    openNow: "cybercrime.gov.in ತೆರೆಯಿರಿ",
    call1930: "ಮೊದಲು 1930 ಗೆ ಕರೆ ಮಾಡಿ",
    expand: "ಪೂರ್ಣ ಮಾರ್ಗದರ್ಶನ ತೋರಿಸಿ",
    collapse: "ಮಾರ್ಗದರ್ಶನ ಮರೆಮಾಡಿ",
  },
};

export function CybercrimeFilingGuide({
  language,
  defaultOpen = true,
  scanId,
}: CybercrimeFilingGuideProps) {
  const labels = SECTION_HEADINGS[language];
  const [open, setOpen] = useState(defaultOpen);

  return (
    <Card className="border-[#0f4c81]/30 bg-gradient-to-br from-white to-[#0f4c81]/[0.04]">
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-2 text-slate-900">
          <FileCheck2 className="h-5 w-5 text-[#0f4c81]" />
          {labels.title}
        </CardTitle>
        <p className="text-xs text-slate-600">{labels.subtitle}</p>
      </CardHeader>

      <CardContent className="space-y-4">
        <div className="flex flex-wrap gap-2.5">
          <Button variant="destructive" asChild>
            <a href="tel:1930">
              <PhoneCall className="h-4 w-4" />
              {labels.call1930}
            </a>
          </Button>
          <Button variant="outline" asChild>
            <a
              href={CYBERCRIME_PORTAL_URL}
              target="_blank"
              rel="noopener noreferrer"
            >
              {labels.openNow}
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
          </Button>
          {scanId && (
            <Badge variant="outline" className="px-3 py-1.5">
              Scan: {scanId.slice(0, 8)}
            </Badge>
          )}
        </div>

        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0f4c81] hover:underline"
        >
          {open ? (
            <>
              <ChevronUp className="h-4 w-4" />
              {labels.collapse}
            </>
          ) : (
            <>
              <ChevronDown className="h-4 w-4" />
              {labels.expand}
            </>
          )}
        </button>

        {open && (
          <div className="space-y-5 pt-1">
            {/* Preparation */}
            <section className="space-y-2">
              <h3 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-slate-700">
                <ClipboardList className="h-4 w-4" />
                {labels.prep}
              </h3>
              <ul className="space-y-1.5 list-disc pl-5 text-xs sm:text-sm text-slate-800">
                {CYBERCRIME_PREPARATION.map((t, i) => (
                  <li key={i}>{pick(t, language)}</li>
                ))}
              </ul>
            </section>

            {/* Filing steps */}
            <section className="space-y-2">
              <h3 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-slate-700">
                <ListChecks className="h-4 w-4" />
                {labels.steps}
              </h3>
              <ol className="space-y-2.5">
                {CYBERCRIME_FILING_STEPS.map((step, i) => (
                  <li
                    key={i}
                    className="flex gap-3 rounded-lg border border-slate-200 bg-white p-3"
                  >
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#0f4c81] text-[11px] font-bold text-white">
                      {i + 1}
                    </span>
                    <div className="min-w-0">
                      <p className="text-xs sm:text-sm font-semibold text-slate-900">
                        {pick(step.title, language)}
                      </p>
                      <p className="text-xs sm:text-sm text-slate-600 mt-0.5 leading-relaxed">
                        {pick(step.detail, language)}
                      </p>
                    </div>
                  </li>
                ))}
              </ol>
            </section>

            {/* Acknowledgment note */}
            <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs sm:text-sm text-amber-950 flex items-start gap-2">
              <FileCheck2 className="h-4 w-4 shrink-0 mt-0.5" />
              <span>{pick(CYBERCRIME_ACKNOWLEDGMENT_NOTE, language)}</span>
            </div>

            {/* After filing */}
            <section className="space-y-2">
              <h3 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-slate-700">
                {labels.after}
              </h3>
              <ul className="space-y-1.5 list-disc pl-5 text-xs sm:text-sm text-slate-800">
                {CYBERCRIME_AFTER_FILING.map((t, i) => (
                  <li key={i}>{pick(t, language)}</li>
                ))}
              </ul>
            </section>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
