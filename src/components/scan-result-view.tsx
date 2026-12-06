"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import {
  ShieldCheck,
  ShieldAlert,
  AlertTriangle,
  Copy,
  Check,
  ExternalLink,
  PhoneCall,
  Cpu,
  Users,
  CheckCircle2,
  Info,
  Loader2,
  Clock,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { CybercrimeFilingGuide } from "@/components/cybercrime-filing-guide";
import { ScanFollowUp } from "@/components/scan-follow-up";
import { HighlightedText } from "@/components/highlighted-text";
import { RiskGauge } from "@/components/risk-gauge";
import { UI_COPY } from "@/lib/i18n";
import type {
  IdentifierReportMatch,
  ScamVerdict,
  StoredScanResult,
  SupportedLanguage,
} from "@/lib/scam/types";

export interface ScanRecordView {
  id: string;
  inputType: string;
  inputText: string;
  language: string;
  verdict: string;
  riskScore: number;
  scamType: string;
  tactics: string[];
  result: StoredScanResult;
  createdAt: string | Date;
}

interface ScanResultViewProps {
  scan: ScanRecordView;
  language: SupportedLanguage;
  onIdentifiersUpdated?: (updated: IdentifierReportMatch[]) => void;
}

const SEVERITY_BADGE: Record<string, "default" | "suspicious" | "scam" | "trust"> = {
  low: "default",
  medium: "suspicious",
  high: "scam",
  critical: "scam",
};

export function ScanResultView({
  scan,
  language,
  onIdentifiersUpdated,
}: ScanResultViewProps) {
  const copy = UI_COPY[language];
  const { ai, ruleFindings, identifiers, usedFallback, guidanceNote } = scan.result;
  const verdict = (ai.verdict || scan.verdict) as ScamVerdict;

  const [checkedSteps, setCheckedSteps] = useState<Record<number, boolean>>({});
  const [copied, setCopied] = useState(false);
  const copyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
    };
  }, []);
  const [exposureChoice, setExposureChoice] = useState<"none" | "no" | null>(null);
  const [selectedIds, setSelectedIds] = useState<Record<string, boolean>>(() => {
    const initial: Record<string, boolean> = {};
    for (const item of identifiers ?? []) {
      initial[`${item.kind}:${item.valueNormalized}`] = true;
    }
    return initial;
  });
  const [submittingIds, setSubmittingIds] = useState(false);
  const [reportSuccess, setReportSuccess] = useState(false);
  const [reportError, setReportError] = useState<string | null>(null);

  const verdictBadge =
    verdict === "scam" ? (
      <Badge variant="scam" className="px-3 py-1 text-sm font-semibold">
        <ShieldAlert className="h-4 w-4" />
        {copy.verdictScam}
      </Badge>
    ) : verdict === "suspicious" ? (
      <Badge variant="suspicious" className="px-3 py-1 text-sm font-semibold">
        <AlertTriangle className="h-4 w-4" />
        {copy.verdictSuspicious}
      </Badge>
    ) : (
      <Badge variant="safe" className="px-3 py-1 text-sm font-semibold">
        <ShieldCheck className="h-4 w-4" />
        {copy.verdictSafe}
      </Badge>
    );

  async function handleCopyReply() {
    if (!ai.safe_reply) return;
    try {
      await navigator.clipboard.writeText(ai.safe_reply);
      setCopied(true);
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
      copyTimerRef.current = setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard fallback ignored if blocked
    }
  }

  async function handleSubmitIdentifiers() {
    setReportError(null);
    const chosen = (identifiers ?? [])
      .filter((item) => selectedIds[`${item.kind}:${item.valueNormalized}`])
      .map((item) => ({
        kind: item.kind,
        valueNormalized: item.valueNormalized,
      }));

    if (chosen.length === 0) {
      setReportError("Please select at least one identifier to report.");
      return;
    }

    setSubmittingIds(true);
    try {
      const res = await fetch("/api/identifiers/report", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ scanId: scan.id, identifiers: chosen }),
      });
      const data = await res.json();
      if (!res.ok) {
        setReportError(data.error || "Could not submit identifiers.");
        return;
      }
      setReportSuccess(true);
      if (data.updated && onIdentifiersUpdated) {
        onIdentifiersUpdated(data.updated);
      }
    } catch {
      setReportError("Network error while updating shared warning list.");
    } finally {
      setSubmittingIds(false);
    }
  }

  return (
    <div className="space-y-5">
      {/* Top Verdict Summary + Animated Gauge */}
      <Card
        className={
          verdict === "scam"
            ? "border-red-200 bg-gradient-to-br from-white to-red-50/40"
            : verdict === "suspicious"
              ? "border-amber-200 bg-gradient-to-br from-white to-amber-50/40"
              : "border-emerald-200 bg-gradient-to-br from-white to-emerald-50/40"
        }
      >
        <CardContent className="p-5 sm:p-6">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-6">
            <div className="space-y-3 flex-1">
              <div className="flex flex-wrap items-center gap-2.5">
                {verdictBadge}
                <Badge variant="trust" className="capitalize">
                  {ai.scam_type}
                </Badge>
                <Badge variant="outline">
                  {copy.confidenceLabel}: {ai.confidence}%
                </Badge>
              </div>

              {usedFallback && (
                <div className="flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900">
                  <Info className="h-4 w-4 shrink-0 mt-0.5" />
                  <span>
                    AI analysis fell back to Satark Saathi&apos;s deterministic rule engine for this scan.
                  </span>
                </div>
              )}

              {/* Tactic chips */}
              {ai.tactics.length > 0 && (
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wide text-slate-500 mb-2">
                    {copy.tacticsTitle}
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {ai.tactics.map((tactic, idx) => (
                      <Badge key={idx} variant="default" className="bg-slate-100 text-slate-800">
                        {tactic}
                      </Badge>
                    ))}
                  </div>
                </div>
              )}

              <p className="flex items-start gap-1.5 text-xs text-slate-500 pt-1">
                <Info className="h-3.5 w-3.5 mt-0.5 shrink-0 text-[#0f4c81]" />
                <span>{guidanceNote || copy.guidanceDisclaimer}</span>
              </p>
            </div>

            <div className="shrink-0 rounded-xl border border-slate-200/80 bg-white px-5 py-3 shadow-2xs">
              <RiskGauge
                score={ai.risk_score}
                verdict={verdict}
                label={copy.riskScoreLabel}
              />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Start personalized follow-up immediately after the verdict */}
      {(verdict === "scam" || verdict === "suspicious") && (
        <ScanFollowUp scanId={scan.id} />
      )}

      {/* Detailed cybercrime.gov.in filing guide — shown for scam / high-risk scans */}
      {(verdict === "scam" || ai.risk_score >= 70) && (
        <CybercrimeFilingGuide language={language} defaultOpen scanId={scan.id} />
      )}

      {/* AI Explanation + Rule Engine Findings Side-by-Side */}
      <div className="grid gap-5 lg:grid-cols-2">
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-slate-900">
              <ShieldCheck className="h-4 w-4 text-[#0f4c81]" />
              {copy.explanationTitle}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <p className="text-sm leading-relaxed text-slate-700 whitespace-pre-line">
              {ai.explanation}
            </p>

            {ai.red_flags.length > 0 && (
              <div className="space-y-2 border-t border-slate-100 pt-3">
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                  Red Flags Explained
                </p>
                <ul className="space-y-2">
                  {ai.red_flags.map((rf, i) => (
                    <li
                      key={i}
                      className="rounded-lg border border-red-100 bg-red-50/60 p-2.5 text-xs"
                    >
                      <span className="font-semibold text-red-900 block">
                        &ldquo;{rf.quote_from_input}&rdquo;
                      </span>
                      <span className="text-slate-700 mt-0.5 block">
                        {rf.why_risky}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </CardContent>
        </Card>

        <div className="space-y-5">
          {/* Rule Engine Findings */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center gap-2 text-slate-900">
                <Cpu className="h-4 w-4 text-[#0f4c81]" />
                {copy.ruleFindingsTitle}
              </CardTitle>
            </CardHeader>
            <CardContent>
              {ruleFindings.length === 0 ? (
                <p className="text-sm text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-lg px-3 py-2.5">
                  {copy.noRuleFindings}
                </p>
              ) : (
                <ul className="space-y-2.5">
                  {ruleFindings.map((finding, idx) => (
                    <li
                      key={`${finding.id}-${idx}`}
                      className="rounded-lg border border-slate-200 bg-slate-50/70 p-3 text-xs space-y-1"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-slate-900">
                          {finding.title}
                        </span>
                        <Badge
                          variant={SEVERITY_BADGE[finding.severity] ?? "default"}
                          className="uppercase text-[10px]"
                        >
                          {finding.severity}
                        </Badge>
                      </div>
                      <p className="text-slate-600">{finding.detail}</p>
                      {finding.matched && (
                        <p className="font-mono text-[11px] text-slate-700 bg-white border border-slate-200 rounded px-2 py-0.5 inline-block">
                          {finding.matched}
                        </p>
                      )}
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>

          {/* Extracted Identifiers & Community Reports */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center gap-2 text-slate-900">
                <Users className="h-4 w-4 text-[#0f4c81]" />
                {copy.communityReportsTitle}
              </CardTitle>
            </CardHeader>
            <CardContent>
              {identifiers.length === 0 ? (
                <p className="text-sm text-slate-500">
                  No UPI IDs, phone numbers, domains, or account numbers extracted.
                </p>
              ) : (
                <ul className="space-y-2">
                  {identifiers.map((item) => (
                    <li
                      key={`${item.kind}:${item.valueNormalized}`}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-200 px-3 py-2 text-xs"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <Badge variant="outline" className="uppercase text-[10px]">
                          {item.kind}
                        </Badge>
                        <span className="font-mono font-medium text-slate-900 truncate">
                          {item.valueNormalized}
                        </span>
                      </div>
                      {item.reportCount > 0 ? (
                        <Badge variant="scam">
                          {copy.reportedTimes(item.reportCount)}
                        </Badge>
                      ) : (
                        <span className="text-slate-500">
                          {copy.notReportedYet}
                        </span>
                      )}
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Original / Extracted Text with Highlighted Red Flags */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle>{copy.highlightedTitle}</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-4">
            <HighlightedText text={scan.inputText} redFlags={ai.red_flags} />
          </div>
        </CardContent>
      </Card>

      {/* What to do now + Safe Reply */}
      <div className="grid gap-5 lg:grid-cols-2">
        <Card>
          <CardHeader className="pb-3">
            <CardTitle>{copy.checklistTitle}</CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="space-y-2.5">
              {ai.what_to_do_now.map((step, idx) => (
                <li key={idx} className="flex items-start gap-2.5">
                  <Checkbox
                    id={`step-${idx}`}
                    checked={Boolean(checkedSteps[idx])}
                    onCheckedChange={(val) =>
                      setCheckedSteps((prev) => ({
                        ...prev,
                        [idx]: Boolean(val),
                      }))
                    }
                    className="mt-0.5"
                  />
                  <label
                    htmlFor={`step-${idx}`}
                    className={`text-sm leading-snug cursor-pointer ${
                      checkedSteps[idx]
                        ? "line-through text-slate-400"
                        : "text-slate-700"
                    }`}
                  >
                    {step}
                  </label>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle>{copy.safeReplyTitle}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="rounded-lg border border-teal-200 bg-teal-50/50 p-3.5 text-sm text-slate-800">
              {ai.safe_reply}
            </div>
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={handleCopyReply}
            >
              {copied ? (
                <>
                  <Check className="h-4 w-4 text-emerald-700" />
                  {copy.copiedReply}
                </>
              ) : (
                <>
                  <Copy className="h-4 w-4" />
                  {copy.copyReply}
                </>
              )}
            </Button>
          </CardContent>
        </Card>
      </div>

      {/* Official Indian Reporting Channels */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle>{copy.officialHelpTitle}</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex flex-wrap gap-3">
            <Button variant="outline" asChild>
              <a
                href="https://sancharsaathi.gov.in/sfc/"
                target="_blank"
                rel="noopener noreferrer"
              >
                {copy.reportChakshu}
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
            </Button>
            <Button variant="outline" asChild>
              <a
                href="https://cybercrime.gov.in"
                target="_blank"
                rel="noopener noreferrer"
              >
                {copy.reportCybercrime}
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
            </Button>
            <Button variant="destructive" asChild>
              <a href="tel:1930">
                <PhoneCall className="h-4 w-4" />
                {copy.call1930}
              </a>
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Golden Hour Question & Opt-in Community Reporting */}
      <Card className="border-slate-300 bg-white">
        <CardContent className="p-5 sm:p-6 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div className="space-y-1">
              <p className="text-base font-semibold text-slate-900">
                {copy.goldenHourQuestion}
              </p>
              <p className="text-xs text-slate-500">
                Immediate action within the first 60 minutes maximizes bank freeze &amp; 1930 recovery chances.
              </p>
            </div>
            <div className="flex flex-wrap gap-2.5 shrink-0">
              <Button variant="destructive" asChild>
                <Link href={`/cases/new?scan=${scan.id}`}>
                  <Clock className="h-4 w-4" />
                  {copy.goldenHourYes}
                </Link>
              </Button>
              <Button
                type="button"
                variant={exposureChoice === "no" ? "secondary" : "outline"}
                onClick={() => setExposureChoice("no")}
              >
                {copy.goldenHourNo}
              </Button>
            </div>
          </div>

          {exposureChoice === "no" && (
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-3">
              {identifiers.length === 0 ? (
                <p className="text-sm text-slate-600">
                  Glad you stayed safe! No UPI IDs, phone numbers, or domains were extracted from this message to add to the warning list.
                </p>
              ) : reportSuccess ? (
                <div className="flex items-center gap-2 text-sm font-medium text-emerald-800">
                  <CheckCircle2 className="h-4 w-4" />
                  <span>{copy.identifiersSubmitted}</span>
                </div>
              ) : (
                <>
                  <p className="text-sm font-medium text-slate-800">
                    {copy.offerReportIdentifiers}
                  </p>
                  <div className="space-y-2">
                    {identifiers.map((item) => {
                      const key = `${item.kind}:${item.valueNormalized}`;
                      return (
                        <label
                          key={key}
                          className="flex items-center gap-2.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs cursor-pointer"
                        >
                          <Checkbox
                            checked={Boolean(selectedIds[key])}
                            onCheckedChange={(checked) =>
                              setSelectedIds((prev) => ({
                                ...prev,
                                [key]: Boolean(checked),
                              }))
                            }
                          />
                          <Badge variant="outline" className="uppercase text-[10px]">
                            {item.kind}
                          </Badge>
                          <span className="font-mono text-slate-900">
                            {item.valueNormalized}
                          </span>
                        </label>
                      );
                    })}
                  </div>
                  {reportError && (
                    <p className="text-xs text-red-700">{reportError}</p>
                  )}
                  <Button
                    type="button"
                    variant="emerald"
                    size="sm"
                    onClick={handleSubmitIdentifiers}
                    disabled={submittingIds}
                  >
                    {submittingIds && <Loader2 className="h-4 w-4 animate-spin" />}
                    {copy.submitIdentifiersBtn}
                  </Button>
                </>
              )}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
