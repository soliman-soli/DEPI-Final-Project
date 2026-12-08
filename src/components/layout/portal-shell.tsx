"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useTheme } from "next-themes";
import { motion, useReducedMotion } from "framer-motion";
import { toast } from "sonner";
import {
  Activity,
  Bell,
  BookOpen,
  CalendarClock,
  CheckSquare,
  ChevronLeft,
  ChevronRight,
  FileBarChart2,
  GitBranch,
  House,
  Info,
  Languages,
  LogOut,
  Menu,
  MessageSquare,
  Moon,
  RotateCcw,
  Search,
  Share2,
  Sun,
  Swords,
  UserCheck,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useI18n } from "@/lib/i18n/context";
import { useAuth } from "@/lib/auth/context";
import { isSupabaseBrowserConfigured } from "@/lib/supabase/client";
import { emitStudioRefresh, useRealtimeFeed } from "@/hooks/use-realtime-feed";
import {
  getClientOutputMode,
  listClientPackagesHydrated,
  resetClientDemoStore,
} from "@/lib/data/demo-persistence";
import type { OutputMode } from "@/lib/outbox/types";
import type { HydratedPackage } from "@/lib/supabase/types";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import MarketingNavbar from "./marketing-navbar";
import { CommandPalette } from "@/components/layout/command-palette";
import { PageTransition } from "@/components/studio/page-transition";
import { AssistantButton } from "@/components/studio/assistant-button";
import { HoldButton } from "@/components/react-bits/hold-button";
import { WarmTooltip } from "@/components/react-bits/warm-tooltip";

const SIDEBAR_COLLAPSE_KEY = "matchday-studio-sidebar-collapsed";

function NexusLogo({ collapsed = false }: { collapsed?: boolean }) {
  const gradientId = React.useId();

  return (
    <div className="nexus-brand">
      <svg
        width="38"
        height="38"
        viewBox="0 0 48 48"
        fill="none"
        aria-hidden="true"
        className="shrink-0"
      >
        <defs>
          <linearGradient
            id={gradientId}
            x1="4"
            y1="44"
            x2="44"
            y2="4"
            gradientUnits="userSpaceOnUse"
          >
            <stop stopColor="#1764C0" />
            <stop offset="0.5" stopColor="#00BFF3" />
            <stop offset="1" stopColor="#76F5CF" />
          </linearGradient>
        </defs>
        <path d="M5 42L13 7L23 17L16 38L5 42Z" fill={`url(#${gradientId})`} />
        <path
          d="M14 7L24 10L37 32L32 42L14 7Z"
          fill={`url(#${gradientId})`}
          opacity="0.8"
        />
        <path d="M33 10L44 5L37 39L28 26L33 10Z" fill={`url(#${gradientId})`} />
      </svg>

      {!collapsed && (
        <div className="nexus-brand-text">
          <span>NEXUS</span>
          <span>STUDIO</span>
        </div>
      )}
    </div>
  );
}

export function PortalShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { theme, setTheme } = useTheme();
  const { lang, dir, toggleLang, t } = useI18n();
  const { user, signInDemo, signOut } = useAuth();
  const prefersReduced = useReducedMotion();

  const [mounted, setMounted] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [cmdOpen, setCmdOpen] = useState(false);
  const [pendingCount, setPendingCount] = useState(0);
  const [outputMode, setOutputMode] = useState<OutputMode>("portal_only");
  const [healthStatus, setHealthStatus] = useState<"live" | "degraded" | "offline" | "checking">(
    isSupabaseBrowserConfigured() ? "checking" : "offline"
  );

  const isMarketing = pathname === "/";
  const isLive = isSupabaseBrowserConfigured();
  const isDark = mounted ? theme !== "light" : true;

  useEffect(() => {
    setMounted(true);
    try {
      const saved = window.localStorage.getItem(SIDEBAR_COLLAPSE_KEY);
      if (saved === "true" || saved === "1") setCollapsed(true);
    } catch {
      // ignore storage errors
    }
  }, []);

  useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  const loadPendingApprovals = useCallback(async () => {
    try {
      if (!isLive) {
        const items = listClientPackagesHydrated();
        setPendingCount(
          items.filter((p) =>
            ["pending_review", "in_review", "changes_requested", "needs_attention"].includes(
              p.pkg.status
            )
          ).length
        );
        setOutputMode(getClientOutputMode());
        return;
      }

      const [appRes, outboxRes] = await Promise.all([
        fetch("/api/approvals", { cache: "no-store" }),
        fetch("/api/outbox?limit=1", { cache: "no-store" }),
      ]);

      if (appRes.ok) {
        const json = (await appRes.json()) as { items?: HydratedPackage[] };
        const count = (json.items ?? []).filter((p) =>
          ["pending_review", "in_review", "changes_requested", "needs_attention"].includes(
            p.pkg.status
          )
        ).length;
        setPendingCount(count);
      }

      if (outboxRes.ok) {
        const outboxJson = (await outboxRes.json()) as {
          outputMode?: OutputMode;
        };
        if (outboxJson.outputMode) {
          setOutputMode(outboxJson.outputMode);
        }
      }
    } catch {
      // non-fatal
    }
  }, [isLive]);

  useEffect(() => {
    if (!isMarketing) {
      void loadPendingApprovals();
    }
  }, [isMarketing, loadPendingApprovals]);

  useEffect(() => {
    if (isMarketing) return;
    let active = true;
    const checkHealth = async () => {
      try {
        const res = await fetch("/api/health", { cache: "no-store" });
        if (!res.ok) {
          if (active) setHealthStatus("offline");
          return;
        }
        const json = (await res.json()) as { status?: "live" | "degraded" | "offline" };
        if (active) {
          setHealthStatus(json.status ?? "offline");
        }
      } catch {
        if (active) setHealthStatus("offline");
      }
    };
    void checkHealth();
    const timer = window.setInterval(() => void checkHealth(), 45_000);
    return () => {
      active = false;
      window.clearInterval(timer);
    };
  }, [isMarketing]);

  useRealtimeFeed(loadPendingApprovals);

  const handleResetDemo = async () => {
    resetClientDemoStore();
    try {
      await fetch("/api/demo/reset", { method: "POST" });
    } catch {
      // ignore offline
    }
    emitStudioRefresh("demo_reset");
    toast.success(t.common.demoResetSuccess);
    router.refresh();
  };

  const toggleCollapse = () => {
    const next = !collapsed;
    setCollapsed(next);
    try {
      window.localStorage.setItem(SIDEBAR_COLLAPSE_KEY, String(next));
    } catch {
      // ignore
    }
  };

  const isActive = (href: string) => {
    if (href === "/") return pathname === "/";

    if (href === "/matchday") {
      return [
        "/matchday",
        "/library",
        "/story",
        "/matches",
        "/run-demo",
      ].some(
        (route) =>
          pathname === route ||
          pathname.startsWith(`${route}/`)
      );
    }
    return pathname === href || pathname.startsWith(`${href}/`);
  };

  const navGroups = [
    {
      title: t.nav.groups.workspace,
      items: [
        { href: "/dashboard", label: t.nav.dashboard, icon: Activity, badge: undefined as number | undefined },

        {
          href: "/matchday",
          label: lang === "ar"
            ? "استوديو المباريات"
            : "Matchday Studio",
          icon: Swords,
          badge: undefined as number | undefined,
        },
        {
          href: "/approvals",
          label: t.nav.approvals,
          icon: CheckSquare,
          badge: pendingCount > 0 ? pendingCount : undefined,
        },
        { href: "/schedule", label: t.nav.schedule, icon: CalendarClock, badge: undefined as number | undefined },
        { href: "/social", label: t.nav.social, icon: Share2, badge: undefined as number | undefined },
        { href: "/media-desk", label: t.nav.mediaDesk, icon: MessageSquare, badge: undefined as number | undefined },
      ],
    },
    {
      title: t.nav.groups.compliance,
      items: [
        { href: "/playbook", label: t.nav.playbook, icon: BookOpen, badge: undefined as number | undefined },
      ],
    },
    {
      title: t.nav.groups.insights,
      items: [
        { href: "/reports", label: t.nav.reports, icon: FileBarChart2, badge: undefined as number | undefined },
        { href: "/architecture", label: t.nav.architecture, icon: GitBranch, badge: undefined as number | undefined },
      ],
    },
  ];

  const getPageTitle = () => {
    const match = navGroups
      .flatMap((g) => g.items)
      .find((item) => isActive(item.href));
    if (match) return match.label;
    if (pathname.startsWith("/packages")) return t.pkg.title;
    return t.common.brand;
  };

  if (isMarketing) {
    return (
      <div dir={dir} className="stadium-marketing min-h-screen bg-[var(--canvas)] text-[var(--text)]">
        <MarketingNavbar>
          <div className="mx-auto flex h-20 max-w-[1500px] items-center justify-between gap-4 px-5 sm:px-8">
            <Link href="/">
              <NexusLogo />
            </Link>

            <nav
              aria-label="Marketing navigation"
              className="hidden items-center gap-8 text-sm font-medium text-[var(--text-2)] md:flex"
            >
              <a href="#pipeline">{t.nav.pipeline}</a>
              <a href="#guardrails">{t.nav.guardrails}</a>
              <Link href="/matchday?tab=library">{t.nav.library}</Link>
              <Link href="/architecture">{t.nav.architecture}</Link>
            </nav>

            <div className="flex items-center gap-2">
              <Button
                variant="ghost"
                size="icon"
                aria-label="Toggle color theme"
                onClick={() => setTheme(isDark ? "light" : "dark")}
              >
                {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
              </Button>

              <Button variant="ghost" size="sm" onClick={toggleLang} aria-label="Toggle language">
                <Languages className="h-4 w-4" />
                <span className="text-xs">{lang === "en" ? "AR" : "EN"}</span>
              </Button>

              <Link href="/dashboard" className="stadium-primary-button">
                {t.common.openDashboard}
              </Link>
            </div>
          </div>
        </MarketingNavbar>

        <main>
          <PageTransition>{children}</PageTransition>
        </main>

        <CommandPalette
          open={cmdOpen}
          onOpenChange={setCmdOpen}
          onResetDemo={() => void handleResetDemo()}
        />
      </div>
    );
  }

  const renderSidebarLinks = (isDrawer = false) => (
    <div className="nexus-sidebar-inner">
      <div className="nexus-sidebar-header">
        <Link href="/" onClick={() => isDrawer && setMobileOpen(false)} className="min-w-0">
          <NexusLogo collapsed={collapsed && !isDrawer} />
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
            className="nexus-collapse-button"
          >
            {collapsed ? (
              <ChevronRight className="h-4 w-4" />
            ) : (
              <ChevronLeft className="h-4 w-4" />
            )}
          </button>
        )}
      </div>

      <nav aria-label="Sidebar navigation" className="nexus-sidebar-nav">
        {navGroups.map((group) => (
          <div key={group.title} className="space-y-1.5">
            {(!collapsed || isDrawer) && (
              <div className="nexus-nav-heading">{group.title}</div>
            )}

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
                    "stadium-nav-link relative flex items-center gap-3 px-3 text-sm font-medium",
                    collapsed && !isDrawer && "justify-center px-0",
                    active ? "text-[var(--text)]" : "text-[var(--text-2)]"
                  )}
                >
                  {active && (
                    <motion.span
                      layoutId={isDrawer ? undefined : "sidebar-active"}
                      transition={prefersReduced ? { duration: 0 } : { duration: 0.2 }}
                      className="nexus-active-indicator"
                    />
                  )}

                  <Icon
                    className={cn(
                      "h-[19px] w-[19px] shrink-0",
                      active ? "text-[var(--stadium-mint)]" : "text-[var(--text-2)]"
                    )}
                  />

                  {(!collapsed || isDrawer) && (
                    <>
                      <span dir={dir} className="flex-1 truncate">
                        {item.label}
                      </span>

                      {item.badge ? (
                        <span className="nexus-nav-badge">{item.badge}</span>
                      ) : null}
                    </>
                  )}
                </Link>
              );
            })}
          </div>
        ))}
      </nav>

      {(!collapsed || isDrawer) && (
        <div className="nexus-sidebar-footer">
          <WarmTooltip
            side="top"
            content={
              healthStatus === "live"
                ? t.common.liveTooltip
                : healthStatus === "degraded"
                  ? lang === "ar"
                    ? "أحد خدمات Supabase أو n8n غير متاح حالياً."
                    : "Degraded: one of Supabase or n8n is unreachable."
                  : t.common.demoDataTooltip
            }
            className="w-full"
          >
            <div className="nexus-workspace-status">
              <NexusLogo collapsed />
              <div className="min-w-0 flex-1">
                <div className="truncate text-xs font-semibold">Nexus Studio</div>
                <div className="mt-1 flex items-center gap-1.5 text-[10px] text-[var(--text-2)]">
                  <span
                    className={cn(
                      "h-1.5 w-1.5 rounded-full",
                      healthStatus === "live"
                        ? "bg-[var(--success)]"
                        : healthStatus === "degraded"
                          ? "bg-[var(--warning)]"
                          : "bg-[var(--danger)]"
                    )}
                  />
                  {healthStatus === "live"
                    ? t.trace.liveBadge
                    : healthStatus === "degraded"
                      ? lang === "ar"
                        ? "اتصال جزئي n8n / Supabase"
                        : "Degraded n8n / Supabase"
                      : isLive
                        ? lang === "ar"
                          ? "غير متصل"
                          : "Offline"
                        : t.trace.demoBadge}
                </div>
              </div>
              <Info className="h-4 w-4 shrink-0 text-[var(--text-3)]" />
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
    <div dir={dir} className="stadium-workspace nexus-workspace">
      <aside
        dir={dir}
        className={cn(
          "stadium-sidebar nexus-desktop-sidebar hidden lg:block",
          collapsed ? "w-[80px]" : "w-[240px]"
        )}
      >
        {renderSidebarLinks(false)}
      </aside>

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
            className="stadium-sidebar relative z-10 h-full w-[260px]"
          >
            {renderSidebarLinks(true)}
          </aside>
        </div>
      )}

      <div className="nexus-shell-body">
        <header dir={dir} className="nexus-topbar">
          <div className="flex min-w-0 items-center gap-2">
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden"
            >
              <Menu className="h-5 w-5" />
            </Button>

            <div className="nexus-page-location">
              <div className="nexus-page-icon">
                {(() => {
                  const activeItem = navGroups
                    .flatMap((group) => group.items)
                    .find((item) => isActive(item.href));
                  const Icon = activeItem?.icon ?? House;
                  return <Icon className="h-5 w-5" />;
                })()}
              </div>

              <div className="nexus-page-text" dir={dir}>
                <span className="nexus-page-eyebrow">
                  {lang === "ar" ? "مساحة العمل" : "Workspace"}
                </span>
                <span key={pathname} className="nexus-page-name">
                  {pathname === "/dashboard"
                    ? lang === "ar"
                      ? "الرئيسية"
                      : "Home"
                    : getPageTitle()}
                </span>
              </div>
            </div>
          </div>

          <div className="nexus-topbar-search-region">
            <button
              type="button"
              onClick={() => setCmdOpen(true)}
              aria-label={t.common.searchOrJump}
              title="Open command palette (Ctrl+K)"
              className="nexus-search hidden sm:flex"
            >
              <Search className="h-5 w-5 shrink-0" />
              <span className="flex-1 truncate text-left">
                {lang === "en" ? "Search anything..." : t.common.searchOrJump}
              </span>
              <kbd className="nexus-search-shortcut">Ctrl K</kbd>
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
          </div>

          <div className="nexus-topbar-actions">
            <WarmTooltip side="bottom" content={t.outputMode.tooltip}>
              <span className="hidden items-center gap-1.5 rounded-[6px] border border-[var(--border)] bg-[var(--panel)] px-2.5 py-1 text-[11px] font-medium text-[var(--text-2)] md:inline-flex">
                <span
                  className={cn(
                    "h-1.5 w-1.5 rounded-full",
                    outputMode === "live_only"
                      ? "bg-[var(--success)]"
                      : outputMode === "portal_and_live"
                        ? "bg-[var(--info)]"
                        : "bg-[var(--accent)]"
                  )}
                />
                <span>
                  {outputMode === "live_only"
                    ? t.outputMode.liveOnly
                    : outputMode === "portal_and_live"
                      ? t.outputMode.portalAndLive
                      : t.outputMode.portalOnly}
                </span>
              </span>
            </WarmTooltip>

            <div className="nexus-topbar-tools">
              <Link
                href="/approvals"
                className="nexus-notification"
                aria-label={`Pending approvals: ${pendingCount}`}
              >
                <Bell className="h-5 w-5" />
                {pendingCount > 0 && <span className="nexus-notification-dot" />}
              </Link>

              <Button
                variant="ghost"
                size="sm"
                aria-label="Toggle language"
                onClick={toggleLang}
              >
                <Languages className="h-4 w-4" />
                <span className="font-mono text-xs">{lang === "en" ? "AR" : "EN"}</span>
              </Button>

              <Button
                variant="ghost"
                size="icon"
                aria-label="Toggle color theme"
                onClick={() => setTheme(isDark ? "light" : "dark")}
              >
                {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
              </Button>
            </div>

            <div className="nexus-topbar-account">
              {user ? (
                <div className="nexus-profile">
                  <div className="nexus-avatar">{user.name.slice(0, 1).toUpperCase()}</div>
                  <span className="hidden max-w-[100px] truncate text-xs font-medium xl:inline">
                    {user.name}
                  </span>
                  <Badge variant="outline" className="hidden text-[10px] capitalize 2xl:inline-flex">
                    {isLive ? user.role : t.common.demoData}
                  </Badge>
                  <button
                    type="button"
                    onClick={() => void signOut()}
                    aria-label={t.common.signOut}
                    title={t.common.signOut}
                    className="text-[var(--text-2)] hover:text-[var(--danger)] cursor-pointer"
                  >
                    <LogOut className="h-4 w-4" />
                  </button>
                </div>
              ) : isLive ? (
                <Link href={`/login?next=${encodeURIComponent(pathname || "/approvals")}`}>
                  <Button variant="secondary" size="sm">
                    <UserCheck className="h-4 w-4" />
                    <span className="hidden sm:inline">{t.common.signIn}</span>
                  </Button>
                </Link>
              ) : (
                <Button variant="secondary" size="sm" onClick={() => signInDemo()}>
                  <UserCheck className="h-4 w-4" />
                  <span className="hidden sm:inline">{t.common.signIn}</span>
                </Button>
              )}
            </div>
          </div>
        </header>

        <main dir={dir} className="stadium-main nexus-main pb-20">
          <PageTransition>{children}</PageTransition>
        </main>
      </div>

      <AssistantButton />
      <CommandPalette
        open={cmdOpen}
        onOpenChange={setCmdOpen}
        onResetDemo={() => void handleResetDemo()}
      />
    </div>
  );
}
