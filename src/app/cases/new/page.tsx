import { and, eq } from "drizzle-orm";
import { redirect } from "next/navigation";
import { Navbar } from "@/components/navbar";
import { NewCaseWizard } from "@/components/new-case-wizard";
import { getDb } from "@/db";
import { scans } from "@/db/schema";
import { getServerSession } from "@/lib/auth-helpers";
import { getUserLanguageSetting } from "@/lib/scam/service";

export const dynamic = "force-dynamic";

export default async function NewCasePage({
  searchParams,
}: {
  searchParams: Promise<{ scan?: string }>;
}) {
  const session = await getServerSession();
  if (!session?.user) {
    redirect("/sign-in?callbackUrl=/cases/new");
  }

  const [{ scan }, language] = await Promise.all([
    searchParams,
    getUserLanguageSetting(session.user.id),
  ]);

  let linkedScan: {
    id: string;
    inputText: string;
    scamType: string;
    verdict: string;
    riskScore: number;
    defaultUpi?: string;
  } | null = null;

  if (scan) {
    const db = getDb();
    const [scanRow] = await db
      .select()
      .from(scans)
      .where(and(eq(scans.id, scan), eq(scans.userId, session.user.id)))
      .limit(1);

    if (scanRow) {
      const firstUpi = scanRow.result.identifiers?.find(
        (i) => i.kind === "upi"
      )?.valueNormalized;
      linkedScan = {
        id: scanRow.id,
        inputText: scanRow.inputText,
        scamType: scanRow.scamType,
        verdict: scanRow.verdict,
        riskScore: scanRow.riskScore,
        defaultUpi: firstUpi,
      };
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
      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-8 sm:px-6">
        <NewCaseWizard language={language} linkedScan={linkedScan} />
      </main>
    </div>
  );
}
