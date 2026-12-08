"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useTheme } from "next-themes";
import {
  Activity,
  BookOpen,
  CalendarClock,
  CheckSquare,
  ChevronLeft,
  ChevronRight,
  FileBarChart2,
  GitBranch,
  Home,
  Info,
  Languages,
  Library,
  LogOut,
  Menu,
  MessageSquare,
  Moon,
  Play,
  RotateCcw,
  ScrollText,
  Search,
  Share2,
  ShieldCheck,
  Sun,
  Swords,
  UserCheck,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { useI18n } from "@/lib/i18n/context";
import { useAuth } from "@/lib/auth/context";
import { isSupabaseBrowserConfigured } from "@/lib/supabase/client";
import type { OutputMode } from "@/lib/outbox/types";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { HoldButton } from "@/components/react-bits/hold-button";
import { WarmTooltip } from "@/components/react-bits/warm-tooltip";
import { AssistantButton } from "@/components/studio/assistant-button";
import { PageTransition } from "@/components/studio/page-transition";
import { CommandPalette } from "@/components/layout/command-palette";

const SIDEBAR_COLLAPSE_KEY = "matchday-studio-sidebar-collapsed";

function StudioMark({ collapsed = false }: { collapsed?: boolean }) {
  return (
    <div className="flex min-w-0 items-center gap-2.5">
      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-[var(--border)] bg-[var(--elevated)]">
        <span className="h-3.5 w-3.5 rounded-sm bg-[var(--primary)]" />
      </div>
      {!collapsed && (
        <div className="min-w-0">
          <div className="truncate text-[13px] font-semibold tracking-tight text-[var(--text)]">
            Match-Day Studio
          </div>
          <div className="truncate text-[10px] font-medium uppercase tracking-wider text-[var(--text-3)]">
            Football Control Plane
          </div>
        </div>
      )}
    </div>
  );
}

export function PortalShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { t, lang, dir, toggleLang } = useI18n();
  const { theme, setTheme } = useTheme();
  const { user, signInDemo, signOut } = useAuth();

  const [mounted, setMounted] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [cmdOpen, setCmdOpen] = useState(false);
  const [outputMode, setOutputMode] = useState<OutputMode>("portal_only");

  const isLive = isSupabaseBrowserConfigured();

  useEffect(() => {
    setMounted(true);
    try {
      const saved = window.localStorage.getItem(SIDEBAR_COLLAPSE_KEY);
      if (saved === "1") setCollapsed(true);
    } catch {
      // ignore storage errors
    }

    fetch("/api/outbox?limit=1", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data?.outputMode === "portal_only" || data?.outputMode === "portal_and_live" || data?.outputMode === "live_only") {
          setOutputMode(data.outputMode);
        }
      })
      .catch(() => {
        // non-fatal
      });
  }, []);

  useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  const toggleCollapse = () => {
    const next = !collapsed;
    setCollapsed(next);
    try {
      window.localStorage.setItem(SIDEBAR_COLLAPSE_KEY, next ? "1" : "0");
    } catch {
      // ignore
    }
  };

  const handleResetDemo = async () => {
    try {
      const res = await fetch("/api/demo/reset", { method: "POST" });
      if (!res.ok) throw new Error("Failed");
      toast.success(t.common.demoResetSuccess);
      router.refresh();
    } catch {
      toast.error("Unable to reset workspace");
    }
  };

  const isDark = mounted ? theme !== "light" : true;

  const isActive = (href: string) => {
    if (href === "/") return pathname === "/";
    return pathname === href || pathname.startsWith(`${href}/`);
  };

  const navGroups = [
    {
      title: t.nav.groups.workspace,
      items: [
        { href: "/dashboard", label: t.nav.dashboard, icon: Activity },
        { href: "/library", label: t.nav.library, icon: Library },
        { href: "/story", label: t.nav.story, icon: Play },
        { href: "/matches", label: t.nav.matches, icon: Swords },
        { href: "/approvals", label: t.nav.approvals, icon: CheckSquare },
        { href: "/schedule", label: t.nav.schedule, icon: CalendarClock },
        { href: "/social", label: t.nav.social, icon: Share2 },
        { href: "/media-desk", label: t.nav.mediaDesk, icon: MessageSquare },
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

  const outputModeLabel =
    outputMode === "portal_and_live"
      ? t.outputMode.portalAndLive
      : outputMode === "live_only"
        ? t.outputMode.liveOnly
        : t.outputMode.portalOnly;

  const outputModeTooltip = t.outputMode.tooltip;

  const flatControls = (
    <div className="flex items-center gap-1.5">
      <Button
        variant="ghost"
        size="icon"
        aria-label={t.common.searchOrJump}
        onClick={() => setCmdOpen(true)}
      >
        <Search className="h-4 w-4" />
      </Button>
      <Button
        variant="ghost"
        size="sm"
        onClick={toggleLang}
        aria-label={lang === "en" ? "Switch to Arabic" : "Switch to English"}
        className="px-2 text-xs font-medium"
      >
        <Languages className="h-3.5 w-3.5" />
        <span>{lang === "en" ? "AR" : "EN"}</span>
      </Button>
      <Button
        variant="ghost"
        size="icon"
        aria-label={isDark ? t.common.themeLight : t.common.themeDark}
        onClick={() => setTheme(isDark ? "light" : "dark")}
      >
        {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
      </Button>
    </div>
  );

  // Landing route uses clean minimal top bar without sidebar
  if (pathname === "/") {
    return (
      <div dir={dir} className="min-h-screen bg-[var(--canvas)] text-[var(--text)]">
        <header className="sticky top-0 z-30 border-b border-[var(--border)] bg-[var(--panel)]">
          <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
            <Link href="/" className="min-w-0">
              <StudioMark />
            </Link>
            <nav aria-label="Primary navigation" className="hidden items-center gap-5 md:flex">
              <Link href="/dashboard" className="text-[13px] font-medium text-[var(--text-2)] hover:text-[var(--text)]">
                {t.nav.dashboard}
              </Link>
              <Link href="/library" className="text-[13px] font-medium text-[var(--text-2)] hover:text-[var(--text)]">
                {t.nav.library}
              </Link>
              <Link href="/approvals" className="text-[13px] font-medium text-[var(--text-2)] hover:text-[var(--text)]">
                {t.nav.approvals}
              </Link>
              <Link href="/social" className="text-[13px] font-medium text-[var(--text-2)] hover:text-[var(--text)]">
                {t.nav.social}
              </Link>
              <Link href="/architecture" className="text-[13px] font-medium text-[var(--text-2)] hover:text-[var(--text)]">
                {t.nav.architecture}
              </Link>
            </nav>
            <div className="flex items-center gap-2">
              {flatControls}
              <Link href="/dashboard">
                <Button size="sm">{t.common.openDashboard}</Button>
              </Link>
            </div>
          </div>
        </header>
        <main>
          <PageTransition>{children}</PageTransition>
        </main>
        <CommandPalette open={cmdOpen} onOpenChange={setCmdOpen} onResetDemo={() => void handleResetDemo()} />
      </div>
    );
  }

  const renderSidebarContent = (isDrawer = false) => (
    <div className="flex h-full flex-col bg-[var(--panel)]">
      <div className="flex h-14 items-center justify-between gap-2 border-b border-[var(--border)] px-3">
        <Link
          href="/"
          onClick={() => isDrawer && setMobileOpen(false)}
          className="min-w-0"
        >
          <StudioMark collapsed={collapsed && !isDrawer} />
        </Link>

        {isDrawer ? (
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setMobileOpen(false)}
            aria-label={t.common.close}
          >
            <X className="h-4 w-4" />
          </Button>
        ) : (
          <button
            type="button"
            onClick={toggleCollapse}
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-[var(--border)] text-[var(--text-2)] transition-colors hover:bg-[var(--hover)] hover:text-[var(--text)] cursor-pointer"
          >
            {collapsed ? <ChevronRight className="h-3.5 w-3.5" /> : <ChevronLeft className="h-3.5 w-3.5" />}
          </button>
        )}
      </div>

      <nav aria-label="Sidebar navigation" className="flex-1 space-y-5 overflow-y-auto px-2.5 py-4">
        <Link
          href="/"
          className={cn(
            "flex items-center gap-2.5 rounded-md px-2.5 py-1.5 text-[13px] font-medium transition-colors",
            isActive("/")
              ? "bg-[var(--elevated)] text-[var(--accent)] border border-[var(--border)]"
              : "text-[var(--text-2)] hover:bg-[var(--hover)] hover:text-[var(--text)]"
          )}
        >
          <Home className="h-4 w-4 shrink-0" />
          {(!collapsed || isDrawer) && <span className="truncate">{t.nav.landing}</span>}
        </Link>

        {navGroups.map((group) => (
          <div key={group.title} className="space-y-1">
            {(!collapsed || isDrawer) && (
              <div className="px-2.5 pb-1 text-[10px] font-semibold uppercase tracking-wider text-[var(--text-3)]">
                {group.title}
              </div>
            )}
            {group.items.map((item) => {
              const active = isActive(item.href);
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  title={collapsed && !isDrawer ? item.label : undefined}
                  className={cn(
                    "flex items-center gap-2.5 rounded-md px-2.5 py-2 text-[13px] font-medium transition-colors",
                    active
                      ? "border border-[var(--border-strong)] bg-[var(--elevated)] text-[var(--accent)]"
                      : "border border-transparent text-[var(--text-2)] hover:bg-[var(--hover)] hover:text-[var(--text)]"
                  )}
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  {(!collapsed || isDrawer) && <span className="truncate">{item.label}</span>}
                </Link>
              );
            })}
          </div>
        ))}
      </nav>

      {(!collapsed || isDrawer) && (
        <div className="space-y-2 border-t border-[var(--border)] p-3">
          <WarmTooltip
            side="top"
            content={isLive ? t.common.liveTooltip : t.common.demoDataTooltip}
            className="w-full"
          >
            <div className="flex w-full items-center gap-2 rounded-md border border-[var(--border)] bg-[var(--elevated)] px-2.5 py-2">
              <span
                className={cn(
                  "h-2 w-2 shrink-0 rounded-full",
                  isLive ? "bg-[var(--success)]" : "bg-[var(--accent)]"
                )}
              />
              <div className="min-w-0 flex-1 text-start">
                <div className="truncate text-[11px] font-semibold text-[var(--text)]">
                  {isLive ? t.common.liveSupabase : t.common.demoData}
                </div>
                <div className="truncate text-[10px] text-[var(--text-3)]">
                  {isLive ? t.trace.liveBadge : t.trace.demoBadge}
                </div>
              </div>
              <Info className="h-3.5 w-3.5 shrink-0 text-[var(--text-3)]" />
            </div>
          </WarmTooltip>

          {!isLive && (
            <HoldButton
              icon={<RotateCcw className="h-3.5 w-3.5" />}
              holdingLabel="Hold to reset..."
              holdTime={800}
              onHold={() => void handleResetDemo()}
              className="w-full justify-start text-xs"
            >
              {t.common.resetDemoData}
            </HoldButton>
          )}
        </div>
      )}
    </div>
  );

  return (
    <div dir="ltr" className="flex min-h-screen w-full overflow-x-clip bg-[var(--canvas)] text-[var(--text)]">
      {/* Desktop Sidebar */}
      <aside
        dir={dir}
        className={cn(
          "sticky top-0 hidden h-screen shrink-0 border-e border-[var(--border)] bg-[var(--panel)] lg:block",
          collapsed ? "w-[72px]" : "w-[244px]"
        )}
      >
        {renderSidebarContent(false)}
      </aside>

      {/* Mobile Sidebar Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <button
            type="button"
            aria-label={t.common.close}
            onClick={() => setMobileOpen(false)}
            className="fixed inset-0 bg-black/60"
          />
          <aside
            dir={dir}
            className="relative z-10 h-full w-[264px] border-e border-[var(--border)] bg-[var(--panel)]"
          >
            {renderSidebarContent(true)}
          </aside>
        </div>
      )}

      {/* Main Column */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header
          dir={dir}
          className="sticky top-0 z-30 flex h-14 items-center justify-between gap-3 border-b border-[var(--border)] bg-[var(--panel)] px-4 sm:px-6"
        >
          <div className="flex min-w-0 items-center gap-2.5">
            <Button
              variant="ghost"
              size="icon"
              className="lg:hidden"
              onClick={() => setMobileOpen(true)}
              aria-label="Open menu"
            >
              <Menu className="h-4 w-4" />
            </Button>

            <button
              type="button"
              onClick={() => setCmdOpen(true)}
              className="hidden h-8 w-56 items-center justify-between rounded-md border border-[var(--border)] bg-[var(--elevated)] px-2.5 text-xs text-[var(--text-3)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--text-2)] md:flex cursor-pointer"
            >
              <span className="flex items-center gap-1.5 truncate">
                <Search className="h-3.5 w-3.5 shrink-0" />
                <span>{t.common.searchOrJump}</span>
              </span>
              <kbd className="rounded border border-[var(--border)] px-1 py-0.5 font-mono text-[10px]">
                ⌘K
              </kbd>
            </button>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <WarmTooltip side="bottom" content={outputModeTooltip}>
              <div className="hidden items-center gap-1.5 rounded-md border border-[var(--border)] bg-[var(--elevated)] px-2.5 py-1 text-[11px] font-medium text-[var(--text-2)] sm:flex">
                <span className="h-1.5 w-1.5 rounded-full bg-[var(--accent)]" />
                <span>{outputModeLabel}</span>
              </div>
            </WarmTooltip>

            {flatControls}

            {user ? (
              <div className="flex items-center gap-2 rounded-md border border-[var(--border)] bg-[var(--elevated)] px-2.5 py-1">
                <div className="flex h-5 w-5 items-center justify-center rounded-sm bg-[var(--primary)] text-[11px] font-semibold text-[var(--primary-text)]">
                  {user.name.slice(0, 1).toUpperCase()}
                </div>
                <span className="hidden max-w-[110px] truncate text-xs font-medium text-[var(--text)] xl:inline">
                  {user.name}
                </span>
                {!isLive && (
                  <Badge variant="outline" className="hidden text-[10px] 2xl:inline-flex">
                    {t.common.demoData}
                  </Badge>
                )}
                <button
                  type="button"
                  onClick={() => void signOut()}
                  aria-label={t.common.signOut}
                  className="text-[var(--text-3)] transition-colors hover:text-[var(--danger-text)] cursor-pointer"
                >
                  <LogOut className="h-3.5 w-3.5" />
                </button>
              </div>
            ) : (
              <Button variant="secondary" size="sm" onClick={() => signInDemo()}>
                <UserCheck className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">{t.common.signIn}</span>
              </Button>
            )}
          </div>
        </header>

        <main dir={dir} className="min-w-0 flex-1 p-4 sm:p-6 lg:p-8">
          <div className="mx-auto max-w-6xl">
            <PageTransition>{children}</PageTransition>
          </div>
        </main>
      </div>

      <AssistantButton />
      <CommandPalette open={cmdOpen} onOpenChange={setCmdOpen} onResetDemo={() => void handleResetDemo()} />
    </div>
  );
}
