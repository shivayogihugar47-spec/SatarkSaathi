"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import {
  ScanSearch,
  LayoutDashboard,
  Clock,
  BookOpen,
  Settings,
  LogOut,
  Menu,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { signOut } from "@/lib/auth-client";
import { UI_COPY } from "@/lib/i18n";
import type { SupportedLanguage } from "@/lib/scam/types";
import { cn } from "@/lib/utils";

interface NavbarProps {
  user?: {
    id: string;
    name: string;
    email: string;
  } | null;
  language?: SupportedLanguage;
}

export function Navbar({ user, language = "en" }: NavbarProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);

  const copy = UI_COPY[language];

  const navLinks = [
    { href: "/scan", label: copy.navScan, icon: ScanSearch },
    { href: "/dashboard", label: copy.navDashboard, icon: LayoutDashboard },
    { href: "/cases", label: copy.navCases, icon: Clock },
    { href: "/learn", label: copy.navLearn, icon: BookOpen },
  ];

  async function handleSignOut() {
    setSigningOut(true);
    try {
      await signOut();
      router.push("/sign-out");
      router.refresh();
    } finally {
      setSigningOut(false);
    }
  }

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/95 backdrop-blur print:hidden">
      <div className="mx-auto flex h-20 max-w-6xl items-center justify-between px-4 sm:px-6">
        <Link
          href="/"
          aria-label="Satark Saathi home"
          className="flex shrink-0 items-center"
        >
          <Image
            src="/logo.png"
            alt="Satark Saathi"
            width={1536}
            height={1024}
            sizes="108px"
            className="h-[72px] w-[108px] object-contain"
          />
        </Link>

        {/* Desktop nav */}
        {user ? (
          <nav className="hidden md:flex items-center gap-1">
            {navLinks.map((item) => {
              const Icon = item.icon;
              const active =
                pathname === item.href || pathname.startsWith(`${item.href}/`);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    "inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
                    active
                      ? "bg-sky-50 text-[#0f4c81]"
                      : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                  )}
                >
                  <Icon className="h-4 w-4" />
                  {item.label}
                </Link>
              );
            })}
          </nav>
        ) : null}

        <div className="hidden md:flex items-center gap-2">
          {user ? (
            <>
              <span className="text-xs text-slate-600 max-w-[140px] truncate">
                {user.name || user.email}
              </span>
              <Button variant="ghost" size="icon" asChild>
                <Link href="/settings" aria-label="Settings">
                  <Settings className="h-4 w-4" />
                </Link>
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={handleSignOut}
                disabled={signingOut}
              >
                <LogOut className="h-3.5 w-3.5" />
                {copy.signOut}
              </Button>
            </>
          ) : (
            <>
              <Button variant="ghost" size="sm" asChild>
                <Link href="/sign-in">{copy.signIn}</Link>
              </Button>
              <Button size="sm" asChild>
                <Link href="/sign-up">{copy.signUp}</Link>
              </Button>
            </>
          )}
        </div>

        {/* Mobile menu button */}
        <button
          type="button"
          className="md:hidden rounded-lg p-2 text-slate-700 hover:bg-slate-100"
          onClick={() => setMobileOpen((prev) => !prev)}
          aria-label="Toggle navigation"
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {mobileOpen && (
        <div className="md:hidden border-t border-slate-200 bg-white px-4 py-3 space-y-2">
          {user ? (
            <>
              {navLinks.map((item) => {
                const Icon = item.icon;
                const active =
                  pathname === item.href || pathname.startsWith(`${item.href}/`);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setMobileOpen(false)}
                    className={cn(
                      "flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium",
                      active
                        ? "bg-sky-50 text-[#0f4c81]"
                        : "text-slate-700 hover:bg-slate-100"
                    )}
                  >
                    <Icon className="h-4 w-4" />
                    {item.label}
                  </Link>
                );
              })}
              <Link
                href="/settings"
                onClick={() => setMobileOpen(false)}
                className={cn(
                  "flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium",
                  pathname === "/settings"
                    ? "bg-sky-50 text-[#0f4c81]"
                    : "text-slate-700 hover:bg-slate-100"
                )}
              >
                <Settings className="h-4 w-4" />
                Settings
              </Link>
              <div className="pt-2 border-t border-slate-100 flex items-center justify-between">
                <span className="text-xs text-slate-500 truncate max-w-[180px]">
                  {user.email}
                </span>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleSignOut}
                  disabled={signingOut}
                >
                  <LogOut className="h-3.5 w-3.5" />
                  {copy.signOut}
                </Button>
              </div>
            </>
          ) : (
            <div className="flex flex-col gap-2">
              <Button variant="outline" asChild>
                <Link href="/sign-in" onClick={() => setMobileOpen(false)}>
                  {copy.signIn}
                </Link>
              </Button>
              <Button asChild>
                <Link href="/sign-up" onClick={() => setMobileOpen(false)}>
                  {copy.signUp}
                </Link>
              </Button>
            </div>
          )}
        </div>
      )}
    </header>
  );
}
