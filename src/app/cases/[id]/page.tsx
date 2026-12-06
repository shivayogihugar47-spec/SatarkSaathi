import { notFound, redirect } from "next/navigation";
import { CaseWorkspace } from "@/components/case-workspace";
import { Navbar } from "@/components/navbar";
import { getServerSession } from "@/lib/auth-helpers";
import { getUserCaseDetail } from "@/lib/cases/service";
import { getUserLanguageSetting } from "@/lib/scam/service";

export const dynamic = "force-dynamic";

export default async function CaseDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const session = await getServerSession();
  if (!session?.user) {
    redirect(`/sign-in?callbackUrl=/cases/${id}`);
  }

  const [detail, language] = await Promise.all([
    getUserCaseDetail(session.user.id, id),
    getUserLanguageSetting(session.user.id),
  ]);

  if (!detail) {
    notFound();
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
        <CaseWorkspace
          initialCase={detail.caseRecord}
          initialSteps={detail.steps}
          initialLanguage={language}
        />
      </main>
    </div>
  );
}
