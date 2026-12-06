"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  Clock,
  PhoneCall,
  Copy,
  Check,
  Mail,
  MessageCircle,
  ExternalLink,
  FileText,
  ShieldAlert,
  CheckCircle2,
  ArrowLeft,
  Languages,
  Sparkles,
  Loader2,
  AlertTriangle,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { useToast } from "@/components/ui/toast";
import {
  getCaseHeadline,
  getIncidentConfig,
  type IncidentContext,
  type LocalizedText,
  type StepAction,
  type StepBlock,
} from "@/lib/incident-types";
import type { CaseExtractedData } from "@/lib/cases/types";
import {
  LANGUAGE_LABELS,
  SUPPORTED_LANGUAGES,
  type SupportedLanguage,
} from "@/lib/scam/types";

export interface CaseStepItem {
  id: string;
  caseId: string;
  stepKey: string;
  title: string;
  done: boolean;
  doneAt: string | Date | null;
}

export interface CaseRecordDetail {
  id: string;
  status: string;
  paidAt: string | Date;
  amount: string;
  utr: string;
  receiverUpi: string;
  receiverAccount: string;
  bankName: string;
  extracted: CaseExtractedData;
  createdAt: string | Date;
}

interface CaseWorkspaceProps {
  initialCase: CaseRecordDetail;
  initialSteps: CaseStepItem[];
  initialLanguage: SupportedLanguage;
}

function localize(text: LocalizedText, language: SupportedLanguage): string {
  return text[language] || text.en;
}

function formatElapsed(paidAtIso: string): string {
  const diffMs = Math.max(0, Date.now() - new Date(paidAtIso).getTime());
  const totalSeconds = Math.floor(diffMs / 1000);
  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  if (days > 0) return `${days}d ${hours}h ${minutes}m`;
  if (hours > 0) return `${hours}h ${minutes}m ${seconds}s`;
  return `${minutes}m ${seconds}s`;
}

function CopyableBlock({ label, text }: { label: string; text: string }) {
  const [copied, setCopied] = useState(false);
  const { toast } = useToast();

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      toast({ title: `Copied ${label}`, variant: "success" });
      setTimeout(() => setCopied(false), 1800);
    } catch {
      toast({ title: "Could not access clipboard", variant: "error" });
    }
  }

  return (
    <div className="rounded-lg border border-slate-200 bg-slate-50/80 p-3 space-y-2">
      <div className="flex items-center justify-between gap-2">
        <span className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
          {label}
        </span>
        <Button type="button" variant="outline" size="sm" onClick={handleCopy}>
          {copied ? (
            <>
              <Check className="h-3.5 w-3.5 text-emerald-700" />
              Copied
            </>
          ) : (
            <>
              <Copy className="h-3.5 w-3.5" />
              Copy
            </>
          )}
        </Button>
      </div>
      <p className="text-xs sm:text-sm text-slate-800 whitespace-pre-wrap leading-relaxed">
        {text}
      </p>
    </div>
  );
}

function ActionButton({ action, language }: { action: StepAction; language: SupportedLanguage }) {
  const label = localize(action.label, language);
  const external = action.external ?? action.kind === "link";

  const inner = (() => {
    switch (action.kind) {
      case "call":
        return (
          <Button variant="destructive" size="sm" asChild>
            <a href={action.href}>
              <PhoneCall className="h-4 w-4" />
              {label}
            </a>
          </Button>
        );
      case "email":
        return (
          <Button variant="outline" size="sm" asChild>
            <a href={action.href}>
              <Mail className="h-4 w-4" />
              {label}
            </a>
          </Button>
        );
      case "whatsapp":
        return (
          <Button variant="secondary" size="sm" asChild>
            <a
              href={action.href}
              target="_blank"
              rel="noopener noreferrer"
            >
              <MessageCircle className="h-4 w-4" />
              {label}
            </a>
          </Button>
        );
      default:
        return (
          <Button variant="outline" size="sm" asChild>
            <a
              href={action.href}
              {...(external
                ? { target: "_blank", rel: "noopener noreferrer" }
                : {})}
            >
              {label}
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
          </Button>
        );
    }
  })();

  return inner;
}

function StepBlocks({ blocks, language }: { blocks: StepBlock[]; language: SupportedLanguage }) {
  if (blocks.length === 0) return null;

  return (
    <div className="space-y-3">
      {blocks.map((block, i) => {
        if (block.type === "copy") {
          return (
            <CopyableBlock
              key={i}
              label={localize(block.label, language)}
              text={block.text}
            />
          );
        }

        if (block.type === "bullets") {
          return (
            <div key={i} className="space-y-1.5">
              {block.heading && (
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                  {localize(block.heading, language)}
                </p>
              )}
              <ul className="list-disc pl-5 space-y-1 text-xs sm:text-sm text-slate-800">
                {block.items.map((item, j) => (
                  <li key={j}>{item}</li>
                ))}
              </ul>
            </div>
          );
        }

        if (block.type === "note") {
          const tone = block.tone === "warning" ? "warning" : "info";
          if (tone === "warning") {
            return (
              <div
                key={i}
                className="rounded-lg border border-amber-200 bg-amber-50/70 p-3.5 text-xs sm:text-sm text-slate-800 flex items-start gap-2"
              >
                <ShieldAlert className="h-4 w-4 shrink-0 text-amber-900 mt-0.5" />
                <span>{block.text}</span>
              </div>
            );
          }
          return (
            <div
              key={i}
              className="rounded-lg border border-sky-200 bg-sky-50/60 p-3.5 text-xs sm:text-sm text-slate-800"
            >
              {block.text}
            </div>
          );
        }

        if (block.type === "kv") {
          return (
            <div
              key={i}
              className="grid gap-3 sm:grid-cols-2 rounded-lg border border-slate-200 bg-slate-50/60 p-3.5"
            >
              {block.items.map((item, j) => (
                <div key={j} className="text-xs sm:text-sm">
                  <p className="text-[11px] uppercase tracking-wide text-slate-500">
                    {localize(item.label, language)}
                  </p>
                  <p className="font-medium text-slate-900 break-words">{item.value}</p>
                </div>
              ))}
            </div>
          );
        }

        // actions
        return (
          <div key={i} className="flex flex-wrap gap-2">
            {block.actions.map((action, j) => (
              <ActionButton key={j} action={action} language={language} />
            ))}
          </div>
        );
      })}
    </div>
  );
}

export function CaseWorkspace({
  initialCase,
  initialSteps,
  initialLanguage,
}: CaseWorkspaceProps) {
  const { toast } = useToast();
  const [caseRecord] = useState(initialCase);
  const [steps, setSteps] = useState(initialSteps);
  const [status, setStatus] = useState(initialCase.status);
  const [language, setLanguage] = useState<SupportedLanguage>(
    initialCase.extracted.language || initialLanguage
  );
  const [elapsedText, setElapsedText] = useState(() =>
    formatElapsed(new Date(initialCase.paidAt).toISOString())
  );
  const [updatingStatus, setUpdatingStatus] = useState(false);
  const [aiPlan, setAiPlan] = useState<{
    headline: string;
    phases: Array<{
      phase: string;
      order: number;
      steps: string[];
      links: Array<{ label: string; url: string }>;
    }>;
    cautiousNote: string;
  } | null>(null);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);

  useEffect(() => {
    const timer = setInterval(() => {
      setElapsedText(formatElapsed(new Date(caseRecord.paidAt).toISOString()));
    }, 1000);
    return () => clearInterval(timer);
  }, [caseRecord.paidAt]);

  const extracted = caseRecord.extracted;
  const cfg = getIncidentConfig(extracted.incidentType);
  const headline = getCaseHeadline(cfg, extracted.answers);

  const context: IncidentContext = {
    incidentType: extracted.incidentType,
    answers: extracted.answers,
    paidAtIso: new Date(caseRecord.paidAt).toISOString(),
    rawSourceText: extracted.rawSourceText,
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

  const doneCount = steps.filter((s) => s.done).length;
  const allStepsDone = steps.length > 0 && doneCount === steps.length;
  const showEscalation = allStepsDone || status === "closed";

  async function handleGenerateNextSteps() {
    setAiError(null);
    setAiLoading(true);
    try {
      const res = await fetch(`/api/cases/${caseRecord.id}/next-steps`, {
        method: "POST",
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed");
      setAiPlan(data.plan);
    } catch {
      setAiError("Could not generate a plan right now. Please try again in a moment.");
    } finally {
      setAiLoading(false);
    }
  }

  async function handleToggleStep(step: CaseStepItem, nextDone: boolean) {
    setSteps((prev) =>
      prev.map((s) =>
        s.id === step.id
          ? { ...s, done: nextDone, doneAt: nextDone ? new Date().toISOString() : null }
          : s
      )
    );

    try {
      const res = await fetch(`/api/cases/${caseRecord.id}/steps`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ stepId: step.id, done: nextDone }),
      });
      if (!res.ok) throw new Error("Failed");
      toast({
        title: nextDone ? "Step completed" : "Step marked pending",
        variant: "success",
      });
    } catch {
      setSteps((prev) => prev.map((s) => (s.id === step.id ? step : s)));
      toast({ title: "Could not save step progress", variant: "error" });
    }
  }

  async function handleToggleStatus() {
    const nextStatus = status === "open" ? "closed" : "open";
    setUpdatingStatus(true);
    try {
      const res = await fetch(`/api/cases/${caseRecord.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: nextStatus }),
      });
      if (!res.ok) throw new Error("Failed");
      toast({
        title: nextStatus === "closed" ? "Case marked closed" : "Case reopened",
        variant: "info",
      });
      setStatus(nextStatus);
    } catch {
      toast({ title: "Could not update case status", variant: "error" });
    } finally {
      setUpdatingStatus(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <Link
            href="/cases"
            className="inline-flex items-center gap-1 text-xs font-medium text-[#0f4c81] hover:underline mb-1.5"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            All Golden Hour Cases
          </Link>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-2xl font-bold text-slate-900">
              {headline || localize(cfg.label, language)}
            </h1>
            <Badge variant="outline">{localize(cfg.label, language)}</Badge>
            <Badge variant={status === "open" ? "scam" : "safe"}>
              {status === "open" ? "Open Case" : "Closed"}
            </Badge>
          </div>
          <p className="text-xs text-slate-500 mt-1">{localize(cfg.description, language)}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white p-1">
            <Languages className="h-3.5 w-3.5 text-slate-500 ml-1.5" />
            {SUPPORTED_LANGUAGES.map((lang) => (
              <button
                key={lang}
                type="button"
                onClick={() => setLanguage(lang)}
                className={`rounded-md px-2.5 py-1 text-xs font-medium cursor-pointer ${
                  language === lang
                    ? "bg-[#0f4c81] text-white"
                    : "text-slate-600 hover:bg-slate-100"
                }`}
              >
                {LANGUAGE_LABELS[lang].native}
              </button>
            ))}
          </div>

          <Button variant="outline" size="sm" asChild>
            <Link href={`/cases/${caseRecord.id}/evidence`}>
              <FileText className="h-4 w-4" />
              Evidence Pack / PDF
            </Link>
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={handleToggleStatus}
            disabled={updatingStatus}
          >
            {status === "open" ? "Mark Closed" : "Reopen Case"}
          </Button>
        </div>
      </div>

      {/* Prominent Elapsed Time Indicator */}
      <Card className="border-red-300 bg-gradient-to-r from-red-50 via-white to-amber-50">
        <CardContent className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-red-600 text-white">
              <Clock className="h-6 w-6" />
            </div>
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-red-700">
                Time Elapsed Since Payment
              </p>
              <p className="text-2xl font-bold tabular-nums text-red-900">
                {elapsedText}
              </p>
              <p className="text-xs text-slate-700 mt-0.5">
                The sooner you report, the better the chance of freezing funds. Recovery is not guaranteed.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-2.5 shrink-0">
            <Button variant="destructive" asChild>
              <a href="tel:1930">
                <PhoneCall className="h-4 w-4" />
                Call 1930 Now
              </a>
            </Button>
            <Badge variant="outline" className="px-3 py-1.5 text-xs">
              Progress: {doneCount} / {steps.length} steps
            </Badge>
          </div>
        </CardContent>
      </Card>

      {/* Persisted Step-by-Step Golden Hour Checklist (fully config-driven) */}
      <div className="space-y-4">
        {steps.map((step, index) => {
          const cfgStep = cfg.steps.find((s) => s.stepKey === step.stepKey);
          const title = cfgStep ? localize(cfgStep.title, language) : step.title;
          const blocks = cfgStep ? cfgStep.build(context, language) : [];

          return (
            <Card
              key={step.id}
              className={step.done ? "border-emerald-200 bg-emerald-50/20" : ""}
            >
              <CardHeader className="pb-3">
                <div className="flex items-start justify-between gap-3">
                  <label
                    htmlFor={`case-step-${step.id}`}
                    className="flex items-start gap-3 cursor-pointer"
                  >
                    <Checkbox
                      id={`case-step-${step.id}`}
                      checked={step.done}
                      onCheckedChange={(val) =>
                        handleToggleStep(step, Boolean(val))
                      }
                      className="mt-1"
                    />
                    <div>
                      <CardTitle
                        className={
                          step.done ? "line-through text-slate-500" : "text-slate-900"
                        }
                      >
                        Step {index + 1}: {title}
                      </CardTitle>
                      {step.done && step.doneAt && (
                        <p className="text-[11px] text-emerald-700 mt-0.5 flex items-center gap-1">
                          <CheckCircle2 className="h-3 w-3" />
                          Completed{" "}
                          {new Date(step.doneAt).toLocaleTimeString("en-IN", {
                            hour: "2-digit",
                            minute: "2-digit",
                          })}
                        </p>
                      )}
                    </div>
                  </label>
                </div>
              </CardHeader>

              <CardContent className="pt-0">
                <StepBlocks blocks={blocks} language={language} />
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Escalation path — shown once all steps are done or the case is closed */}
      {showEscalation && (
        <div className="space-y-4">
          <div className="rounded-xl border border-amber-300 bg-gradient-to-br from-amber-50 via-white to-amber-50 p-5 space-y-4">
            <div className="flex items-start gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-amber-500 text-white">
                <AlertTriangle className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-lg font-bold text-slate-900">
                  If still unresolved — next steps
                </h2>
                <p className="text-xs text-slate-600 mt-0.5">
                  You have completed the immediate response steps. Follow the escalation path below for a formal legal record. Recovery is not guaranteed.
                </p>
              </div>
            </div>

            <div className="space-y-3">
              <StepBlocks blocks={cfg.escalation(context, language)} language={language} />
            </div>

            {/* AI-generated personalized next steps */}
            <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <Sparkles className="h-4 w-4 text-[#0f4c81]" />
                  <p className="text-sm font-semibold text-slate-900">
                    Get a personalized AI escalation plan
                  </p>
                </div>
                <Button
                  type="button"
                  variant="default"
                  size="sm"
                  onClick={handleGenerateNextSteps}
                  disabled={aiLoading}
                  className="whitespace-nowrap"
                >
                  {aiLoading ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Generating…
                    </>
                  ) : (
                    <>
                      <Sparkles className="h-4 w-4" />
                      {aiPlan ? "Regenerate plan" : "Generate plan"}
                    </>
                  )}
                </Button>
              </div>

              {aiError && (
                <p className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
                  {aiError}
                </p>
              )}

              {aiPlan && (
                <div className="space-y-4">
                  <div className="rounded-lg bg-slate-50 border border-slate-200 p-3">
                    <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                      Plan
                    </p>
                    <p className="text-sm font-medium text-slate-900 mt-0.5">
                      {aiPlan.headline}
                    </p>
                  </div>

                  <div className="space-y-3">
                    {aiPlan.phases
                      .slice()
                      .sort((a, b) => a.order - b.order)
                      .map((phase) => (
                        <div
                          key={phase.phase}
                          className="rounded-lg border border-slate-200 p-3.5 space-y-2"
                        >
                          <div className="flex items-center gap-2">
                            <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#0f4c81] text-[11px] font-bold text-white">
                              {phase.order}
                            </span>
                            <p className="text-sm font-semibold text-slate-900">
                              {phase.phase}
                            </p>
                          </div>
                          <ul className="space-y-1.5 list-disc pl-8 text-xs sm:text-sm text-slate-800">
                            {phase.steps.map((step, i) => (
                              <li key={i}>{step}</li>
                            ))}
                          </ul>
                          {phase.links.length > 0 && (
                            <div className="flex flex-wrap gap-2 pt-1">
                              {phase.links.map((link, i) => (
                                <Button
                                  key={i}
                                  variant="outline"
                                  size="sm"
                                  asChild
                                >
                                  <a
                                    href={link.url}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                  >
                                    {link.label}
                                    <ExternalLink className="h-3.5 w-3.5" />
                                  </a>
                                </Button>
                              ))}
                            </div>
                          )}
                        </div>
                      ))}
                  </div>

                  <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-950 flex items-start gap-2">
                    <ShieldAlert className="h-4 w-4 shrink-0 mt-0.5" />
                    <span>{aiPlan.cautiousNote}</span>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      <p className="text-[11px] text-slate-500 leading-5">{localize(cfg.disclaimer, language)}</p>
    </div>
  );
}
