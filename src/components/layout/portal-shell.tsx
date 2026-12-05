"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useTheme } from "next-themes";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  Activity,
  BookOpen,
  CheckSquare,
  FileBarChart2,
  GitBranch,
  Home,
  Languages,
  LogOut,
  Moon,
  Play,
  Radio,
  ScrollText,
  ShieldAlert,
  Sun,
  Swords,
  UserCheck,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useI18n } from "@/lib/i18n/context";
import { useAuth } from "@/lib/auth/context";
import { isSupabaseBrowserConfigured } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { Dock } from "@/components/react-bits/dock";
import { ShinyText } from "@/components/react-bits/shiny-text";
import { LiveTicker } from "@/components/sport/live-ticker";
import { PageTransition } from "@/components/sport/page-transition";
import { AssistantBubble } from "@/components/sport/assistant-bubble";
import { DemoMatchRunner } from "@/components/demo/demo-match-fab";

export function PortalShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { theme, setTheme } = useTheme();
  const { lang, toggleLang, t } = useI18n();
  const { user, signInDemo, signOut } = useAuth();
  const prefersReduced = useReducedMotion();
  const [demoOpen, setDemoOpen] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const isLive = isSupabaseBrowserConfigured();
  const isDark = mounted ? theme === "dark" : true;

  const navItems = [
    { href: "/", label: t.nav.landing, icon: <Home className="h-3.5 w-3.5" /> },
    { href: "/dashboard", label: t.nav.dashboard, icon: <Activity className="h-3.5 w-3.5" /> },
    { href: "/matches", label: t.nav.matches, icon: <Swords className="h-3.5 w-3.5" /> },
    { href: "/approvals", label: t.nav.approvals, icon: <CheckSquare className="h-3.5 w-3.5" /> },
    { href: "/playbook", label: t.nav.playbook, icon: <BookOpen className="h-3.5 w-3.5" /> },
    { href: "/guardrails", label: t.nav.guardrails, icon: <ShieldAlert className="h-3.5 w-3.5" /> },
    { href: "/reports", label: t.nav.reports, icon: <FileBarChart2 className="h-3.5 w-3.5" /> },
    { href: "/audit", label: t.nav.audit, icon: <ScrollText className="h-3.5 w-3.5" /> },
    { href: "/architecture", label: t.nav.architecture, icon: <GitBranch className="h-3.5 w-3.5" /> },
  ];

  const isActive = (href: string) =>
    href === "/" ? pathname === "/" : pathname.startsWith(href);

  return (
    <div className="min-h-screen overflow-x-clip bg-[var(--bg)] text-[var(--text)]">
      {/* Top Broadcast Header */}
      <header className="sticky top-0 z-30 border-b border-[var(--border)] bg-[var(--surface)]/90 backdrop-blur-lg">
        <div className="mx-auto flex h-16 max-w-[1440px] items-center justify-between gap-2 px-3 sm:px-5">
          {/* Brand + Status Pill */}
          <div className="flex shrink-0 items-center gap-2.5">
            <Link href="/" className="flex items-center gap-2">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[12px] bg-[var(--primary)] font-display text-base font-extrabold tracking-tight text-white shadow-sm">
                MD
              </div>
              <div className="hidden sm:block">
                <div className="whitespace-nowrap font-display text-sm uppercase leading-none tracking-wide text-[var(--text)]">
                  {t.common.brand}
                </div>
                <div className="mt-0.5 hidden whitespace-nowrap text-[10px] text-[var(--muted)] 2xl:block">
                  {t.common.brandSub}
                </div>
              </div>
            </Link>

            <span className="hidden items-center gap-1 rounded-full border border-[var(--border)] bg-[var(--bg)] px-2 py-0.5 text-[10px] font-semibold 2xl:inline-flex">
              <Radio
                className={cn(
                  "h-3 w-3",
                  isLive
                    ? "animate-pulse text-[var(--danger)]"
                    : "text-[var(--primary)]"
                )}
              />
              <ShinyText
                text={isLive ? t.common.liveSupabase : t.common.demoModeActive}
                className="text-[10px]"
              />
            </span>
          </div>

          {/* Rounded Pill Navigation (Desktop lg+) */}
          <nav
            aria-label="Primary pill navigation"
            className="hidden min-w-0 max-w-full items-center gap-0.5 overflow-x-auto rounded-full border border-[var(--border)] bg-[var(--bg)] p-1 lg:flex"
          >
            {navItems.map((item) => {
              const active = isActive(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    "relative flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-1.5 text-[11.5px] font-semibold transition-colors",
                    active
                      ? "text-white"
                      : "text-[var(--muted)] hover:text-[var(--text)]"
                  )}
                >
                  {active ? (
                    <motion.span
                      layoutId="nav-active-pill"
                      transition={
                        prefersReduced
                          ? { duration: 0 }
                          : { type: "spring", stiffness: 380, damping: 32 }
                      }
                      className="absolute inset-0 rounded-full bg-[var(--primary)] shadow-sm"
                    />
                  ) : null}
                  <span className="relative z-10 hidden 2xl:inline-flex">
                    {item.icon}
                  </span>
                  <span className="relative z-10 whitespace-nowrap">
                    {item.label}
                  </span>
                </Link>
              );
            })}
          </nav>

          {/* Right Controls */}
          <div className="flex shrink-0 items-center gap-1.5">
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setDemoOpen(true)}
              title={t.common.runDemoMatch}
              aria-label={t.common.runDemoMatch}
              className="hidden rounded-full sm:inline-flex px-2.5"
            >
              <Play className="h-3.5 w-3.5" />
              <span className="hidden 2xl:inline text-xs">
                {t.common.runDemoMatch}
              </span>
            </Button>

            {/* Morphing Theme Toggle (Hydration-safe) */}
            <Button
              variant="outline"
              size="icon"
              aria-label="Toggle color theme"
              onClick={() => setTheme(isDark ? "light" : "dark")}
              className="h-8 w-8 rounded-full"
            >
              <AnimatePresence mode="wait" initial={false}>
                <motion.span
                  key={isDark ? "sun" : "moon"}
                  initial={
                    prefersReduced
                      ? false
                      : { rotate: -30, opacity: 0, scale: 0.7 }
                  }
                  animate={{ rotate: 0, opacity: 1, scale: 1 }}
                  exit={
                    prefersReduced
                      ? undefined
                      : { rotate: 30, opacity: 0, scale: 0.7 }
                  }
                  transition={{ duration: 0.16 }}
                  className="inline-flex"
                >
                  {isDark ? (
                    <Sun className="h-3.5 w-3.5 text-[var(--warning)]" />
                  ) : (
                    <Moon className="h-3.5 w-3.5 text-[var(--primary)]" />
                  )}
                </motion.span>
              </AnimatePresence>
            </Button>

            {/* EN / AR RTL Toggle */}
            <Button
              variant="outline"
              size="sm"
              aria-label="Toggle language EN/AR"
              onClick={toggleLang}
              className="h-8 rounded-full px-2.5"
            >
              <Languages className="h-3.5 w-3.5 text-[var(--accent)]" />
              <span className="font-mono text-[11px] font-semibold uppercase">
                {lang === "en" ? "AR" : "EN"}
              </span>
            </Button>

            {/* Reviewer Auth */}
            {user ? (
              <div className="flex h-8 items-center gap-1.5 rounded-full border border-[var(--border)] bg-[var(--bg)] px-2.5 text-xs">
                <UserCheck className="h-3.5 w-3.5 text-[var(--primary)]" />
                <span className="hidden max-w-[90px] truncate font-semibold xl:inline">
                  {user.name}
                </span>
                <button
                  type="button"
                  onClick={() => void signOut()}
                  aria-label={t.common.signOut}
                  className="ms-0.5 text-[var(--muted)] hover:text-[var(--danger)] cursor-pointer"
                >
                  <LogOut className="h-3.5 w-3.5" />
                </button>
              </div>
            ) : (
              <Button
                variant="outline"
                size="sm"
                onClick={() => signInDemo()}
                className="h-8 rounded-full px-2.5"
              >
                <UserCheck className="h-3.5 w-3.5 text-[var(--primary)]" />
                <span className="hidden sm:inline text-xs">{t.common.signIn}</span>
              </Button>
            )}
          </div>
        </div>

        {/* Live Sports Marquee Ticker */}
        <LiveTicker />
      </header>

      {/* Main Content with Crossfade + Mirrored RTL Slide */}
      <main className="mx-auto max-w-[1440px] px-4 py-7 pb-32 sm:px-6 lg:px-8 lg:pb-16">
        <PageTransition>{children}</PageTransition>
      </main>

      {/* Mobile Bottom Dock */}
      <Dock
        items={navItems.slice(0, 6).map((item) => ({
          href: item.href,
          label: item.label,
          icon: item.icon,
          active: isActive(item.href),
        }))}
      />

      {/* Floating AI Referee Assistant Bubble */}
      <AssistantBubble />

      {/* Demo Match Modal */}
      <DemoMatchRunner open={demoOpen} onOpenChange={setDemoOpen} />
    </div>
  );
}
