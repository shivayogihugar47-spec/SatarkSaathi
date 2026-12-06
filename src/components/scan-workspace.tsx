"use client";

import { useEffect, useRef, useState } from "react";
import {
  FileText,
  Link2,
  Image as ImageIcon,
  Upload,
  X,
  Loader2,
  AlertCircle,
  History,
  Languages,
  ShieldCheck,
  Clock,
  TrendingUp,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/components/ui/toast";
import {
  ScanResultView,
  type ScanRecordView,
} from "@/components/scan-result-view";
import { UI_COPY } from "@/lib/i18n";
import {
  LANGUAGE_LABELS,
  SUPPORTED_LANGUAGES,
  type IdentifierReportMatch,
  type SupportedLanguage,
} from "@/lib/scam/types";

interface ScanWorkspaceProps {
  initialLanguage: SupportedLanguage;
  initialRecentScans: ScanRecordView[];
  initialSelectedScan?: ScanRecordView | null;
  initialPrefill?: string;
}

interface UploadedImage {
  name: string;
  sizeBytes: number;
  mimeType: "image/png" | "image/jpeg" | "image/webp";
  base64: string;
  previewUrl: string;
}

const MAX_IMAGES = 3;
const MAX_IMAGE_BYTES = 4 * 1024 * 1024;
const ALLOWED_MIME = new Set(["image/png", "image/jpeg", "image/webp"]);

function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === "string" ? reader.result : "";
      const base64 = result.includes(",") ? result.split(",")[1] ?? "" : result;
      resolve(base64);
    };
    reader.onerror = () => reject(new Error("Could not read file"));
    reader.readAsDataURL(file);
  });
}

export function ScanWorkspace({
  initialLanguage,
  initialRecentScans,
  initialSelectedScan = null,
  initialPrefill = "",
}: ScanWorkspaceProps) {
  const [language, setLanguage] = useState<SupportedLanguage>(initialLanguage);
  const [inputType, setInputType] = useState<"text" | "url" | "screenshot">("text");
  const [text, setText] = useState(initialPrefill);
  const [url, setUrl] = useState("");
  const [images, setImages] = useState<UploadedImage[]>([]);

  // Track the latest images so we only revoke object URLs on unmount.
  // Removed images are revoked explicitly in removeImage().
  const imagesRef = useRef(images);
  useEffect(() => {
    imagesRef.current = images;
  }, [images]);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [activeScan, setActiveScan] = useState<ScanRecordView | null>(
    initialSelectedScan
  );
  const [recentScans, setRecentScans] =
    useState<ScanRecordView[]>(initialRecentScans);

  const { toast } = useToast();
  const copy = UI_COPY[language];

  useEffect(() => {
    return () => {
      for (const img of imagesRef.current) {
        URL.revokeObjectURL(img.previewUrl);
      }
    };
  }, []);

  async function handleLanguageChange(nextLang: SupportedLanguage) {
    setLanguage(nextLang);
    fetch("/api/settings", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ language: nextLang }),
    }).catch(() => {});
    toast({
      title: `Language set to ${LANGUAGE_LABELS[nextLang].name}`,
      variant: "info",
    });
  }

  async function handleImageFiles(files: FileList | null) {
    if (!files) return;
    setError(null);

    const nextImages: UploadedImage[] = [...images];
    for (const file of Array.from(files)) {
      if (nextImages.length >= MAX_IMAGES) {
        setError(`You can upload up to ${MAX_IMAGES} screenshots per scan.`);
        break;
      }
      if (!ALLOWED_MIME.has(file.type)) {
        setError(`Unsupported file type (${file.name}). Use PNG, JPG, or WebP.`);
        continue;
      }
      if (file.size > MAX_IMAGE_BYTES) {
        setError(`${file.name} exceeds the 4 MB limit.`);
        continue;
      }
      const base64 = await fileToBase64(file);
      nextImages.push({
        name: file.name,
        sizeBytes: file.size,
        mimeType: file.type as UploadedImage["mimeType"],
        base64,
        previewUrl: URL.createObjectURL(file),
      });
    }
    setImages(nextImages);
  }

  function removeImage(index: number) {
    setImages((prev) => {
      const target = prev[index];
      if (target) URL.revokeObjectURL(target.previewUrl);
      return prev.filter((_, i) => i !== index);
    });
  }

  async function handleAnalyze(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (inputType === "text" && text.trim().length < 3) {
      setError("Please paste a suspicious message (at least 3 characters).");
      return;
    }
    if (inputType === "url" && url.trim().length < 4) {
      setError("Please enter a URL or domain name to inspect.");
      return;
    }
    if (inputType === "screenshot" && images.length === 0) {
      setError("Please upload at least 1 screenshot.");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/scan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          inputType,
          text: inputType === "text" ? text : "",
          url: inputType === "url" ? url : "",
          language,
          images:
            inputType === "screenshot"
              ? images.map((img) => ({
                  mimeType: img.mimeType,
                  base64: img.base64,
                }))
              : [],
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Scan failed. Please try again.");
        return;
      }

      const savedScan = data.scan as ScanRecordView;
      setActiveScan(savedScan);
      setRecentScans((prev) => [
        savedScan,
        ...prev.filter((s) => s.id !== savedScan.id).slice(0, 14),
      ]);
      toast({
        title: `Scan complete: ${savedScan.verdict.toUpperCase()} (${savedScan.riskScore}/100)`,
        variant: savedScan.verdict === "scam" ? "error" : savedScan.verdict === "safe" ? "success" : "info",
      });
    } catch {
      setError("Network error while running scan. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  function handleIdentifiersUpdated(updated: IdentifierReportMatch[]) {
    if (!activeScan) return;
    const map = new Map(updated.map((u) => [`${u.kind}:${u.valueNormalized}`, u]));
    const nextIdentifiers = (activeScan.result.identifiers ?? []).map((id) => {
      const match = map.get(`${id.kind}:${id.valueNormalized}`);
      return match ? { ...id, ...match } : id;
    });
    const nextScan: ScanRecordView = {
      ...activeScan,
      result: {
        ...activeScan.result,
        identifiers: nextIdentifiers,
      },
    };
    setActiveScan(nextScan);
    setRecentScans((prev) =>
      prev.map((s) => (s.id === nextScan.id ? nextScan : s))
    );
  }

  return (
    <div className="space-y-10">
      {/* ── Page Header ─────────────────────────────────── */}
      <header className="space-y-6">
        {/* Breadcrumb pill */}
        <div className="inline-flex items-center gap-2 rounded-full border border-[#0f4c81]/15 bg-[#0f4c81]/5 px-3.5 py-1.5">
          <ShieldCheck className="h-3.5 w-3.5 text-[#0f4c81]" />
          <span className="text-[11px] font-semibold uppercase tracking-widest text-[#0f4c81]">
            Satark Saathi · Scam Check
          </span>
        </div>

        <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
          <div className="space-y-2">
            <h1 className="font-serif text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
              {copy.scanTitle}
            </h1>
            <p className="max-w-xl text-base leading-7 text-slate-500">
              {copy.scanSubtitle}
            </p>
          </div>

          {/* Language switcher */}
          <div className="flex flex-col gap-1.5 sm:items-end">
            <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-widest text-slate-400">
              <Languages className="h-3.5 w-3.5" />
              {copy.languageLabel}
            </span>
            <div
              role="group"
              aria-label={copy.languageLabel}
              className="inline-flex w-fit rounded-xl border border-slate-200 bg-white p-1 shadow-sm"
            >
              {SUPPORTED_LANGUAGES.map((lang) => (
                <button
                  key={lang}
                  type="button"
                  aria-pressed={language === lang}
                  onClick={() => handleLanguageChange(lang)}
                  className={`min-w-[70px] rounded-lg px-4 py-1.5 text-xs font-semibold transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0f4c81] ${
                    language === lang
                      ? "bg-[#0f4c81] text-white shadow"
                      : "text-slate-500 hover:text-[#0f4c81]"
                  }`}
                >
                  {LANGUAGE_LABELS[lang].native}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Stats strip */}
        <div className="grid grid-cols-3 gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:grid-cols-3">
          {[
            { icon: ShieldCheck, label: "Rule engine", value: "50+ patterns", color: "text-[#0f4c81]", bg: "bg-[#0f4c81]/8" },
            { icon: TrendingUp, label: "Community registry", value: "Live database", color: "text-emerald-700", bg: "bg-emerald-50" },
            { icon: Clock, label: "Response time", value: "< 3 seconds", color: "text-amber-700", bg: "bg-amber-50" },
          ].map(({ icon: Icon, label, value, color, bg }) => (
            <div key={label} className="flex items-center gap-3">
              <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${bg}`}>
                <Icon className={`h-4 w-4 ${color}`} />
              </span>
              <div className="min-w-0">
                <p className="truncate text-[11px] font-medium text-slate-400">{label}</p>
                <p className={`text-sm font-semibold ${color}`}>{value}</p>
              </div>
            </div>
          ))}
        </div>
      </header>

      {/* ── Two-column workspace ─────────────────────────── */}
      <div className="grid gap-6 lg:grid-cols-[1fr_320px]">

        {/* ── Scanner Card ── */}
        <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          {/* Card hero */}
          <div className="relative overflow-hidden bg-gradient-to-br from-[#0d3f6e] via-[#0f4c81] to-[#1a5fa0] px-6 py-6 text-white sm:px-8">
            {/* Decorative blobs */}
            <div className="pointer-events-none absolute -right-10 -top-10 h-40 w-40 rounded-full bg-white/5" />
            <div className="pointer-events-none absolute -bottom-12 right-20 h-32 w-32 rounded-full bg-[#d71920]/10 blur-2xl" />
            <div className="relative flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-sky-200/80">
                  Evidence Intake
                </p>
                <h2 className="mt-1 text-xl font-bold sm:text-2xl">
                  Submit evidence to inspect
                </h2>
                <p className="mt-1 text-sm text-sky-100/70">
                  Rule engine · community registry · vision AI
                </p>
              </div>
              <div className="flex w-fit shrink-0 items-center gap-2 rounded-full border border-white/15 bg-white/10 px-4 py-2 text-[11px] font-semibold text-sky-50 backdrop-blur-sm">
                <ShieldCheck className="h-3.5 w-3.5 text-[#ff9ba0]" />
                Screenshots never stored
              </div>
            </div>
          </div>

          <div className="p-5 sm:p-7">
            <form onSubmit={handleAnalyze} className="space-y-6">
              {/* Input type tabs */}
              <Tabs
                value={inputType}
                onValueChange={(v) =>
                  setInputType(v as "text" | "url" | "screenshot")
                }
              >
                <TabsList className="grid h-auto w-full grid-cols-3 gap-1 rounded-xl border border-slate-200 bg-slate-50 p-1">
                  <TabsTrigger
                    value="text"
                    className="flex items-center justify-center gap-2 rounded-lg py-2 text-sm font-semibold transition-all data-[state=active]:bg-white data-[state=active]:text-[#0f4c81] data-[state=active]:shadow-sm"
                  >
                    <FileText className="h-4 w-4" />
                    <span className="truncate">{copy.tabText}</span>
                  </TabsTrigger>
                  <TabsTrigger
                    value="url"
                    className="flex min-w-0 items-center justify-center gap-2 rounded-lg py-2 text-sm font-semibold transition-all data-[state=active]:bg-white data-[state=active]:text-[#0f4c81] data-[state=active]:shadow-sm"
                  >
                    <Link2 className="h-4 w-4" />
                    <span className="truncate">{copy.tabUrl}</span>
                  </TabsTrigger>
                  <TabsTrigger
                    value="screenshot"
                    className="flex min-w-0 items-center justify-center gap-2 rounded-lg py-2 text-sm font-semibold transition-all data-[state=active]:bg-white data-[state=active]:text-[#0f4c81] data-[state=active]:shadow-sm"
                  >
                    <ImageIcon className="h-4 w-4" />
                    <span className="truncate">{copy.tabScreenshot}</span>
                  </TabsTrigger>
                </TabsList>

                <div className="mt-4">
                  <TabsContent value="text">
                    <Textarea
                      rows={6}
                      placeholder={copy.textPlaceholder}
                      value={text}
                      onChange={(e) => setText(e.target.value)}
                      disabled={loading}
                      className="min-h-44 resize-y rounded-xl border-slate-200 bg-slate-50/60 p-4 text-[15px] leading-7 text-slate-800 shadow-none transition placeholder:text-slate-400 focus-visible:border-[#0f4c81] focus-visible:bg-white focus-visible:ring-2 focus-visible:ring-[#0f4c81]/15"
                    />
                  </TabsContent>

                  <TabsContent value="url">
                    <div className="space-y-2">
                      <Input
                        type="text"
                        placeholder={copy.urlPlaceholder}
                        value={url}
                        onChange={(e) => setUrl(e.target.value)}
                        disabled={loading}
                        className="h-12 rounded-xl border-slate-200 bg-slate-50/60 px-4 text-sm text-slate-800 shadow-none transition focus-visible:border-[#0f4c81] focus-visible:bg-white focus-visible:ring-2 focus-visible:ring-[#0f4c81]/15"
                      />
                      <p className="px-1 text-xs leading-5 text-slate-500">
                        Checks typosquatted Indian brands (SBI, HDFC, Paytm, India Post, IRCTC), shorteners, punycode, raw IPs, and suspicious TLDs.
                      </p>
                    </div>
                  </TabsContent>

                  <TabsContent value="screenshot">
                    <div className="space-y-3">
                      <label className="flex min-h-44 cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-slate-200 bg-slate-50/60 px-4 py-8 text-center transition-all hover:border-[#0f4c81]/50 hover:bg-sky-50/40">
                        <span className="mb-3 flex h-11 w-11 items-center justify-center rounded-xl border border-slate-200 bg-white text-[#0f4c81] shadow-sm">
                          <Upload className="h-5 w-5" />
                        </span>
                        <span className="text-sm font-semibold text-slate-700">
                          Click to select up to 3 screenshots
                        </span>
                        <span className="mt-1 max-w-xs text-xs text-slate-400">
                          {copy.screenshotHint}
                        </span>
                        <input
                          type="file"
                          accept="image/png,image/jpeg,image/webp"
                          multiple
                          className="sr-only"
                          disabled={loading}
                          onChange={(e) => {
                            handleImageFiles(e.target.files);
                            e.target.value = "";
                          }}
                        />
                      </label>

                      {images.length > 0 && (
                        <div className="grid grid-cols-3 gap-3">
                          {images.map((img, idx) => (
                            <div
                              key={idx}
                              className="group relative rounded-xl border border-slate-200 bg-white p-1.5 shadow-sm"
                            >
                              {/* eslint-disable-next-line @next/next/no-img-element */}
                              <img
                                src={img.previewUrl}
                                alt={img.name}
                                className="h-24 w-full rounded-lg object-cover"
                              />
                              <button
                                type="button"
                                onClick={() => removeImage(idx)}
                                aria-label="Remove screenshot"
                                className="absolute -right-2 -top-2 flex h-5 w-5 items-center justify-center rounded-full bg-slate-800 text-white shadow transition hover:bg-[#d71920]"
                              >
                                <X className="h-3 w-3" />
                              </button>
                              <p className="mt-1 truncate px-1 text-[11px] text-slate-400">
                                {img.name}
                              </p>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </TabsContent>
                </div>
              </Tabs>

              {/* Error */}
              {error && (
                <div
                  role="alert"
                  className="flex items-start gap-2.5 rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-sm text-red-800"
                >
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-500" />
                  <span>{error}</span>
                </div>
              )}

              {/* CTA row */}
              <div className="flex flex-col gap-3 border-t border-slate-100 pt-5 sm:flex-row sm:items-center sm:justify-between">
                <Button
                  type="submit"
                  size="lg"
                  className="h-11 rounded-xl bg-[#0f4c81] px-7 text-sm font-semibold shadow-sm transition-all hover:bg-[#0d3f6e] hover:shadow-md sm:w-auto"
                  disabled={loading}
                >
                  {loading && <Loader2 className="h-4 w-4 animate-spin" />}
                  {loading ? copy.analyzingButton : copy.analyzeButton}
                </Button>
                <p className="text-xs text-slate-400">
                  Powered by rule engine + AI · results in ~3 s
                </p>
              </div>
            </form>


          </div>
        </section>

        {/* ── Recent Scans Sidebar ── */}
        <aside className="hidden min-w-0 flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm lg:sticky lg:top-6 lg:flex lg:self-start lg:max-h-[calc(100vh-5rem)]">
          {/* Sidebar header */}
          <div className="flex items-center gap-3 border-b border-slate-100 px-5 py-4">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#0f4c81]/8 text-[#0f4c81]">
              <History className="h-4 w-4" />
            </span>
            <div>
              <p className="text-[10px] font-bold uppercase tracking-widest text-[#d71920]">
                Field log
              </p>
              <h2 className="text-sm font-bold text-slate-800">
                {copy.recentScansTitle}
              </h2>
            </div>
            {recentScans.length > 0 && (
              <span className="ml-auto flex h-5 min-w-5 items-center justify-center rounded-full bg-slate-100 px-1.5 text-[10px] font-bold text-slate-500">
                {recentScans.length}
              </span>
            )}
          </div>

          <div className="flex-1 overflow-y-auto p-3">
            {recentScans.length === 0 ? (
              <div className="flex min-h-48 flex-col items-center justify-center rounded-xl border border-dashed border-slate-200 bg-slate-50/60 px-5 text-center">
                <History className="h-5 w-5 text-slate-300" />
                <p className="mt-3 max-w-[14rem] text-xs leading-5 text-slate-400">
                  {copy.noRecentScans}
                </p>
              </div>
            ) : (
              <div className="space-y-1">
                {recentScans.map((item) => {
                  const isSelected = activeScan?.id === item.id;
                  const isSafe = item.verdict === "safe";
                  const isScam = item.verdict === "scam";
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setActiveScan(item)}
                      aria-pressed={isSelected}
                      className={`relative w-full rounded-xl border px-3.5 py-3 text-left transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0f4c81] ${
                        isSelected
                          ? "border-[#0f4c81]/25 bg-[#f2f7fb]"
                          : "border-transparent hover:bg-slate-50"
                      }`}
                    >
                      {isSelected && (
                        <span className="absolute left-0 top-1/2 h-7 w-[3px] -translate-y-1/2 rounded-r-full bg-[#0f4c81]" />
                      )}
                      <div className="mb-1.5 flex items-center justify-between gap-2">
                        <span
                          className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${
                            isSafe
                              ? "bg-emerald-50 text-emerald-700"
                              : isScam
                                ? "bg-red-50 text-red-700"
                                : "bg-amber-50 text-amber-700"
                          }`}
                        >
                          <span
                            className={`h-1.5 w-1.5 rounded-full ${
                              isSafe ? "bg-emerald-500" : isScam ? "bg-red-500" : "bg-amber-500"
                            }`}
                          />
                          {item.verdict} · {item.riskScore}
                        </span>
                        <span className="text-[10px] text-slate-400">
                          {new Date(item.createdAt).toLocaleDateString("en-IN", {
                            day: "numeric",
                            month: "short",
                          })}
                        </span>
                      </div>
                      <p className="line-clamp-2 text-xs leading-5 text-slate-600">
                        {item.inputText}
                      </p>
                      <p className="mt-1 text-[10px] uppercase tracking-wider text-slate-400">
                        {item.inputType} scan{isSelected ? " · viewing" : ""}
                      </p>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </aside>
      </div>

      {/* ── Loading skeleton ─────────────────────────────── */}
      {loading && (
        <section
          aria-live="polite"
          className="animate-pulse rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
        >
          <div className="space-y-4">
            <div className="flex items-center gap-3">
              <div className="h-6 w-36 rounded-full bg-slate-200" />
              <div className="h-6 w-24 rounded-full bg-slate-200" />
            </div>
            <div className="h-3.5 w-3/4 rounded-full bg-slate-200" />
            <div className="h-3.5 w-2/3 rounded-full bg-slate-200" />
            <div className="h-3.5 w-1/2 rounded-full bg-slate-200" />
          </div>
        </section>
      )}

      {/* ── Active scan result ───────────────────────────── */}
      {!loading && activeScan && (
        <ScanResultView
          scan={activeScan}
          language={language}
          onIdentifiersUpdated={handleIdentifiersUpdated}
        />
      )}
    </div>
  );
}
