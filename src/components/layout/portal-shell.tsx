"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useTheme } from "next-themes";
import { motion, useReducedMotion } from "framer-motion";
import { toast } from "sonner";
import {
  Activity,
  BookOpen,
  CheckSquare,
  ChevronLeft,
  ChevronRight,
  FileBarChart2,
  GitBranch,
  Info,
  Languages,
  LogOut,
  Menu,
  Moon,
  PanelLeft,
  RotateCcw,
  ScrollText,
  Search,
  ShieldCheck,
  Sun,
  Swords,
  UserCheck,
  X,
  Zap,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useI18n } from "@/lib/i18n/context";
import { useAuth } from "@/lib/auth/context";
import { isSupabaseBrowserConfigured } from "@/lib/supabase/client";
import { emitStudioRefresh, useRealtimeFeed } from "@/hooks/use-realtime-feed";
import {
  listClientPackagesHydrated,
  resetClientDemoStore,
} from "@/lib/data/demo-persistence";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { CommandPalette } from "@/components/layout/command-palette";
import { PageTransition } from "@/components/studio/page-transition";
import { AssistantButton } from "@/components/studio/assistant-button";
import { DemoMatchRunner } from "@/components/demo/demo-match-fab";
import { HoldButton } from "@/components/react-bits/hold-button";
import { WarmTooltip } from "@/components/react-bits/warm-tooltip";
import type { HydratedPackage } from "@/lib/supabase/types";

export const OPEN_DEMO_MODAL_EVENT = "matchday-studio:open-demo";

export function triggerDemoModal() {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent(OPEN_DEMO_MODAL_EVENT));
  }
}

const SIDEBAR_COLLAPSE_KEY = "matchday-studio-sidebar-collapsed";

export function PortalShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { theme, setTheme } = useTheme();
  const { lang, dir, toggleLang, t } = useI18n();
  const { user, signInDemo, signOut } = useAuth();
  const prefersReduced = useReducedMotion();

  const [mounted, setMounted] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [cmdOpen, setCmdOpen] = useState(false);
  const [demoOpen, setDemoOpen] = useState(false);
  const [pendingCount, setPendingCount] = useState(0);

  const isMarketing = pathname === "/";
  const isLive = isSupabaseBrowserConfigured();
  const isDark = mounted ? theme === "dark" : true;

  useEffect(() => {
    setMounted(true);
    const saved = window.localStorage.getItem(SIDEBAR_COLLAPSE_KEY);
    if (saved === "true") setCollapsed(true);

    const onOpenDemo = () => setDemoOpen(true);
    window.addEventListener(OPEN_DEMO_MODAL_EVENT, onOpenDemo);
    return () => window.removeEventListener(OPEN_DEMO_MODAL_EVENT, onOpenDemo);
  }, []);

  const loadPendingApprovals = useCallback(async () => {
    try {
      if (!isLive) {
        const items = listClientPackagesHydrated();
        setPendingCount(
          items.filter(
            (p) =>
              p.pkg.status === "in_review" ||
              p.pkg.status === "changes_requested"
          ).length
        );
        return;
      }
      const res = await fetch("/api/approvals", { cache: "no-store" });
      if (!res.ok) return;
      const json = (await res.json()) as { items?: HydratedPackage[] };
      const count = (json.items ?? []).filter(
        (p) =>
          p.pkg.status === "in_review" || p.pkg.status === "changes_requested"
      ).length;
      setPendingCount(count);
    } catch {
      // ignore silently
    }
  }, [isLive]);

  useEffect(() => {
    if (!isMarketing) {
      void loadPendingApprovals();
    }
  }, [isMarketing, loadPendingApprovals]);

  useRealtimeFeed(loadPendingApprovals);

  const handleResetDemo = async () => {
    resetClientDemoStore();
    try {
      await fetch("/api/demo/reset", { method: "POST" });
    } catch {
      // Ignore network issues if offline
    }
    emitStudioRefresh("demo_reset");
    toast.success(t.common.demoResetSuccess);
  };

  const toggleCollapse = () => {
    const next = !collapsed;
    setCollapsed(next);
    window.localStorage.setItem(SIDEBAR_COLLAPSE_KEY, String(next));
  };

  const navGroups = [
    {
      title: t.nav.groups.workspace,
      items: [
        { href: "/dashboard", label: t.nav.dashboard, icon: Activity },
        {
          href: "/approvals",
          label: t.nav.approvals,
          icon: CheckSquare,
          badge: pendingCount > 0 ? pendingCount : undefined,
        },
        { href: "/run-demo", label: t.nav.runDemo, icon: Zap },
        { href: "/matches", label: t.nav.matches, icon: Swords },
      ],
    },
    {
      title: t.nav.groups.compliance,
      items: [
        { href: "/guardrails", label: t.nav.guardrails, icon: ShieldCheck },
        { href: "/playbook", label: t.nav.playbook, icon: BookOpen },
      ],
    },
    {
      title: t.nav.groups.insights,
      items: [
        { href: "/reports", label: t.nav.reports, icon: FileBarChart2 },
        { href: "/audit", label: t.nav.audit, icon: ScrollText },
        { href: "/architecture", label: t.nav.architecture, icon: GitBranch },
      ],
    },
  ];

  const isActive = (href: string) =>
    href === "/" ? pathname === "/" : pathname.startsWith(href);

  const getPageTitle = () => {
    if (pathname.startsWith("/dashboard")) return t.nav.dashboard;
    if (pathname.startsWith("/run-demo")) return t.nav.runDemo;
    if (pathname.startsWith("/matches")) return t.nav.matches;
    if (pathname.startsWith("/packages")) return t.pkg.title;
    if (pathname.startsWith("/approvals")) return t.nav.approvals;
    if (pathname.startsWith("/playbook")) return t.nav.playbook;
    if (pathname.startsWith("/guardrails")) return t.nav.guardrails;
    if (pathname.startsWith("/reports")) return t.nav.reports;
    if (pathname.startsWith("/audit")) return t.nav.audit;
    if (pathname.startsWith("/architecture")) return t.nav.architecture;
    return t.common.brand;
  };

  /* Marketing Layout (/) */
  if (isMarketing) {
    return (
      <div className="min-h-screen bg-[var(--canvas)] text-[var(--text)]">
        <header className="sticky top-0 z-30 h-14 border-b border-[var(--border)] bg-[var(--panel)]">
          <div className="mx-auto flex h-full max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
            <Link href="/" className="flex items-center gap-2.5">
              <div className="flex h-7 w-7 items-center justify-center rounded-[6px] bg-[var(--primary)] text-xs font-semibold text-[var(--primary-text)]">
                MD
              </div>
              <span className="text-[14px] font-semibold tracking-tight text-[var(--text)]">
                {t.common.brand}
              </span>
            </Link>

            <nav
              aria-label="Marketing navigation"
              className="hidden items-center gap-6 text-[13px] font-medium text-[var(--text-2)] md:flex"
            >
              <a
                href="#pipeline"
                className="transition-colors hover:text-[var(--text)]"
              >
                {t.nav.pipeline}
              </a>
              <a
                href="#guardrails"
                className="transition-colors hover:text-[var(--text)]"
              >
                {t.nav.guardrails}
              </a>
              <Link
                href="/architecture"
                className="transition-colors hover:text-[var(--text)]"
              >
                {t.nav.architecture}
              </Link>
            </nav>

            <div className="flex items-center gap-2">
              <Button
                variant="ghost"
                size="icon"
                aria-label="Toggle color theme"
                onClick={() => setTheme(isDark ? "light" : "dark")}
              >
                {isDark ? (
                  <Sun className="h-4 w-4 text-[var(--text-2)]" />
                ) : (
                  <Moon className="h-4 w-4 text-[var(--text-2)]" />
                )}
              </Button>
              <Button
                variant="ghost"
                size="sm"
                aria-label="Toggle language EN/AR"
                onClick={toggleLang}
              >
                <Languages className="h-4 w-4 text-[var(--text-2)]" />
                <span className="font-mono text-xs">
                  {lang === "en" ? "AR" : "EN"}
                </span>
              </Button>
              <Button asChild size="sm">
                <Link href="/dashboard">{t.common.openDashboard}</Link>
              </Button>
            </div>
          </div>
        </header>

        <main>
          <PageTransition>{children}</PageTransition>
        </main>

        <DemoMatchRunner open={demoOpen} onOpenChange={setDemoOpen} />
        <CommandPalette
          open={cmdOpen}
          onOpenChange={setCmdOpen}
          onRunDemo={() => setDemoOpen(true)}
          onResetDemo={() => void handleResetDemo()}
        />
      </div>
    );
  }

  /* Workspace Left Sidebar Layout (App Pages) */
  const renderSidebarLinks = (isDrawer = false) => (
    <div className="flex h-full flex-col">
      <div className="flex h-14 items-center justify-between border-b border-[var(--border)] px-3">
        <Link
          href="/"
          onClick={() => isDrawer && setMobileOpen(false)}
          className="flex min-w-0 items-center gap-2.5 px-1"
        >
          <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-[6px] bg-[var(--primary)] text-xs font-semibold text-[var(--primary-text)]">
            MD
          </div>
          {!collapsed || isDrawer ? (
            <div className="min-w-0 leading-tight">
              <div className="truncate text-[13px] font-semibold tracking-tight text-[var(--text)]">
                {t.common.brand}
              </div>
              <div className="truncate font-mono text-[10px] text-[var(--text-3)]">
                {t.common.brandSub}
              </div>
            </div>
          ) : null}
        </Link>

        {!isDrawer ? (
          <Button
            variant="ghost"
            size="icon"
            onClick={toggleCollapse}
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            className="hidden h-7 w-7 lg:inline-flex"
          >
            {collapsed ? (
              dir === "rtl" ? (
                <ChevronLeft className="h-4 w-4" />
              ) : (
                <ChevronRight className="h-4 w-4" />
              )
            ) : dir === "rtl" ? (
              <ChevronRight className="h-4 w-4" />
            ) : (
              <ChevronLeft className="h-4 w-4" />
            )}
          </Button>
        ) : (
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setMobileOpen(false)}
            aria-label={t.common.close}
          >
            <X className="h-4 w-4" />
          </Button>
        )}
      </div>

      <nav
        aria-label="Sidebar navigation"
        className="flex-1 space-y-5 overflow-y-auto px-2.5 py-4"
      >
        {navGroups.map((group) => (
          <div key={group.title} className="space-y-1">
            {!collapsed || isDrawer ? (
              <div className="px-2.5 pb-1 text-[11px] font-medium uppercase tracking-wider text-[var(--text-3)]">
                {group.title}
              </div>
            ) : null}
            {group.items.map((item) => {
              const active = isActive(item.href);
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  onClick={() => isDrawer && setMobileOpen(false)}
                  title={collapsed && !isDrawer ? item.label : undefined}
                  className={cn(
                    "relative flex h-9 items-center gap-2.5 rounded-[6px] px-2.5 text-[13px] font-medium transition-colors duration-100",
                    active
                      ? "bg-[color-mix(in_srgb,var(--primary)_12%,transparent)] text-[var(--accent)]"
                      : "text-[var(--text-2)] hover:bg-[var(--hover)] hover:text-[var(--text)]",
                  )}
                >
                  {active ? (
                    <motion.span
                      layoutId={isDrawer ? undefined : "sidebar-active"}
                      transition={
                        prefersReduced
                          ? { duration: 0 }
                          : { duration: 0.16, ease: [0.2, 0, 0, 1] }
                      }
                      className="absolute inset-y-1.5 start-0 w-[2px] rounded-full bg-[var(--accent)]"
                    />
                  ) : null}
                  <Icon
                    className={cn(
                      "h-4 w-4 shrink-0",
                      active ? "text-[var(--accent)]" : "text-[var(--text-3)]",
                    )}
                  />
                  {!collapsed || isDrawer ? (
                    <>
                      <span className="flex-1 truncate">{item.label}</span>
                      {item.badge ? (
                        <span className="rounded-[6px] border border-[var(--border)] bg-[var(--elevated)] px-1.5 py-0.5 font-mono text-[11px] font-medium tabular-nums text-[var(--text-2)]">
                          {item.badge}
                        </span>
                      ) : null}
                    </>
                  ) : null}
                </Link>
              );
            })}
          </div>
        ))}
      </nav>

      {/* Sidebar Footer: Mode Status Pill + Reset Demo Data (Hold to confirm) */}
      {!collapsed || isDrawer ? (
        <div className="space-y-2 border-t border-[var(--border)] p-3">
          <WarmTooltip
            side="top"
            content={isLive ? t.common.liveTooltip : t.common.demoDataTooltip}
            className="w-full"
          >
            <div className="flex w-full items-center justify-between gap-2 rounded-[6px] border border-[var(--border)] bg-[var(--canvas)] px-2.5 py-2 text-[11px] text-[var(--text-2)]">
              <div className="min-w-0 space-y-0.5">
                <div className="flex items-center gap-1.5 font-medium text-[var(--text)]">
                  <span
                    className={cn(
                      "h-1.5 w-1.5 shrink-0 rounded-full",
                      isLive ? "bg-[var(--primary)]" : "bg-[var(--warning)]",
                    )}
                  />
                  <span className="truncate">
                    {isLive ? t.trace.liveBadge : t.trace.demoBadge}
                  </span>
                </div>
                <div className="truncate font-mono text-[10px] text-[var(--text-3)]">
                  {isLive ? "WF1–WF5 active" : "Browser demo store"}
                </div>
              </div>
              <Info className="h-3.5 w-3.5 shrink-0 text-[var(--text-3)]" />
            </div>
          </WarmTooltip>

          {!isLive ? (
            <HoldButton
              icon={<RotateCcw className="h-3.5 w-3.5" />}
              holdingLabel="Hold to reset..."
              holdTime={800}
              onHold={() => void handleResetDemo()}
              className="w-full justify-start text-[12px]"
            >
              {t.common.resetDemoData}
            </HoldButton>
          ) : null}
        </div>
      ) : null}
    </div>
  );

  return (
    <div className="flex min-h-screen bg-[var(--canvas)] text-[var(--text)]">
      {/* Desktop Sidebar */}
      <aside
        className={cn(
          "sticky top-0 z-30 hidden h-screen shrink-0 border-e border-[var(--border)] bg-[var(--panel)] transition-[width] duration-150 lg:block",
          collapsed ? "w-16" : "w-[228px]",
        )}
      >
        {renderSidebarLinks(false)}
      </aside>

      {/* Mobile Sidebar Drawer */}
      {mobileOpen ? (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div
            className="fixed inset-0 bg-black/45"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="fixed inset-y-0 start-0 z-50 w-64 border-e border-[var(--border)] bg-[var(--panel)]">
            {renderSidebarLinks(true)}
          </aside>
        </div>
      ) : null}

      {/* Main Column */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top Bar (56px, sticky, hairline border) */}
        <header className="sticky top-0 z-20 flex h-14 items-center justify-between gap-3 border-b border-[var(--border)] bg-[var(--panel)] px-4 sm:px-6">
          <div className="flex min-w-0 items-center gap-2.5">
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden"
            >
              <Menu className="h-4 w-4" />
            </Button>
            <span className="hidden text-[var(--text-3)] lg:inline-flex">
              <PanelLeft className="h-4 w-4" />
            </span>
            <span className="truncate text-[13px] font-medium text-[var(--text)]">
              {getPageTitle()}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setCmdOpen(true)}
              title="Open command palette (Ctrl+K / ⌘K)"
              className="hidden h-8 items-center gap-3 rounded-[8px] border border-[var(--border)] bg-[var(--canvas)] px-2.5 text-[12px] text-[var(--text-3)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--text-2)] sm:inline-flex cursor-pointer"
            >
              <Search className="h-3.5 w-3.5" />
              <span>{t.common.searchOrJump}</span>
              <kbd className="rounded-[4px] border border-[var(--border)] bg-[var(--panel)] px-1.5 py-0.5 font-mono text-[10px]">
                ⌘K
              </kbd>
            </button>

            <Button
              variant="ghost"
              size="icon"
              onClick={() => setCmdOpen(true)}
              aria-label={t.common.searchOrJump}
              className="sm:hidden"
            >
              <Search className="h-4 w-4" />
            </Button>

            <Button
              variant="ghost"
              size="sm"
              aria-label="Toggle language EN/AR"
              onClick={toggleLang}
            >
              <Languages className="h-4 w-4 text-[var(--text-2)]" />
              <span className="font-mono text-xs">
                {lang === "en" ? "AR" : "EN"}
              </span>
            </Button>

            <Button
              variant="ghost"
              size="icon"
              aria-label="Toggle color theme"
              onClick={() => setTheme(isDark ? "light" : "dark")}
            >
              {isDark ? (
                <Sun className="h-4 w-4 text-[var(--text-2)]" />
              ) : (
                <Moon className="h-4 w-4 text-[var(--text-2)]" />
              )}
            </Button>

            {user ? (
              <div
                title={isLive ? t.common.liveTooltip : t.common.demoDataTooltip}
                className="flex h-8 items-center gap-2 rounded-[8px] border border-[var(--border)] bg-[var(--canvas)] px-2.5 text-[12px]"
              >
                <UserCheck className="h-3.5 w-3.5 text-[var(--primary)]" />
                <span className="hidden max-w-[110px] truncate font-medium sm:inline">
                  {user.name}
                </span>
                {!isLive ? (
                  <Badge variant="outline" className="hidden px-1.5 py-0 text-[10px] xl:inline-flex">
                    {t.common.demoData}
                  </Badge>
                ) : null}
                <button
                  type="button"
                  onClick={() => void signOut()}
                  aria-label={t.common.signOut}
                  className="text-[var(--text-3)] hover:text-[var(--danger)] cursor-pointer"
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
                <UserCheck className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">{t.common.signIn}</span>
              </Button>
            )}
          </div>
        </header>

        <main className="mx-auto w-full max-w-[1360px] flex-1 p-6 pb-20 sm:p-8 sm:pb-24">
          <PageTransition>{children}</PageTransition>
        </main>
      </div>

      <AssistantButton />

      <CommandPalette
        open={cmdOpen}
        onOpenChange={setCmdOpen}
        onRunDemo={() => setDemoOpen(true)}
        onResetDemo={() => void handleResetDemo()}
      />
      <DemoMatchRunner open={demoOpen} onOpenChange={setDemoOpen} />
    </div>
  );
}
