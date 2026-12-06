import { redirect } from "next/navigation";
import { LearnWorkspace } from "@/components/learn-workspace";
import { Navbar } from "@/components/navbar";
import { getServerSession } from "@/lib/auth-helpers";
import { getUserScore } from "@/lib/learn/scam-library";
import { getUserLanguageSetting } from "@/lib/scam/service";

export const dynamic = "force-dynamic";

export default async function LearnPage() {
  const session = await getServerSession();
  if (!session?.user) {
    redirect("/sign-in?callbackUrl=/learn");
  }

  const [language, userScore] = await Promise.all([
    getUserLanguageSetting(session.user.id),
    getUserScore(session.user.id),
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
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6">
        <LearnWorkspace initialLanguage={language} initialScore={userScore} />
      </main>
    </div>
  );
}
