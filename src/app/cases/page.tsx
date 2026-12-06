import Link from "next/link";
import { redirect } from "next/navigation";
import { Clock, Plus, FileText, ArrowRight, PhoneCall } from "lucide-react";
import { Navbar } from "@/components/navbar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { getServerSession } from "@/lib/auth-helpers";
import {
  getCaseHeadline,
  getIncidentConfig,
  getIncidentLabel,
} from "@/lib/incident-types";
import { getUserCasesWithProgress } from "@/lib/cases/service";
import { getUserLanguageSetting } from "@/lib/scam/service";

export const dynamic = "force-dynamic";

function formatShortElapsed(paidAt: Date): string {
  const mins = Math.max(0, Math.floor((Date.now() - paidAt.getTime()) / 60000));
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ${mins % 60}m ago`;
  return `${Math.floor(hrs / 24)}d ago`;
}

export default async function CasesPage() {
  const session = await getServerSession();
  if (!session?.user) {
    redirect("/sign-in?callbackUrl=/cases");
  }

  const [userCases, language] = await Promise.all([
    getUserCasesWithProgress(session.user.id),
    getUserLanguageSetting(session.user.id),
  ]);

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar
        user={{
          id: session.user.id,
          name: session.user.name,
          email: session.user.email,
        }}
        language={language}
      />
      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-8 sm:px-6 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 flex items-center gap-2">
              <Clock className="h-6 w-6 text-red-600" />
              Golden Hour Cases
            </h1>
            <p className="text-sm text-slate-600 mt-1">
              Rapid response checklists, 1930 scripts, and printable evidence packs for active scams.
            </p>
          </div>
          <div className="flex flex-wrap gap-2.5">
            <Button variant="outline" asChild>
              <a href="tel:1930">
                <PhoneCall className="h-4 w-4 text-red-600" />
                Call 1930
              </a>
            </Button>
            <Button variant="destructive" asChild>
              <Link href="/cases/new">
                <Plus className="h-4 w-4" />
                New Golden Hour Case
              </Link>
            </Button>
          </div>
        </div>

        {userCases.length === 0 ? (
          <Card>
            <CardContent className="p-10 text-center space-y-4">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-red-50 text-red-600">
                <Clock className="h-6 w-6" />
              </div>
              <div className="space-y-1 max-w-md mx-auto">
                <h2 className="text-lg font-semibold text-slate-900">
                  No Golden Hour cases yet
                </h2>
                <p className="text-sm text-slate-600">
                  If you already transferred money or shared an OTP, start a Golden Hour case right away to extract transaction details and generate 1930 &amp; bank scripts.
                </p>
              </div>
              <Button variant="destructive" asChild>
                <Link href="/cases/new">
                  <Plus className="h-4 w-4" />
                  Start Golden Hour Case
                </Link>
              </Button>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-3">
            {userCases.map((c) => {
              const pct =
                c.totalSteps > 0
                  ? Math.round((c.doneCount / c.totalSteps) * 100)
                  : 0;
              const cfg = getIncidentConfig(c.extracted.incidentType);
              const headline =
                getCaseHeadline(cfg, c.extracted.answers) ||
                (c.amount ? `₹${c.amount}` : "");
              const secondary = [
                c.utr ? `UTR: ${c.utr}` : "",
                c.receiverUpi || c.receiverAccount || "",
              ]
                .filter(Boolean)
                .join(" · ");
              return (
                <Card key={c.id} className="hover:border-slate-300 transition-colors">
                  <CardContent className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="space-y-1.5 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge variant="outline">
                          {getIncidentLabel(c.extracted.incidentType, language)}
                        </Badge>
                        <Badge variant={c.status === "open" ? "scam" : "safe"}>
                          {c.status === "open" ? "Open" : "Closed"}
                        </Badge>
                        <span className="text-base font-bold text-slate-900">
                          {headline || cfg.label[language] || cfg.label.en}
                        </span>
                        <span className="text-xs text-slate-500">
                          Reported {formatShortElapsed(new Date(c.paidAt))}
                        </span>
                      </div>
                      {secondary && (
                        <p className="text-xs font-mono text-slate-600">
                          {secondary}
                        </p>
                      )}
                      <div className="flex items-center gap-3 pt-1 max-w-sm">
                        <div className="h-2 flex-1 rounded-full bg-slate-100 overflow-hidden">
                          <div
                            className="h-full bg-[#0f4c81] transition-all"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                        <span className="text-xs font-medium text-slate-600">
                          {c.doneCount}/{c.totalSteps} steps
                        </span>
                      </div>
                    </div>

                    <div className="flex flex-wrap gap-2 shrink-0">
                      <Button variant="outline" size="sm" asChild>
                        <Link href={`/cases/${c.id}/evidence`}>
                          <FileText className="h-4 w-4" />
                          Evidence Pack
                        </Link>
                      </Button>
                      <Button size="sm" asChild>
                        <Link href={`/cases/${c.id}`}>
                          Open Case
                          <ArrowRight className="h-4 w-4" />
                        </Link>
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
}
