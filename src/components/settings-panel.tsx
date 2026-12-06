"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import {
  Languages,
  Trash2,
  Loader2,
  AlertTriangle,
  ShieldCheck,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { useToast } from "@/components/ui/toast";
import {
  LANGUAGE_LABELS,
  SUPPORTED_LANGUAGES,
  type SupportedLanguage,
} from "@/lib/scam/types";

interface SettingsPanelProps {
  initialLanguage: SupportedLanguage;
  userEmail: string;
  userName: string;
}

export function SettingsPanel({
  initialLanguage,
  userEmail,
  userName,
}: SettingsPanelProps) {
  const router = useRouter();
  const { toast } = useToast();

  const [language, setLanguage] = useState<SupportedLanguage>(initialLanguage);
  const [savingLang, setSavingLang] = useState(false);

  const [confirmText, setConfirmText] = useState("");
  const [deleting, setDeleting] = useState(false);

  async function handleSaveLanguage(nextLang: SupportedLanguage) {
    setLanguage(nextLang);
    setSavingLang(true);
    try {
      const res = await fetch("/api/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ language: nextLang }),
      });
      if (!res.ok) throw new Error("Failed");
      toast({
        title: "Language preference saved",
        description: `UI and AI explanations will default to ${LANGUAGE_LABELS[nextLang].name}.`,
        variant: "success",
      });
      router.refresh();
    } catch {
      toast({
        title: "Could not save language setting",
        variant: "error",
      });
    } finally {
      setSavingLang(false);
    }
  }

  async function handleDeleteAccount(e: React.FormEvent) {
    e.preventDefault();
    if (confirmText.trim().toUpperCase() !== "DELETE") {
      toast({
        title: "Confirmation required",
        description: "Type DELETE in the confirmation box to proceed.",
        variant: "error",
      });
      return;
    }

    setDeleting(true);
    try {
      const res = await fetch("/api/account/delete", {
        method: "DELETE",
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || "Delete failed");
      }
      toast({
        title: "Your account and data have been deleted",
        variant: "info",
      });
      router.push("/");
      router.refresh();
    } catch (err) {
      toast({
        title: "Could not delete data",
        description: err instanceof Error ? err.message : "Please try again.",
        variant: "error",
      });
      setDeleting(false);
    }
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <ShieldCheck className="h-5 w-5 text-[#0f4c81]" />
            Account Profile
          </CardTitle>
          <CardDescription>
            Signed in as <strong>{userName || userEmail}</strong> ({userEmail}).
          </CardDescription>
        </CardHeader>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Languages className="h-5 w-5 text-[#0f4c81]" />
            Preferred Language
          </CardTitle>
          <CardDescription>
            Controls UI labels, AI scan explanations, and Golden Hour scripts.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-wrap items-center gap-2.5">
          {SUPPORTED_LANGUAGES.map((lang) => (
            <Button
              key={lang}
              type="button"
              variant={language === lang ? "default" : "outline"}
              onClick={() => handleSaveLanguage(lang)}
              disabled={savingLang}
            >
              {LANGUAGE_LABELS[lang].native} ({LANGUAGE_LABELS[lang].name})
            </Button>
          ))}
        </CardContent>
      </Card>

      <Card className="border-red-200 bg-red-50/30">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-red-700">
            <AlertTriangle className="h-5 w-5" />
            Delete My Data &amp; Account
          </CardTitle>
          <CardDescription className="text-slate-700">
            Permanently removes your scans, Golden Hour cases, step checklists, quiz scores, settings, and Satark Saathi account. Uploaded screenshots are never stored in the first place.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleDeleteAccount} className="space-y-3 max-w-md">
            <div className="space-y-1.5">
              <label
                htmlFor="confirm-delete"
                className="text-xs font-semibold text-slate-700 block"
              >
                Type <span className="font-mono text-red-700">DELETE</span> to permanently erase your account
              </label>
              <Input
                id="confirm-delete"
                placeholder="DELETE"
                value={confirmText}
                onChange={(e) => setConfirmText(e.target.value)}
                disabled={deleting}
              />
            </div>
            <Button
              type="submit"
              variant="destructive"
              disabled={deleting || confirmText.trim().toUpperCase() !== "DELETE"}
            >
              {deleting ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Trash2 className="h-4 w-4" />
              )}
              {deleting ? "Deleting all data..." : "Permanently Delete My Data"}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
