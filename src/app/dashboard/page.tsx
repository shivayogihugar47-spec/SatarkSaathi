import Link from "next/link";
import { redirect } from "next/navigation";
import {
  LayoutDashboard,
  ScanSearch,
  ShieldAlert,
  Clock,
  Users,
  ArrowRight,
  Plus,
  BookOpen,
} from "lucide-react";
import { Navbar } from "@/components/navbar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { getServerSession } from "@/lib/auth-helpers";
import { getIncidentLabel } from "@/lib/incident-types";
import {
  getDashboardSummary,
  getUserLanguageSetting,
} from "@/lib/scam/service";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const session = await getServerSession();
  if (!session?.user) {
    redirect("/sign-in?callbackUrl=/dashboard");
  }

  const [summary, language] = await Promise.all([
    getDashboardSummary(session.user.id),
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
      <main className="mx-auto w-full min-w-0 max-w-6xl flex-1 space-y-5 px-3 py-5 sm:space-y-6 sm:px-6 sm:py-8">
        <div className="flex min-w-0 flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div className="min-w-0">
            <h1 className="flex min-w-0 items-center gap-2 text-xl font-bold text-slate-900 sm:text-3xl">
              <LayoutDashboard className="h-6 w-6 shrink-0 text-[#0f4c81]" />
              Protection Dashboard
            </h1>
            <p className="mt-1 max-w-2xl text-sm leading-5 text-slate-600">
              Overview of your scans, open Golden Hour cases, and active scam threats across India.
            </p>
          </div>
          <div className="grid grid-cols-1 gap-2.5 min-[400px]:grid-cols-2 sm:flex sm:flex-wrap">
            <Button className="w-full whitespace-nowrap sm:w-auto" asChild>
              <Link href="/scan">
                <ScanSearch className="h-4 w-4" />
                New Scan
              </Link>
            </Button>
            <Button className="w-full whitespace-nowrap sm:w-auto" variant="destructive" asChild>
              <Link href="/cases/new">
                <Plus className="h-4 w-4" />
                Start Golden Hour
              </Link>
            </Button>
          </div>
        </div>

        {/* Stats Cards */}
        <div className="grid min-w-0 grid-cols-1 gap-3 min-[420px]:grid-cols-2 sm:grid-cols-3 sm:gap-4">
          <Card className="min-w-0">
            <CardContent className="flex items-center justify-between gap-3 p-4 sm:p-5">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                  Total Scans
                </p>
                <p className="text-3xl font-bold text-slate-900 mt-1 tabular-nums">
                  {summary.stats.totalScans}
                </p>
              </div>
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-sky-50 text-[#0f4c81] sm:h-11 sm:w-11">
                <ScanSearch className="h-5 w-5" />
              </div>
            </CardContent>
          </Card>

          <Card className="min-w-0">
            <CardContent className="flex items-center justify-between gap-3 p-4 sm:p-5">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                  Scams Caught
                </p>
                <p className="mt-1 text-3xl font-bold tabular-nums text-[#0f4c81]">
                  {summary.stats.scamsCaught}
                </p>
              </div>
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-sky-50 text-[#0f4c81] sm:h-11 sm:w-11">
                <ShieldAlert className="h-5 w-5" />
              </div>
            </CardContent>
          </Card>

          <Card className="min-w-0">
            <CardContent className="flex items-center justify-between gap-3 p-4 sm:p-5">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                  Cases Open
                </p>
                <p className="text-3xl font-bold text-red-600 mt-1 tabular-nums">
                  {summary.stats.openCases}
                </p>
              </div>
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-red-50 text-red-600 sm:h-11 sm:w-11">
                <Clock className="h-5 w-5" />
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Main 2-column Grid */}
        <div className="grid min-w-0 gap-4 sm:gap-6 lg:grid-cols-3">
          {/* Recent Scans + Open Cases (2 cols) */}
          <div className="min-w-0 space-y-4 sm:space-y-6 lg:col-span-2">
            {/* Open Cases */}
            <Card className="min-w-0">
              <CardHeader className="flex flex-col items-start justify-between space-y-0 gap-2 pb-3 sm:flex-row sm:items-center">
                <CardTitle className="flex min-w-0 items-center gap-2 leading-snug">
                  <Clock className="h-4 w-4 shrink-0 text-red-600" />
                  Open Golden Hour Cases
                </CardTitle>
                <Link
                  href="/cases"
                  className="shrink-0 text-xs font-medium text-[#0f4c81] hover:underline"
                >
                  View all
                </Link>
              </CardHeader>
              <CardContent>
                {summary.openCases.length === 0 ? (
                  <div className="rounded-lg border border-dashed border-slate-200 p-6 text-center text-sm text-slate-500">
                    No open Golden Hour cases. If you ever pay a scammer or share an OTP, start a case immediately.
                  </div>
                ) : (
                  <div className="space-y-3">
                    {summary.openCases.map((c) => {
                      const pct =
                        c.totalSteps > 0
                          ? Math.round((c.doneCount / c.totalSteps) * 100)
                          : 0;
                      return (
                        <Link
                          key={c.id}
                          href={`/cases/${c.id}`}
                          className="block rounded-lg border border-slate-200 p-3.5 hover:border-[#0f4c81] hover:bg-sky-50/30 transition-colors"
                        >
                          <div className="mb-1.5 flex min-w-0 flex-wrap items-center justify-between gap-2">
                            <span className="min-w-0 flex-1 break-words text-sm font-semibold text-slate-900">
                              {getIncidentLabel(c.extracted.incidentType, language)}
                              {c.amount ? ` · ₹${c.amount}` : ""}
                            </span>
                            <Badge variant="scam" className="shrink-0">
                              {c.doneCount}/{c.totalSteps} steps done
                            </Badge>
                          </div>
                          <div className="h-1.5 w-full rounded-full bg-slate-100 overflow-hidden">
                            <div
                              className="h-full bg-[#0f4c81]"
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                        </Link>
                      );
                    })}
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Recent Scans */}
            <Card className="min-w-0">
              <CardHeader className="flex flex-col items-start justify-between space-y-0 gap-2 pb-3 sm:flex-row sm:items-center">
                <CardTitle className="flex min-w-0 items-center gap-2 leading-snug">
                  <ScanSearch className="h-4 w-4 shrink-0 text-[#0f4c81]" />
                  Recent Scans
                </CardTitle>
                <Link
                  href="/scan"
                  className="shrink-0 text-xs font-medium text-[#0f4c81] hover:underline"
                >
                  Open Scanner
                </Link>
              </CardHeader>
              <CardContent>
                {summary.recentScans.length === 0 ? (
                  <div className="rounded-lg border border-dashed border-slate-200 p-6 text-center space-y-3">
                    <p className="text-sm text-slate-500">
                      You haven&apos;t scanned any messages or links yet.
                    </p>
                    <Button size="sm" asChild>
                      <Link href="/scan">Run your first scan</Link>
                    </Button>
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    {summary.recentScans.map((scan) => {
                      const variant =
                        scan.verdict === "scam"
                          ? "scam"
                          : scan.verdict === "suspicious"
                            ? "suspicious"
                            : "safe";
                      return (
                        <Link
                          key={scan.id}
                          href={`/scan?id=${scan.id}`}
                          className="flex min-w-0 items-center justify-between gap-2 rounded-lg border border-slate-200 p-2.5 transition-colors hover:bg-slate-50 sm:gap-3 sm:p-3"
                        >
                          <div className="min-w-0 flex-1 space-y-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <Badge variant={variant} className="shrink-0 capitalize">
                                {scan.verdict} · {scan.riskScore}
                              </Badge>
                              <span className="min-w-0 truncate text-xs font-medium capitalize text-slate-600">
                                {scan.scamType}
                              </span>
                            </div>
                            <p className="line-clamp-2 text-xs leading-5 text-slate-700 [overflow-wrap:anywhere]">
                              {scan.inputText}
                            </p>
                          </div>
                          <ArrowRight className="h-4 w-4 shrink-0 text-slate-400" />
                        </Link>
                      );
                    })}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          {/* Community Most Reported Identifiers This Week */}
          <div className="min-w-0 space-y-4 sm:space-y-6">
            <Card className="min-w-0">
              <CardHeader className="pb-3">
                <CardTitle className="flex min-w-0 items-center gap-2 leading-snug">
                  <Users className="h-4 w-4 shrink-0 text-[#0f4c81]" />
                  Most Reported Identifiers This Week
                </CardTitle>
              </CardHeader>
              <CardContent>
                {summary.topWeeklyIdentifiers.length === 0 ? (
                  <p className="text-sm text-slate-500">
                    No identifiers reported in the last 7 days yet.
                  </p>
                ) : (
                  <ul className="space-y-2">
                    {summary.topWeeklyIdentifiers.map((item) => (
                      <li
                        key={item.id}
                        className="flex min-w-0 items-center justify-between gap-2 rounded-lg border border-slate-200 px-2.5 py-2 text-xs sm:px-3"
                      >
                        <div className="flex min-w-0 items-center gap-2">
                          <Badge
                            variant="outline"
                            className="uppercase text-[10px]"
                          >
                            {item.kind}
                          </Badge>
                          <span className="min-w-0 truncate font-mono text-slate-900">
                            {item.valueNormalized}
                          </span>
                        </div>
                        <Badge variant="scam" className="shrink-0 whitespace-nowrap">
                          {item.reportCount}x
                        </Badge>
                      </li>
                    ))}
                  </ul>
                )}
              </CardContent>
            </Card>

            <Card className="min-w-0 border-sky-200 bg-sky-50/60">
              <CardContent className="space-y-3 p-4 sm:p-5">
                <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                  <BookOpen className="h-4 w-4 shrink-0 text-[#0f4c81]" />
                  Sharpen Your Instincts
                </div>
                <p className="text-xs text-slate-600">
                  Practice spotting real vs fake Indian bank, courier, and UPI alerts in our AI-powered Spot the Scam drill.
                </p>
                <Button size="sm" variant="secondary" asChild>
                  <Link href="/learn">Play Spot the Scam</Link>
                </Button>
              </CardContent>
            </Card>
          </div>
        </div>
      </main>
    </div>
  );
}
