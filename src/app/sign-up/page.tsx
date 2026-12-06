import { Suspense } from "react";
import { redirect } from "next/navigation";
import { AuthForm } from "@/components/auth-form";
import { Navbar } from "@/components/navbar";
import { getServerSession } from "@/lib/auth-helpers";

export const dynamic = "force-dynamic";

export default async function SignUpPage() {
  const session = await getServerSession();
  if (session?.user) {
    redirect("/scan");
  }

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar user={null} />
      <main className="flex-1 flex items-center justify-center px-4 py-12">
        <Suspense fallback={<div className="text-sm text-slate-500">Loading...</div>}>
          <AuthForm mode="sign-up" />
        </Suspense>
      </main>
    </div>
  );
}
