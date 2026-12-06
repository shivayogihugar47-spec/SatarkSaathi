import { and, eq } from "drizzle-orm";
import { redirect } from "next/navigation";
import { Navbar } from "@/components/navbar";
import { ScanWorkspace } from "@/components/scan-workspace";
import { getDb } from "@/db";
import { scans } from "@/db/schema";
import { getServerSession } from "@/lib/auth-helpers";
import {
  getUserLanguageSetting,
  getUserRecentScans,
} from "@/lib/scam/service";

export const dynamic = "force-dynamic";

export default async function ScanPage({
  searchParams,
}: {
  searchParams: Promise<{ id?: string; prefill?: string }>;
}) {
  const session = await getServerSession();
  if (!session?.user) {
    redirect("/sign-in?callbackUrl=/scan");
  }

  const { id, prefill } = await searchParams;
  const [language, recentScans] = await Promise.all([
    getUserLanguageSetting(session.user.id),
    getUserRecentScans(session.user.id, 15),
  ]);

  let selectedScan = prefill ? null : (recentScans[0] ?? null);
  if (id) {
    const existing = recentScans.find((s) => s.id === id);
    if (existing) {
      selectedScan = existing;
    } else {
      const db = getDb();
      const [row] = await db
        .select()
        .from(scans)
        .where(and(eq(scans.id, id), eq(scans.userId, session.user.id)))
        .limit(1);
      if (row) {
        selectedScan = row;
      }
    }
  }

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
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-10 sm:px-6 lg:px-8">
        <ScanWorkspace
          initialLanguage={language}
          initialRecentScans={recentScans}
          initialSelectedScan={selectedScan}
          initialPrefill={prefill}
        />
      </main>
    </div>
  );
}
