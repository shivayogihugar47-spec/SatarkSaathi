"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { ShieldCheck, CheckCircle2, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { signOut, useSession } from "@/lib/auth-client";

export default function SignOutPage() {
  const { data: session, isPending } = useSession();
  const [done, setDone] = useState(false);
  const triggeredRef = useRef(false);

  useEffect(() => {
    if (!isPending && session?.user && !triggeredRef.current) {
      triggeredRef.current = true;
      signOut().finally(() => setDone(true));
    }
  }, [isPending, session]);

  const isSigningOut = isPending || (Boolean(session?.user) && !done);

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#f6f9fc] px-4">
      <Card className="w-full max-w-md text-center">
        <CardHeader className="space-y-3">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-emerald-50 text-emerald-700">
            {isSigningOut ? (
              <Loader2 className="h-6 w-6 animate-spin" />
            ) : (
              <CheckCircle2 className="h-6 w-6" />
            )}
          </div>
          <CardTitle className="text-xl">
            {isSigningOut
              ? "Signing you out securely..."
              : "You have signed out of Satark Saathi"}
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="text-sm text-slate-600">
            Your scan history remains encrypted and private to your account.
          </p>
          <div className="flex flex-col sm:flex-row gap-2 justify-center">
            <Button asChild>
              <Link href="/sign-in">Sign back in</Link>
            </Button>
            <Button variant="outline" asChild>
              <Link href="/">
                <ShieldCheck className="h-4 w-4" />
                Back to Home
              </Link>
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
