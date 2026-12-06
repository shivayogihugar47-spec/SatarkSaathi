"use client";

import Link from "next/link";
import { useState } from "react";
import {
  ArrowRight,
  BookOpen,
  Sparkles,
  Trophy,
  Flame,
  Loader2,
  CheckCircle2,
  XCircle,
  ScanSearch,
  AlertTriangle,
  ShieldCheck,
  Languages,
  MessageSquareText,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { useToast } from "@/components/ui/toast";
import { EIGHT_INDIAN_SCAMS } from "@/lib/learn/scam-library";
import {
  LANGUAGE_LABELS,
  SUPPORTED_LANGUAGES,
  type SupportedLanguage,
} from "@/lib/scam/types";

interface ScoreState {
  score: number;
  streak: number;
  bestStreak: number;
  attempts: number;
  correctCount: number;
}

interface LearnWorkspaceProps {
  initialLanguage: SupportedLanguage;
  initialScore: ScoreState;
}

const DRILL_COPY: Record<
  SupportedLanguage,
  {
    eyebrow: string;
    title: string;
    description: string;
    points: string;
    accuracy: string;
    streak: string;
    best: string;
    readyTitle: string;
    readyDescription: string;
    start: string;
    generating: string;
    simulation: string;
    messageLabel: string;
    offline: string;
    verdictPrompt: string;
    scam: string;
    legitimate: string;
    checking: string;
    right: string;
    wrong: string;
    actualVerdict: string;
    scamVerdict: string;
    legitVerdict: string;
    scamType: string;
    explanation: string;
    signals: string;
    saferAction: string;
    next: string;
    retry: string;
  }
> = {
  en: {
    eyebrow: "FIELD TRAINING · PRACTICE BEFORE IT'S REAL",
    title: "Fraud Field Lab",
    description:
      "Build the habit that matters: pause, read the clues, then decide. Every challenge is a practice simulation.",
    points: "Points",
    accuracy: "Accuracy",
    streak: "Streak",
    best: "Best streak",
    readyTitle: "A new message is waiting.",
    readyDescription:
      "Read the whole message. Look for pressure, unusual links, payment requests, and what the sender wants you to do.",
    start: "Begin scenario",
    generating: "Preparing scenario…",
    simulation: "PRACTICE SIMULATION · NOT A REAL ALERT",
    messageLabel: "INCOMING MESSAGE",
    offline: "Offline practice bank",
    verdictPrompt: "What would you do with this message?",
    scam: "Likely scam",
    legitimate: "Likely legitimate",
    checking: "Checking your answer…",
    right: "Good catch. You read the signals.",
    wrong: "A useful miss. Let's inspect the signals together.",
    actualVerdict: "The message was",
    scamVerdict: "SCAM",
    legitVerdict: "LIKELY LEGITIMATE",
    scamType: "Scenario",
    explanation: "Why this matters",
    signals: "Signals to notice",
    saferAction: "A safer next move",
    next: "Next scenario",
    retry: "Try another scenario",
  },
  hi: {
    eyebrow: "अभ्यास · असली संदेश से पहले तैयारी",
    title: "डिजिटल धोखाधड़ी अभ्यास-कक्ष",
    description:
      "ज़रूरी आदत बनाएं: रुकें, संकेत पढ़ें, फिर फैसला करें। हर चुनौती केवल अभ्यास के लिए है।",
    points: "अंक",
    accuracy: "सही जवाब",
    streak: "लगातार सही",
    best: "सर्वश्रेष्ठ लगातार",
    readyTitle: "एक नया संदेश तैयार है।",
    readyDescription:
      "पूरा संदेश पढ़ें। जल्दबाज़ी, अनजान लिंक, भुगतान की माँग और भेजने वाले का उद्देश्य देखें।",
    start: "अभ्यास शुरू करें",
    generating: "अभ्यास तैयार हो रहा है…",
    simulation: "अभ्यास · असली चेतावनी नहीं",
    messageLabel: "आया हुआ संदेश",
    offline: "ऑफ़लाइन अभ्यास",
    verdictPrompt: "आप इस संदेश के साथ क्या करेंगे?",
    scam: "संभवतः धोखाधड़ी",
    legitimate: "संभवतः असली",
    checking: "जवाब जाँचा जा रहा है…",
    right: "सही पकड़ा। आपने संकेत पहचान लिए।",
    wrong: "अच्छा अभ्यास। आइए संकेत साथ में देखें।",
    actualVerdict: "संदेश का निष्कर्ष",
    scamVerdict: "धोखाधड़ी",
    legitVerdict: "संभवतः असली",
    scamType: "उदाहरण",
    explanation: "यह क्यों ज़रूरी है",
    signals: "ध्यान देने योग्य संकेत",
    saferAction: "सुरक्षित अगला कदम",
    next: "अगला अभ्यास",
    retry: "दूसरा अभ्यास करें",
  },
  kn: {
    eyebrow: "ಅಭ್ಯಾಸ · ನಿಜವಾದ ಸಂದೇಶಕ್ಕಿಂತ ಮೊದಲು",
    title: "ವಂಚನೆ ಗುರುತಿಸುವ ಅಭ್ಯಾಸ",
    description:
      "ಮುಖ್ಯ ಅಭ್ಯಾಸ ಬೆಳೆಸಿಕೊಳ್ಳಿ: ನಿಲ್ಲಿಸಿ, ಸೂಚನೆಗಳನ್ನು ಓದಿ, ನಂತರ ನಿರ್ಧರಿಸಿ. ಪ್ರತಿಯೊಂದು ಸವಾಲೂ ಅಭ್ಯಾಸಕ್ಕಾಗಿ ಮಾತ್ರ.",
    points: "ಅಂಕಗಳು",
    accuracy: "ಸರಿಯಾದ ಉತ್ತರ",
    streak: "ಸತತ ಸರಿಗಳು",
    best: "ಅತ್ಯುತ್ತಮ ಸರಣಿ",
    readyTitle: "ಹೊಸ ಸಂದೇಶ ಸಿದ್ಧವಾಗಿದೆ.",
    readyDescription:
      "ಸಂಪೂರ್ಣ ಸಂದೇಶ ಓದಿ. ಅವಸರ, ಅಪರಿಚಿತ ಲಿಂಕ್, ಪಾವತಿ ಬೇಡಿಕೆ ಮತ್ತು ಕಳುಹಿಸಿದವರ ಉದ್ದೇಶ ಗಮನಿಸಿ.",
    start: "ಅಭ್ಯಾಸ ಆರಂಭಿಸಿ",
    generating: "ಅಭ್ಯಾಸ ಸಿದ್ಧವಾಗುತ್ತಿದೆ…",
    simulation: "ಅಭ್ಯಾಸ ಮಾದರಿ · ನಿಜವಾದ ಎಚ್ಚರಿಕೆ ಅಲ್ಲ",
    messageLabel: "ಬಂದ ಸಂದೇಶ",
    offline: "ಆಫ್‌ಲೈನ್ ಅಭ್ಯಾಸ",
    verdictPrompt: "ಈ ಸಂದೇಶ ಬಂದರೆ ನೀವು ಏನು ಮಾಡುತ್ತೀರಿ?",
    scam: "ವಂಚನೆ ಇರಬಹುದು",
    legitimate: "ನಿಜವಾಗಿರಬಹುದು",
    checking: "ನಿಮ್ಮ ಉತ್ತರ ಪರಿಶೀಲಿಸಲಾಗುತ್ತಿದೆ…",
    right: "ಚೆನ್ನಾಗಿ ಗುರುತಿಸಿದ್ದೀರಿ. ಸೂಚನೆಗಳನ್ನು ಓದಿದ್ದೀರಿ.",
    wrong: "ಇದು ಒಳ್ಳೆಯ ಅಭ್ಯಾಸ. ಸೂಚನೆಗಳನ್ನು ಒಟ್ಟಿಗೆ ನೋಡೋಣ.",
    actualVerdict: "ಸಂದೇಶದ ಫಲಿತಾಂಶ",
    scamVerdict: "ವಂಚನೆ",
    legitVerdict: "ನಿಜವಾಗಿರಬಹುದು",
    scamType: "ಉದಾಹರಣೆ",
    explanation: "ಇದು ಏಕೆ ಮುಖ್ಯ",
    signals: "ಗಮನಿಸಬೇಕಾದ ಸೂಚನೆಗಳು",
    saferAction: "ಸುರಕ್ಷಿತ ಮುಂದಿನ ಹೆಜ್ಜೆ",
    next: "ಮುಂದಿನ ಅಭ್ಯಾಸ",
    retry: "ಮತ್ತೊಂದು ಅಭ್ಯಾಸ",
  },
};

export function LearnWorkspace({
  initialLanguage,
  initialScore,
}: LearnWorkspaceProps) {
  const { toast } = useToast();
  const [language, setLanguage] = useState<SupportedLanguage>(initialLanguage);
  const [scoreState, setScoreState] = useState<ScoreState>(initialScore);
  const copy = DRILL_COPY[language];

  const [drillLoading, setDrillLoading] = useState(false);
  const [submittingGuess, setSubmittingGuess] = useState(false);
  const [drillError, setDrillError] = useState<string | null>(null);
  const [currentDrill, setCurrentDrill] = useState<{
    message: string;
    token: string;
    usedFallback: boolean;
  } | null>(null);
  const [drillResult, setDrillResult] = useState<{
    correct: boolean;
    actualVerdict: "scam" | "legit";
    scamType: string;
    explanation: string;
    signals: string[];
    saferAction: string;
  } | null>(null);

  const accuracy =
    scoreState.attempts > 0
      ? Math.round((scoreState.correctCount / scoreState.attempts) * 100)
      : null;

  function handleLanguageChange(nextLanguage: SupportedLanguage) {
    setLanguage(nextLanguage);
    setCurrentDrill(null);
    setDrillResult(null);
    setDrillError(null);
    fetch("/api/settings", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ language: nextLanguage }),
    }).catch(() => {});
  }

  async function handleGenerateDrill() {
    setDrillLoading(true);
    setDrillResult(null);
    setCurrentDrill(null);
    setDrillError(null);
    try {
      const res = await fetch("/api/learn/quiz", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ language }),
      });
      const data = await res.json();
      if (!res.ok) {
        setDrillError(data.error || "Could not prepare a scenario. Please try again.");
        toast({
          title: "Could not start drill",
          description: data.error,
          variant: "error",
        });
        return;
      }
      setCurrentDrill({
        message: data.message,
        token: data.token,
        usedFallback: Boolean(data.usedFallback),
      });
    } catch {
      setDrillError("Network error. Please try again.");
      toast({
        title: "Network error generating drill",
        variant: "error",
      });
    } finally {
      setDrillLoading(false);
    }
  }

  async function handleGuess(guess: "scam" | "legit") {
    if (!currentDrill || submittingGuess) return;
    setSubmittingGuess(true);
    try {
      const res = await fetch("/api/learn/quiz/answer", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token: currentDrill.token, guess }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast({
          title: "Could not check answer",
          description: data.error,
          variant: "error",
        });
        return;
      }

      setDrillResult({
        correct: data.correct,
        actualVerdict: data.actualVerdict,
        scamType: data.scamType,
        explanation: data.explanation,
        signals: data.signals ?? [],
        saferAction: data.saferAction ?? data.explanation,
      });
      if (data.scoreState) {
        setScoreState(data.scoreState);
      }
    } catch {
      toast({ title: "Network error checking answer", variant: "error" });
    } finally {
      setSubmittingGuess(false);
    }
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 flex items-center gap-2">
            <BookOpen className="h-6 w-6 text-[#0f4c81]" />
            Scam Awareness &amp; Drills
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Learn India&apos;s 8 most common digital scams and test your instincts with AI-generated drills.
          </p>
        </div>

        <div className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white p-1 self-start">
          <Languages className="h-3.5 w-3.5 text-slate-500 ml-1.5" />
          {SUPPORTED_LANGUAGES.map((lang) => (
            <button
              key={lang}
              type="button"
              onClick={() => handleLanguageChange(lang)}
              aria-pressed={language === lang}
              disabled={drillLoading || submittingGuess}
              className={`rounded-md px-3 py-1.5 text-xs font-medium disabled:cursor-not-allowed ${
                language === lang
                  ? "bg-[#0f4c81] text-white"
                  : "text-slate-600 hover:bg-slate-100"
              }`}
            >
              {LANGUAGE_LABELS[lang].native}
            </button>
          ))}
        </div>
      </div>

      {/* Fraud Field Lab */}
      <Card className="overflow-hidden border-[#102942] bg-white shadow-sm">
        <div className="grid lg:grid-cols-[0.78fr_1.22fr]">
          <aside className="flex flex-col justify-between gap-8 bg-[#102942] p-5 text-white sm:p-7 lg:p-8">
            <div>
              <p className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-[#ff9ba0]">
                {copy.eyebrow}
              </p>
              <h2 className="mt-3 max-w-sm font-serif text-3xl font-bold leading-tight tracking-[-0.035em] sm:text-4xl">
                {copy.title}
              </h2>
              <p className="mt-3 max-w-md text-sm leading-6 text-slate-200">
                {copy.description}
              </p>
            </div>

            <div>
              <div className="grid grid-cols-3 border-y border-white/20 py-3">
                <div className="pr-2">
                  <p className="font-mono text-[9px] font-bold uppercase tracking-wide text-slate-300">
                    {copy.points}
                  </p>
                  <p className="mt-1 flex items-center gap-1.5 text-xl font-bold">
                    <Trophy className="h-4 w-4 text-[#ff9ba0]" />
                    {scoreState.score}
                  </p>
                </div>
                <div className="border-l border-white/20 px-3">
                  <p className="font-mono text-[9px] font-bold uppercase tracking-wide text-slate-300">
                    {copy.accuracy}
                  </p>
                  <p className="mt-1 text-xl font-bold">
                    {accuracy === null ? "—" : `${accuracy}%`}
                  </p>
                </div>
                <div className="border-l border-white/20 pl-3">
                  <p className="font-mono text-[9px] font-bold uppercase tracking-wide text-slate-300">
                    {copy.streak}
                  </p>
                  <p className="mt-1 flex items-center gap-1.5 text-xl font-bold">
                    <Flame className="h-4 w-4 text-[#ff9ba0]" />
                    {scoreState.streak}
                  </p>
                </div>
              </div>
              <p className="mt-3 text-[11px] text-slate-300">
                {copy.best}: {scoreState.bestStreak} · {LANGUAGE_LABELS[language].native}
              </p>
            </div>
          </aside>

          <div className="bg-[#f4f6f9] p-4 sm:p-6 lg:p-8">
            {!currentDrill ? (
              <div className="flex min-h-[19rem] flex-col items-center justify-center rounded-xl border border-dashed border-slate-300 bg-white p-6 text-center sm:p-8">
                <span className="flex h-12 w-12 items-center justify-center rounded-full border border-[#0f4c81]/20 bg-[#0f4c81]/5 text-[#0f4c81]">
                  {drillLoading ? (
                    <Loader2 className="h-5 w-5 animate-spin" />
                  ) : (
                    <MessageSquareText className="h-5 w-5" />
                  )}
                </span>
                <h3 className="mt-4 font-serif text-xl font-bold text-[#12253c]">
                  {drillLoading ? copy.generating : copy.readyTitle}
                </h3>
                <p className="mt-2 max-w-md text-sm leading-6 text-slate-600">
                  {drillError || copy.readyDescription}
                </p>
                <Button
                  className="mt-5 whitespace-nowrap"
                  onClick={handleGenerateDrill}
                  disabled={drillLoading}
                >
                  {!drillLoading && <Sparkles className="h-4 w-4" />}
                  {drillLoading ? copy.generating : drillError ? copy.retry : copy.start}
                  {!drillLoading && <ArrowRight className="h-4 w-4" />}
                </Button>
              </div>
            ) : (
              <div className="space-y-4" aria-live="polite">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="font-mono text-[10px] font-bold uppercase tracking-[0.14em] text-[#0f4c81]">
                    {copy.simulation}
                  </p>
                  {currentDrill.usedFallback && (
                    <Badge variant="outline" className="border-slate-300 text-slate-600">
                      {copy.offline}
                    </Badge>
                  )}
                </div>

                <div className="overflow-hidden rounded-xl border border-slate-300 bg-white shadow-sm">
                  <div className="flex items-center justify-between gap-3 border-b border-slate-200 bg-[#fafbfc] px-4 py-3">
                    <span className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-wide text-slate-600">
                      <MessageSquareText className="h-4 w-4 text-[#0f4c81]" />
                      {copy.messageLabel}
                    </span>
                    <span className="font-mono text-[9px] uppercase tracking-wide text-slate-400">
                      Satark Saathi · Drill
                    </span>
                  </div>
                  <div className="p-4 sm:p-5">
                    <p className="whitespace-pre-wrap text-[15px] leading-7 text-slate-900 sm:text-base">
                      {currentDrill.message}
                    </p>
                  </div>
                </div>

                {!drillResult ? (
                  <div className="space-y-3">
                    <p className="text-sm font-semibold text-[#12253c]">
                      {copy.verdictPrompt}
                    </p>
                    <div className="flex flex-col gap-2 sm:flex-row">
                      <Button
                        type="button"
                        variant="destructive"
                        className="whitespace-nowrap sm:flex-1"
                        onClick={() => handleGuess("scam")}
                        disabled={submittingGuess}
                      >
                        {submittingGuess ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                          <AlertTriangle className="h-4 w-4" />
                        )}
                        {submittingGuess ? copy.checking : copy.scam}
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        className="whitespace-nowrap border-[#0f4c81]/30 text-[#0f4c81] hover:bg-[#0f4c81]/5 sm:flex-1"
                        onClick={() => handleGuess("legit")}
                        disabled={submittingGuess}
                      >
                        {submittingGuess ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                          <ShieldCheck className="h-4 w-4" />
                        )}
                        {submittingGuess ? copy.checking : copy.legitimate}
                      </Button>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-4">
                    <div
                      className={`rounded-lg border p-4 ${
                        drillResult.correct
                          ? "border-[#0f4c81]/25 bg-[#eaf2fa]"
                          : "border-[#d71920]/30 bg-[#fff4f4]"
                      }`}
                    >
                      <div className="flex items-start gap-2.5">
                        {drillResult.correct ? (
                          <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-[#0f4c81]" />
                        ) : (
                          <XCircle className="mt-0.5 h-5 w-5 shrink-0 text-[#d71920]" />
                        )}
                        <div>
                          <p className="text-sm font-bold text-[#12253c]">
                            {drillResult.correct ? copy.right : copy.wrong}
                          </p>
                          <p className="mt-1 text-xs text-slate-700">
                            {copy.actualVerdict}:{" "}
                            <span
                              className={`font-bold ${
                                drillResult.actualVerdict === "scam"
                                  ? "text-[#b4232b]"
                                  : "text-[#0f4c81]"
                              }`}
                            >
                              {drillResult.actualVerdict === "scam"
                                ? copy.scamVerdict
                                : copy.legitVerdict}
                            </span>
                            <span className="text-slate-500">
                              {" "}
                              · {copy.scamType}: {drillResult.scamType}
                            </span>
                          </p>
                        </div>
                      </div>
                    </div>

                    <div className="grid gap-3 md:grid-cols-2">
                      <article className="rounded-lg border border-slate-200 bg-white p-4">
                        <p className="font-mono text-[10px] font-bold uppercase tracking-wide text-[#0f4c81]">
                          {copy.explanation}
                        </p>
                        <p className="mt-2 text-sm leading-6 text-slate-700">
                          {drillResult.explanation}
                        </p>
                      </article>
                      <article className="rounded-lg border border-slate-200 bg-white p-4">
                        <p className="font-mono text-[10px] font-bold uppercase tracking-wide text-[#0f4c81]">
                          {copy.signals}
                        </p>
                        <ol className="mt-2 space-y-2">
                          {drillResult.signals.map((signal, index) => (
                            <li
                              key={`${index}-${signal}`}
                              className="flex gap-2 text-xs leading-5 text-slate-700"
                            >
                              <span className="font-mono font-bold text-[#d71920]">
                                0{index + 1}
                              </span>
                              {signal}
                            </li>
                          ))}
                        </ol>
                      </article>
                    </div>

                    <div className="flex flex-col gap-3 border-l-2 border-[#d71920] bg-white p-4 sm:flex-row sm:items-center sm:justify-between">
                      <div>
                        <p className="font-mono text-[10px] font-bold uppercase tracking-wide text-[#b4232b]">
                          {copy.saferAction}
                        </p>
                        <p className="mt-1 text-sm leading-5 text-slate-700">
                          {drillResult.saferAction}
                        </p>
                      </div>
                      <Button
                        className="shrink-0 whitespace-nowrap"
                        onClick={handleGenerateDrill}
                        disabled={drillLoading}
                      >
                        {drillLoading ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                          <ArrowRight className="h-4 w-4" />
                        )}
                        {drillLoading ? copy.generating : copy.next}
                      </Button>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </Card>

      {/* Library of 8 Most Common Indian Scams */}
      <div className="space-y-4">
        <h2 className="text-xl font-bold text-slate-900">
          The 8 Most Common Indian Digital Scams
        </h2>

        <div className="grid gap-5 md:grid-cols-2">
          {EIGHT_INDIAN_SCAMS.map((scam) => (
            <Card key={scam.id} className="flex flex-col justify-between">
              <CardHeader className="pb-3">
                <div className="flex items-start justify-between gap-2">
                  <CardTitle className="text-base">{scam.title}</CardTitle>
                  <Badge variant="scam" className="shrink-0">
                    {scam.severityLabel}
                  </Badge>
                </div>
              </CardHeader>
              <CardContent className="space-y-3 text-xs sm:text-sm text-slate-700 flex-1 flex flex-col justify-between">
                <div className="space-y-3">
                  <div>
                    <p className="font-semibold text-slate-900 mb-0.5">
                      How it works
                    </p>
                    <p className="text-slate-600">{scam.howItWorks}</p>
                  </div>

                  <div>
                    <p className="font-semibold text-slate-900 mb-1">
                      Tell-tale signs
                    </p>
                    <ul className="list-disc pl-4 space-y-0.5 text-slate-600">
                      {scam.tellTaleSigns.map((sign, i) => (
                        <li key={i}>{sign}</li>
                      ))}
                    </ul>
                  </div>

                  <div>
                    <p className="font-semibold text-slate-900 mb-1">
                      What to do
                    </p>
                    <ul className="list-disc pl-4 space-y-0.5 text-slate-600">
                      {scam.whatToDo.map((step, i) => (
                        <li key={i}>{step}</li>
                      ))}
                    </ul>
                  </div>
                </div>

                <div className="pt-3 border-t border-slate-100">
                  <Button variant="outline" size="sm" asChild>
                    <Link
                      href={`/scan?prefill=${encodeURIComponent(
                        scam.sampleMessage
                      )}`}
                    >
                      <ScanSearch className="h-4 w-4 text-[#0f4c81]" />
                      Scan a similar message
                    </Link>
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    </div>
  );
}
