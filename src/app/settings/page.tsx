import { redirect } from "next/navigation";
import { Settings } from "lucide-react";
import { Navbar } from "@/components/navbar";
import { SettingsPanel } from "@/components/settings-panel";
import { getServerSession } from "@/lib/auth-helpers";
import { getUserLanguageSetting } from "@/lib/scam/service";

export const dynamic = "force-dynamic";

export default async function SettingsPage() {
  const session = await getServerSession();
  if (!session?.user) {
    redirect("/sign-in?callbackUrl=/settings");
  }

  const language = await getUserLanguageSetting(session.user.id);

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
      <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-8 sm:px-6 space-y-6">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 flex items-center gap-2">
            <Settings className="h-6 w-6 text-[#0f4c81]" />
            Settings &amp; Privacy
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Manage your language preference and control your stored Satark Saathi data.
          </p>
        </div>

        <SettingsPanel
          initialLanguage={language}
          userEmail={session.user.email}
          userName={session.user.name}
        />
      </main>
    </div>
  );
}
