"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  Sparkles,
  Loader2,
  ChevronRight,
  Clock,
  ShieldAlert,
  ExternalLink,
  RefreshCw,
  Lightbulb,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";

interface FollowupQuestion {
  id: string;
  question: string;
  type: "single_choice" | "multi_choice" | "text";
  options: string[];
  placeholder?: string;
  required: boolean;
}

interface FollowupData {
  intro: string;
  questions: FollowupQuestion[];
}

interface ActionPlanStep {
  id: string;
  what: string;
  how: string;
  why: string;
  urgency: "immediate" | "within_24h" | "within_week" | "when_ready";
  links: Array<{ label: string; url: string }>;
}

interface ActionPlanData {
  headline: string;
  steps: ActionPlanStep[];
  cautiousNote: string;
}

interface ScanFollowUpProps {
  scanId: string;
}

const URGENCY_LABELS: Record<ActionPlanStep["urgency"], { label: string; className: string }> = {
  immediate: { label: "Immediate", className: "bg-red-100 text-red-800 border-red-200" },
  within_24h: { label: "Within 24h", className: "bg-amber-100 text-amber-800 border-amber-200" },
  within_week: { label: "This week", className: "bg-sky-100 text-sky-800 border-sky-200" },
  when_ready: { label: "When ready", className: "bg-slate-100 text-slate-700 border-slate-200" },
};

type Stage = "idle" | "loading_questions" | "questions" | "loading_plan" | "plan";

export function ScanFollowUp({ scanId }: ScanFollowUpProps) {
  const [stage, setStage] = useState<Stage>("idle");
  const [followup, setFollowup] = useState<FollowupData | null>(null);
  const [answers, setAnswers] = useState<Record<string, string | string[]>>({});
  const [error, setError] = useState<string | null>(null);
  const [plan, setPlan] = useState<ActionPlanData | null>(null);
  const requestedScanId = useRef<string | null>(null);

  const handleGetQuestions = useCallback(async () => {
    setError(null);
    setStage("loading_questions");
    try {
      const res = await fetch(`/api/scan/${scanId}/followup`, { method: "POST" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed");
      setFollowup(data.followup);
      setAnswers({});
      setStage("questions");
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : "Could not load questions. Please try again."
      );
      setStage("idle");
    }
  }, [scanId]);

  useEffect(() => {
    if (requestedScanId.current === scanId) return;
    requestedScanId.current = scanId;
    void handleGetQuestions();
  }, [handleGetQuestions, scanId]);

  function validate(): boolean {
    if (!followup) return false;
    for (const q of followup.questions) {
      if (!q.required) continue;
      const val = answers[q.id];
      if (q.type === "multi_choice") {
        if (!Array.isArray(val) || val.length === 0) return false;
      } else {
        if (!val || (typeof val === "string" && !val.trim())) return false;
      }
    }
    return true;
  }

  async function handleSubmit() {
    if (!validate()) {
      setError("Please answer all required questions.");
      return;
    }
    setError(null);
    setStage("loading_plan");
    try {
      const flat: Record<string, string> = {};
      for (const [k, v] of Object.entries(answers)) {
        flat[k] = Array.isArray(v) ? v.join(", ") : v;
      }
      const res = await fetch(`/api/scan/${scanId}/action-plan`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ answers: flat }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed");
      setPlan(data.plan);
      setStage("plan");
    } catch {
      setError("Could not generate your action plan. Please try again.");
      setStage("questions");
    }
  }

  function handleReset() {
    setStage("idle");
    setFollowup(null);
    setAnswers({});
    setPlan(null);
    setError(null);
  }

  // ── Idle / start button ──────────────────────────────────────────
  if (stage === "idle") {
    return (
      <Card className="border-[#0f4c81]/20 bg-gradient-to-br from-white to-[#0f4c81]/[0.03]">
        <CardContent className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#0f4c81] text-white">
              <Sparkles className="h-5 w-5" />
            </div>
            <div>
              <p className="text-base font-semibold text-slate-900">
                {error ? "Questions could not be loaded" : "Get your personalized action plan"}
              </p>
              <p className="text-xs text-slate-600 mt-0.5">
                {error || "We’re preparing a few questions about this scan so your next steps fit your situation."}
              </p>
            </div>
          </div>
          <Button onClick={handleGetQuestions} className="whitespace-nowrap shrink-0">
            <Sparkles className="h-4 w-4" />
            {error ? "Retry" : "Start again"}
          </Button>
        </CardContent>
      </Card>
    );
  }

  // ── Loading questions ────────────────────────────────────────────
  if (stage === "loading_questions") {
    return (
      <Card>
        <CardContent className="p-6 flex items-center gap-3 text-slate-600">
          <Loader2 className="h-5 w-5 animate-spin text-[#0f4c81]" />
          <span className="text-sm">Generating questions for your situation…</span>
        </CardContent>
      </Card>
    );
  }

  // ── Questions ────────────────────────────────────────────────────
  if ((stage === "questions" || stage === "loading_plan") && followup) {
    return (
      <Card className="border-[#0f4c81]/20">
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-slate-900">
            <Lightbulb className="h-5 w-5 text-amber-500" />
            A few questions to tailor your plan
          </CardTitle>
          <p className="text-xs text-slate-600">{followup.intro}</p>
        </CardHeader>
        <CardContent className="space-y-5">
          {followup.questions.map((q, idx) => (
            <div key={q.id} className="space-y-2">
              <p className="text-sm font-medium text-slate-800 flex items-start gap-1.5">
                <span className="text-[#0f4c81] font-bold">{idx + 1}.</span>
                <span>
                  {q.question}
                  {q.required && <span className="text-red-500"> *</span>}
                </span>
              </p>

              {q.type === "single_choice" && (
                <div className="space-y-1.5">
                  {q.options.map((opt) => {
                    const checked = (answers[q.id] as string) === opt;
                    return (
                      <label
                        key={opt}
                        className={`flex items-center gap-2.5 rounded-lg border px-3 py-2.5 cursor-pointer transition-colors ${
                          checked
                            ? "border-[#0f4c81] bg-[#0f4c81]/5"
                            : "border-slate-200 bg-white hover:border-[#0f4c81]/40 hover:bg-slate-50"
                        }`}
                      >
                        <input
                          type="radio"
                          name={q.id}
                          value={opt}
                          checked={checked}
                          onChange={() => setAnswers((p) => ({ ...p, [q.id]: opt }))}
                          className="h-4 w-4 accent-[#0f4c81]"
                        />
                        <span className="text-sm text-slate-700">{opt}</span>
                      </label>
                    );
                  })}
                </div>
              )}

              {q.type === "multi_choice" && (
                <div className="space-y-1.5">
                  {q.options.map((opt) => {
                    const selected = Array.isArray(answers[q.id])
                      ? (answers[q.id] as string[]).includes(opt)
                      : false;
                    return (
                      <label
                        key={opt}
                        className={`flex items-center gap-2.5 rounded-lg border px-3 py-2.5 cursor-pointer transition-colors ${
                          selected
                            ? "border-[#0f4c81] bg-[#0f4c81]/5"
                            : "border-slate-200 bg-white hover:border-[#0f4c81]/40 hover:bg-slate-50"
                        }`}
                      >
                        <Checkbox
                          checked={selected}
                          onCheckedChange={(checked) => {
                            setAnswers((prev) => {
                              const cur = Array.isArray(prev[q.id])
                                ? [...(prev[q.id] as string[])]
                                : [];
                              if (checked) cur.push(opt);
                              else {
                                const i = cur.indexOf(opt);
                                if (i >= 0) cur.splice(i, 1);
                              }
                              return { ...prev, [q.id]: cur };
                            });
                          }}
                        />
                        <span className="text-sm text-slate-700">{opt}</span>
                      </label>
                    );
                  })}
                </div>
              )}

              {q.type === "text" && (
                <Textarea
                  rows={3}
                  placeholder={q.placeholder || "Type your answer…"}
                  value={(answers[q.id] as string) || ""}
                  onChange={(e) =>
                    setAnswers((p) => ({ ...p, [q.id]: e.target.value }))
                  }
                  className="resize-y rounded-lg border-slate-200"
                />
              )}
            </div>
          ))}

          {error && (
            <p className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
              {error}
            </p>
          )}

          <div className="flex justify-end pt-2">
            <Button onClick={handleSubmit} disabled={stage === "loading_plan"}>
              {stage === "loading_plan" ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Generating plan…
                </>
              ) : (
                <>
                  Generate my action plan
                  <ChevronRight className="h-4 w-4" />
                </>
              )}
            </Button>
          </div>
        </CardContent>
      </Card>
    );
  }

  // ── Action plan ──────────────────────────────────────────────────
  if (stage === "plan" && plan) {
    return (
      <Card className="border-[#0f4c81]/25 bg-gradient-to-br from-white to-[#0f4c81]/[0.03]">
        <CardHeader className="pb-3 flex flex-row items-start justify-between gap-3">
          <div>
            <CardTitle className="flex items-center gap-2 text-slate-900">
              <Sparkles className="h-5 w-5 text-[#0f4c81]" />
              {plan.headline}
            </CardTitle>
            <p className="text-xs text-slate-600 mt-1">
              Your personalized step-by-step action plan.
            </p>
          </div>
          <Button variant="outline" size="sm" onClick={handleReset}>
            <RefreshCw className="h-3.5 w-3.5" />
            Restart
          </Button>
        </CardHeader>

        <CardContent className="space-y-3">
          {plan.steps.map((step, i) => {
            const urgency = URGENCY_LABELS[step.urgency];
            return (
              <div
                key={step.id}
                className="rounded-xl border border-slate-200 bg-white p-4 space-y-2.5"
              >
                <div className="flex items-start gap-3">
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#0f4c81] text-xs font-bold text-white">
                    {i + 1}
                  </span>
                  <div className="flex-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-sm font-semibold text-slate-900">
                        {step.what}
                      </p>
                      <Badge
                        variant="outline"
                        className={`text-[10px] uppercase tracking-wide border ${urgency.className}`}
                      >
                        <Clock className="h-3 w-3 mr-0.5" />
                        {urgency.label}
                      </Badge>
                    </div>
                  </div>
                </div>

                <div className="pl-10 space-y-2">
                  <div>
                    <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                      How
                    </p>
                    <p className="text-sm text-slate-700 whitespace-pre-wrap leading-relaxed">
                      {step.how}
                    </p>
                  </div>

                  <div className="rounded-lg bg-amber-50/60 border border-amber-200/60 p-2.5">
                    <p className="text-[11px] font-semibold uppercase tracking-wide text-amber-800 flex items-center gap-1">
                      <Lightbulb className="h-3 w-3" />
                      Why
                    </p>
                    <p className="text-xs text-amber-900/90 mt-0.5 leading-relaxed">
                      {step.why}
                    </p>
                  </div>

                  {step.links.length > 0 && (
                    <div className="flex flex-wrap gap-2 pt-1">
                      {step.links.map((link, j) => (
                        <Button
                          key={j}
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
                            <ExternalLink className="h-3 w-3" />
                          </a>
                        </Button>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            );
          })}

          <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-950 flex items-start gap-2">
            <ShieldAlert className="h-4 w-4 shrink-0 mt-0.5" />
            <span>{plan.cautiousNote}</span>
          </div>
        </CardContent>
      </Card>
    );
  }

  return null;
}
