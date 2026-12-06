"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import {
  Clock,
  Upload,
  X,
  Loader2,
  AlertCircle,
  Sparkles,
  CheckCircle2,
  ShieldAlert,
  ArrowLeft,
  ShieldCheck,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/components/ui/toast";
import {
  INCIDENT_TYPES,
  getIncidentConfig,
  getMissingRequiredFields,
  type IncidentField,
  type IncidentType,
} from "@/lib/incident-types";
import type { SupportedLanguage } from "@/lib/scam/types";

interface NewCaseWizardProps {
  language: SupportedLanguage;
  linkedScan?: {
    id: string;
    inputText: string;
    scamType: string;
    verdict: string;
    riskScore: number;
    defaultUpi?: string;
  } | null;
}

interface UploadedImage {
  name: string;
  mimeType: "image/png" | "image/jpeg" | "image/webp";
  base64: string;
  previewUrl: string;
}

const MAX_IMAGES = 3;
const MAX_IMAGE_BYTES = 4 * 1024 * 1024;
const ALLOWED_MIME = new Set(["image/png", "image/jpeg", "image/webp"]);

type WhenPreset = "just_now" | "30m" | "2h" | "custom";

function toLocalDatetimeValue(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(
    date.getDate()
  )}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const res = typeof reader.result === "string" ? reader.result : "";
      resolve(res.includes(",") ? res.split(",")[1] ?? "" : res);
    };
    reader.onerror = () => reject(new Error("Could not read file"));
    reader.readAsDataURL(file);
  });
}

function computePaidAtIso(whenPreset: WhenPreset, customPaidAt: string): string {
  const now = Date.now();
  if (whenPreset === "just_now") return new Date(now).toISOString();
  if (whenPreset === "30m") return new Date(now - 30 * 60 * 1000).toISOString();
  if (whenPreset === "2h") return new Date(now - 2 * 60 * 60 * 1000).toISOString();
  const parsed = new Date(customPaidAt);
  return Number.isNaN(parsed.getTime())
    ? new Date(now).toISOString()
    : parsed.toISOString();
}

export function NewCaseWizard({ language, linkedScan }: NewCaseWizardProps) {
  const router = useRouter();
  const { toast } = useToast();

  const [incidentType, setIncidentType] = useState<IncidentType>("money_lost");
  const cfg = getIncidentConfig(incidentType);

  // Payment / incident timing
  const [whenPreset, setWhenPreset] = useState<WhenPreset>("just_now");
  const [customPaidAt, setCustomPaidAt] = useState<string>(() =>
    toLocalDatetimeValue(new Date())
  );

  // Extraction source
  const [alertText, setAlertText] = useState("");
  const [images, setImages] = useState<UploadedImage[]>([]);

  // Track the latest images so we only revoke object URLs on unmount.
  // Removed images are revoked explicitly in removeImage().
  const imagesRef = useRef(images);
  useEffect(() => {
    imagesRef.current = images;
  }, [images]);

  const [extracting, setExtracting] = useState(false);
  const [extractError, setExtractError] = useState<string | null>(null);
  const [extractionDone, setExtractionDone] = useState(false);

  // Editable answers keyed by config field name
  const [answers, setAnswers] = useState<Record<string, string>>(() => ({
    ...(linkedScan?.defaultUpi ? { receiverUpi: linkedScan.defaultUpi } : {}),
  }));

  const [shareWithCommunity, setShareWithCommunity] = useState(true);
  const [creating, setCreating] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  useEffect(() => {
    return () => {
      for (const img of imagesRef.current) {
        URL.revokeObjectURL(img.previewUrl);
      }
    };
  }, []);

  function setAnswer(name: string, value: string) {
    setAnswers((prev) => ({ ...prev, [name]: value }));
  }

  function handleSelectIncidentType(next: IncidentType) {
    setIncidentType(next);
    setExtractionDone(false);
    setExtractError(null);
    setAnswers(
      next === "money_lost" && linkedScan?.defaultUpi
        ? { receiverUpi: linkedScan.defaultUpi }
        : {}
    );
  }

  async function handleImageFiles(files: FileList | null) {
    if (!files) return;
    setExtractError(null);
    const next = [...images];
    for (const file of Array.from(files)) {
      if (next.length >= MAX_IMAGES) {
        setExtractError(`Maximum ${MAX_IMAGES} screenshots allowed.`);
        break;
      }
      if (!ALLOWED_MIME.has(file.type)) {
        setExtractError(`Unsupported file (${file.name}). Use PNG, JPG, or WebP.`);
        continue;
      }
      if (file.size > MAX_IMAGE_BYTES) {
        setExtractError(`${file.name} exceeds 4 MB.`);
        continue;
      }
      const base64 = await fileToBase64(file);
      next.push({
        name: file.name,
        mimeType: file.type as UploadedImage["mimeType"],
        base64,
        previewUrl: URL.createObjectURL(file),
      });
    }
    setImages(next);
  }

  function removeImage(idx: number) {
    setImages((prev) => {
      const target = prev[idx];
      if (target) URL.revokeObjectURL(target.previewUrl);
      return prev.filter((_, i) => i !== idx);
    });
  }

  async function handleExtract() {
    setExtractError(null);
    if (alertText.trim().length < 3 && images.length === 0) {
      setExtractError(
        "Paste the scam message / call notes or upload at least 1 screenshot."
      );
      return;
    }

    setExtracting(true);
    try {
      const res = await fetch("/api/cases/extract", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          incidentType,
          text: alertText,
          images: images.map((i) => ({
            mimeType: i.mimeType,
            base64: i.base64,
          })),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setExtractError(
          data.error || "Extraction failed. Edit fields manually below."
        );
        return;
      }

      const extracted = (data.extracted ?? {}) as {
        answers?: Record<string, string>;
        extractedText?: string;
      };
      const filled: Record<string, string> = {};
      for (const [key, value] of Object.entries(extracted.answers ?? {})) {
        if (typeof value === "string" && value.trim()) filled[key] = value;
      }
      setAnswers((prev) => ({ ...prev, ...filled }));

      if (extracted.extractedText && !alertText.trim()) {
        setAlertText(extracted.extractedText);
      }

      setExtractionDone(true);
      toast({
        title: data.usedFallback
          ? "Extracted using pattern matcher"
          : "Details extracted",
        description: "Please verify and edit every field below before creating the case.",
        variant: "info",
      });
    } catch {
      setExtractError(
        "Network error during extraction. You can still enter fields manually."
      );
    } finally {
      setExtracting(false);
    }
  }

  async function handleCreateCase(e: React.FormEvent) {
    e.preventDefault();
    setSubmitError(null);

    const missing = getMissingRequiredFields(cfg, answers);
    if (missing.length > 0) {
      const labels = missing.map((name) => {
        const field = cfg.fields.find((f) => f.name === name);
        return field ? field.label[language] : name;
      });
      setSubmitError(`Please fill in: ${labels.join(", ")}`);
      return;
    }

    setCreating(true);
    try {
      const res = await fetch("/api/cases", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          scanId: linkedScan?.id ?? null,
          incidentType,
          paidAt: computePaidAtIso(whenPreset, customPaidAt),
          answers,
          rawSourceText: [alertText.trim(), linkedScan?.inputText]
            .filter(Boolean)
            .join("\n\n"),
          shareWithCommunity,
          language,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setSubmitError(data.error || "Could not create the Golden Hour case.");
        return;
      }

      toast({
        title: "Golden Hour case opened",
        description: "Start with the 1930 step and your generated script.",
        variant: "success",
      });
      router.push(`/cases/${data.case.id}`);
      router.refresh();
    } catch {
      setSubmitError("Network error while creating the case.");
    } finally {
      setCreating(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <Link
            href="/cases"
            className="inline-flex items-center gap-1 text-xs font-medium text-[#0f4c81] hover:underline mb-2"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            All Golden Hour Cases
          </Link>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 flex items-center gap-2">
            <Clock className="h-6 w-6 text-red-600" />
            Start a Golden Hour Case
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Tell us what happened, review every field carefully, and get ready-to-use
            scripts for 1930, your bank, and cybercrime.gov.in.
          </p>
        </div>
      </div>

      {linkedScan && (
        <Card className="border-red-200 bg-red-50/40">
          <CardContent className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <Badge variant="scam">
                  <ShieldAlert className="h-3.5 w-3.5" />
                  Linked Scan · {linkedScan.scamType}
                </Badge>
                <span className="text-xs text-slate-500">
                  Risk {linkedScan.riskScore}/100
                </span>
              </div>
              <p className="text-xs text-slate-700 line-clamp-2">
                {linkedScan.inputText}
              </p>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Step 1: Incident type */}
      <Card>
        <CardHeader>
          <CardTitle>1. What kind of incident is this?</CardTitle>
          <CardDescription>
            The questions, checklist and evidence pack adapt to the incident you pick.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid gap-2.5 sm:grid-cols-2">
            {INCIDENT_TYPES.map((type) => {
              const option = getIncidentConfig(type);
              const active = incidentType === type;
              return (
                <button
                  key={type}
                  type="button"
                  onClick={() => handleSelectIncidentType(type)}
                  className={`rounded-lg border p-3 text-left transition-colors cursor-pointer ${
                    active
                      ? "border-[#0f4c81] bg-sky-50"
                      : "border-slate-200 bg-white hover:bg-slate-50"
                  }`}
                >
                  <span className="block text-sm font-semibold text-slate-900">
                    {option.label[language]}
                  </span>
                  <span className="mt-0.5 block text-xs text-slate-600">
                    {option.description[language]}
                  </span>
                </button>
              );
            })}
          </div>
        </CardContent>
      </Card>

      {/* Step 2: Timing + Screenshot / message extraction */}
      <Card>
        <CardHeader>
          <CardTitle>2. When did it happen &amp; what happened?</CardTitle>
          <CardDescription>
            Screenshots are processed in-memory and never stored on Satark Saathi servers.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-5">
          <div className="space-y-2">
            <label className="text-sm font-medium text-slate-800 block">
              When did this happen?
            </label>
            <div className="flex flex-wrap gap-2">
              {(
                [
                  { id: "just_now", label: "Just now (Default)" },
                  { id: "30m", label: "~30 mins ago" },
                  { id: "2h", label: "~2 hours ago" },
                  { id: "custom", label: "Exact date & time" },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setWhenPreset(opt.id)}
                  className={`rounded-lg border px-3 py-1.5 text-xs font-medium cursor-pointer transition-colors ${
                    whenPreset === opt.id
                      ? "border-[#0f4c81] bg-[#0f4c81] text-white"
                      : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
            {whenPreset === "custom" && (
              <div className="pt-2 max-w-xs">
                <Input
                  type="datetime-local"
                  value={customPaidAt}
                  onChange={(e) => setCustomPaidAt(e.target.value)}
                />
              </div>
            )}
          </div>

          <div className="grid gap-4 lg:grid-cols-2">
            <div className="space-y-2">
              <label
                htmlFor="incident-text"
                className="text-sm font-medium text-slate-800 block"
              >
                Paste the scam message, call notes or alert text
              </label>
              <Textarea
                id="incident-text"
                rows={5}
                placeholder="e.g. The caller claimed to be from my bank and asked me to share the OTP..."
                value={alertText}
                onChange={(e) => setAlertText(e.target.value)}
              />
            </div>

            <div className="space-y-2">
              <span className="text-sm font-medium text-slate-800 block">
                Or upload up to 3 screenshots (max 4 MB each)
              </span>
              <label className="flex flex-col items-center justify-center rounded-xl border-2 border-dashed border-slate-300 bg-slate-50/70 px-4 py-6 text-center hover:border-[#0f4c81] cursor-pointer">
                <Upload className="h-5 w-5 text-[#0f4c81] mb-1.5" />
                <span className="text-xs font-medium text-slate-800">
                  Select a chat, SMS, or bank screenshot
                </span>
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  multiple
                  className="sr-only"
                  onChange={(e) => {
                    handleImageFiles(e.target.files);
                    e.target.value = "";
                  }}
                />
              </label>

              {images.length > 0 && (
                <div className="grid grid-cols-3 gap-2 pt-1">
                  {images.map((img, idx) => (
                    <div
                      key={idx}
                      className="relative rounded-lg border border-slate-200 bg-white p-1"
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={img.previewUrl}
                        alt={img.name}
                        className="h-16 w-full rounded object-cover"
                      />
                      <button
                        type="button"
                        onClick={() => removeImage(idx)}
                        aria-label="Remove screenshot"
                        className="absolute -right-1.5 -top-1.5 rounded-full bg-slate-900 p-0.5 text-white hover:bg-red-600 cursor-pointer"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {extractError && (
            <div className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-800">
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
              <span>{extractError}</span>
            </div>
          )}

          <div className="flex flex-wrap items-center gap-3">
            <Button
              type="button"
              variant="secondary"
              onClick={handleExtract}
              disabled={extracting}
            >
              {extracting ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Sparkles className="h-4 w-4" />
              )}
              {extracting ? "Extracting fields..." : "Extract details with AI"}
            </Button>
            {extractionDone && (
              <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700">
                <CheckCircle2 className="h-4 w-4" />
                Fields populated — verify every field below before confirming.
              </span>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Step 3: Review & Edit Every Field Before Confirming */}
      <Card>
        <CardHeader>
          <CardTitle>3. Review &amp; edit the details before confirming</CardTitle>
          <CardDescription>
            AI extraction can misread details. Double-check every value against your
            bank app, message or receipt.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleCreateCase} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {cfg.fields.map((field) => (
                <FieldInput
                  key={field.name}
                  field={field}
                  language={language}
                  value={answers[field.name] ?? ""}
                  onChange={(value) => setAnswer(field.name, value)}
                />
              ))}
            </div>

            <label
              htmlFor="community-warning"
              className="flex items-start gap-2.5 rounded-lg border border-slate-200 bg-slate-50/70 p-3 cursor-pointer"
            >
              <Checkbox
                id="community-warning"
                checked={shareWithCommunity}
                onCheckedChange={(val) => setShareWithCommunity(Boolean(val))}
                className="mt-0.5"
              />
              <span className="text-xs text-slate-700">
                Add the scammer identifiers I entered (UPI, account, phone, website) to
                Satark Saathi&apos;s community warning list so others can be alerted.
                Turn this off to keep them private.
              </span>
            </label>

            {submitError && (
              <div className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-800">
                <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                <span>{submitError}</span>
              </div>
            )}

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Button
                type="submit"
                variant="destructive"
                size="lg"
                disabled={creating}
              >
                {creating && <Loader2 className="h-4 w-4 animate-spin" />}
                Confirm &amp; start Golden Hour case
              </Button>
            </div>

            <div className="flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-[11px] text-amber-900">
              <ShieldCheck className="h-4 w-4 shrink-0 mt-0.5" />
              <span>
                This is a self-help tool, not a legal document, and Satark Saathi is not
                affiliated with the Government of India. It does not guarantee that money
                or access will be recovered. For official help call 1930 or visit
                cybercrime.gov.in.
              </span>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}

function FieldInput({
  field,
  language,
  value,
  onChange,
}: {
  field: IncidentField;
  language: SupportedLanguage;
  value: string;
  onChange: (value: string) => void;
}) {
  const label = field.label[language] || field.label.en;
  const help = field.help ? field.help[language] || field.help.en : "";
  const placeholder = field.placeholder
    ? field.placeholder[language] || field.placeholder.en
    : "";
  const isWide = field.type === "textarea";

  return (
    <div className={`space-y-1.5 ${isWide ? "sm:col-span-2 lg:col-span-3" : ""}`}>
      <label
        htmlFor={`field-${field.name}`}
        className="text-xs font-semibold text-slate-700"
      >
        {label}
        {field.required ? " *" : ""}
      </label>

      {field.type === "textarea" ? (
        <Textarea
          id={`field-${field.name}`}
          rows={3}
          placeholder={placeholder}
          value={value}
          onChange={(e) => onChange(e.target.value)}
        />
      ) : field.type === "select" ? (
        <select
          id={`field-${field.name}`}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="flex h-10 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0f4c81]/30"
        >
          <option value=""></option>
          {field.options?.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label[language] || opt.label.en}
            </option>
          ))}
        </select>
      ) : (
        <Input
          id={`field-${field.name}`}
          type={field.type === "number" ? "number" : "text"}
          placeholder={placeholder}
          value={value}
          onChange={(e) => onChange(e.target.value)}
        />
      )}

      {help && <p className="text-[11px] text-slate-500">{help}</p>}
    </div>
  );
}
