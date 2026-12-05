"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useTheme } from "next-themes";
import {
  Activity,
  BookOpen,
  CheckSquare,
  FileBarChart2,
  GitBranch,
  Home,
  Languages,
  Moon,
  ScrollText,
  ShieldAlert,
  Sun,
  Swords,
  UserCheck,
  LogOut,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useI18n } from "@/lib/i18n/context";
import { useAuth } from "@/lib/auth/context";
import { Button } from "@/components/ui/button";
import { Dock } from "@/components/react-bits/dock";
import {
  DemoMatchFloatingButton,
  DemoMatchRunner,
} from "@/components/demo/demo-match-fab";

export function PortalShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { theme, setTheme } = useTheme();
  const { lang, toggleLang, t } = useI18n();
  const { user, signInDemo, signOut } = useAuth();
  const [demoOpen, setDemoOpen] = useState(false);

  const navItems = [
    { href: "/", label: t.nav.landing, icon: <Home className="h-4 w-4" /> },
    { href: "/dashboard", label: t.nav.dashboard, icon: <Activity className="h-4 w-4" /> },
    { href: "/matches", label: t.nav.matches, icon: <Swords className="h-4 w-4" /> },
    { href: "/approvals", label: t.nav.approvals, icon: <CheckSquare className="h-4 w-4" /> },
    { href: "/playbook", label: t.nav.playbook, icon: <BookOpen className="h-4 w-4" /> },
    { href: "/guardrails", label: t.nav.guardrails, icon: <ShieldAlert className="h-4 w-4" /> },
    { href: "/reports", label: t.nav.reports, icon: <FileBarChart2 className="h-4 w-4" /> },
    { href: "/audit", label: t.nav.audit, icon: <ScrollText className="h-4 w-4" /> },
    { href: "/architecture", label: t.nav.architecture, icon: <GitBranch className="h-4 w-4" /> },
  ];

  const isActive = (href: string) =>
    href === "/" ? pathname === "/" : pathname.startsWith(href);

  return (
    <div className="min-h-screen bg-[var(--bg)] text-[var(--text)]">
      {/* Desktop Sidebar */}
      <aside className="fixed inset-y-0 start-0 z-30 hidden w-64 flex-col border-e border-[var(--border)] bg-[var(--surface)] lg:flex">
        <div className="flex h-16 items-center gap-3 border-b border-[var(--border)] px-5">
          <div className="flex h-9 w-9 items-center justify-center rounded-[10px] bg-[var(--primary)] text-white font-bold">
            MD
          </div>
          <div className="min-w-0">
            <div className="truncate text-sm font-semibold text-[var(--text)]">
              {t.common.brand}
            </div>
            <div className="truncate text-[11px] text-[var(--muted)]">
              {t.common.brandSub}
            </div>
          </div>
        </div>

        <nav
          aria-label="Primary sidebar navigation"
          className="flex-1 space-y-1 overflow-y-auto p-3"
        >
          {navItems.map((item) => {
            const active = isActive(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "flex items-center gap-3 rounded-[10px] px-3 py-2.5 text-sm font-medium transition-all",
                  active
                    ? "bg-[color-mix(in_srgb,var(--primary)_14%,transparent)] text-[var(--primary)]"
                    : "text-[var(--muted)] hover:bg-[color-mix(in_srgb,var(--border)_45%,transparent)] hover:text-[var(--text)]"
                )}
              >
                {item.icon}
                <span className="truncate">{item.label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="border-t border-[var(--border)] p-4">
          <div className="rounded-[10px] border border-[var(--border)] bg-[var(--bg)] p-3 text-xs">
            <div className="flex items-center justify-between">
              <span className="font-medium text-[var(--text)]">
                Guardrails 1–3
              </span>
              <span className="inline-flex h-2 w-2 rounded-full bg-[var(--primary)]" />
            </div>
            <p className="mt-1 text-[var(--muted)]">
              Zero Auto-Publish • Fact Grounding • IP/AI Disclosure
            </p>
          </div>
        </div>
      </aside>

      {/* Main Column */}
      <div className="flex min-h-screen flex-col lg:ps-64">
        {/* Top Bar */}
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between gap-3 border-b border-[var(--border)] bg-[var(--surface)]/90 px-4 backdrop-blur-md sm:px-6">
          <div className="flex items-center gap-2 lg:hidden">
            <div className="flex h-8 w-8 items-center justify-center rounded-[10px] bg-[var(--primary)] text-xs font-bold text-white">
              MD
            </div>
            <span className="text-sm font-semibold">{t.common.brand}</span>
          </div>

          <div className="hidden items-center gap-2 text-xs text-[var(--muted)] lg:flex">
            <span className="inline-block h-2 w-2 rounded-full bg-[var(--primary)]" />
            <span className="font-mono">n8n Multi-Agent Studio</span>
          </div>

          <div className="flex items-center gap-2">
            {/* Theme Toggle */}
            <Button
              variant="outline"
              size="sm"
              aria-label="Toggle color theme"
              onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
            >
              {theme === "dark" ? (
                <Sun className="h-4 w-4 text-[var(--warning)]" />
              ) : (
                <Moon className="h-4 w-4 text-[var(--primary)]" />
              )}
              <span className="hidden sm:inline">
                {theme === "dark" ? t.common.themeLight : t.common.themeDark}
              </span>
            </Button>

            {/* EN / AR RTL Toggle */}
            <Button
              variant="outline"
              size="sm"
              aria-label="Toggle language EN/AR"
              onClick={toggleLang}
            >
              <Languages className="h-4 w-4 text-[var(--accent)]" />
              <span className="font-mono text-xs uppercase">
                {lang === "en" ? "AR • عربي" : "EN • English"}
              </span>
            </Button>

            {/* Reviewer Auth Status */}
            {user ? (
              <div className="flex items-center gap-1.5 rounded-[10px] border border-[var(--border)] bg-[var(--bg)] px-2.5 py-1.5 text-xs">
                <UserCheck className="h-3.5 w-3.5 text-[var(--primary)]" />
                <span className="hidden max-w-[120px] truncate font-medium sm:inline">
                  {user.name}
                </span>
                <button
                  type="button"
                  onClick={() => void signOut()}
                  aria-label={t.common.signOut}
                  className="ms-1 text-[var(--muted)] hover:text-[var(--danger)] cursor-pointer"
                >
                  <LogOut className="h-3.5 w-3.5" />
                </button>
              </div>
            ) : (
              <Button
                variant="secondary"
                size="sm"
                onClick={() => signInDemo()}
              >
                <UserCheck className="h-4 w-4" />
                <span className="hidden sm:inline">{t.common.signIn}</span>
              </Button>
            )}
          </div>
        </header>

        <main className="flex-1 px-4 py-6 pb-28 sm:px-6 lg:px-8 lg:pb-12">
          <div className="mx-auto max-w-7xl">{children}</div>
        </main>
      </div>

      {/* Mobile Dock */}
      <Dock
        items={navItems.slice(0, 6).map((item) => ({
          href: item.href,
          label: item.label,
          icon: item.icon,
          active: isActive(item.href),
        }))}
      />

      {/* Floating Demo Match Button + Modal */}
      <DemoMatchFloatingButton onOpen={() => setDemoOpen(true)} />
      <DemoMatchRunner open={demoOpen} onOpenChange={setDemoOpen} />
    </div>
  );
}
