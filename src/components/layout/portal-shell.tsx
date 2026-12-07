"use client";

import React, {
  useCallback,
  useEffect,
  useState,
} from "react";

import Link from "next/link";

import MarketingNavbar from "./marketing-navbar";
import { usePathname } from "next/navigation";
import { useTheme } from "next-themes";
import { motion, useReducedMotion } from "framer-motion";
import { toast } from "sonner";

import {
  House,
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
  MessageSquare,
  Moon,
  RotateCcw,
  ScrollText,
  Search,
  Share2,
  ShieldCheck,
  Sun,
  Swords,
  UserCheck,
  X,
  Zap,
  Bell,
} from "lucide-react";

import { cn } from "@/lib/utils";
import { useI18n } from "@/lib/i18n/context";
import { useAuth } from "@/lib/auth/context";

import {
  isSupabaseBrowserConfigured,
} from "@/lib/supabase/client";

import {
  emitStudioRefresh,
  useRealtimeFeed,
} from "@/hooks/use-realtime-feed";

import {
  getClientOutputMode,
  listClientPackagesHydrated,
  resetClientDemoStore,
} from "@/lib/data/demo-persistence";
import type { OutputMode } from "@/lib/outbox/types";

import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

import {
  CommandPalette,
} from "@/components/layout/command-palette";

import {
  PageTransition,
} from "@/components/studio/page-transition";

import {
  AssistantButton,
} from "@/components/studio/assistant-button";

import {
  DemoMatchRunner,
} from "@/components/demo/demo-match-fab";

import {
  HoldButton,
} from "@/components/react-bits/hold-button";

import {
  WarmTooltip,
} from "@/components/react-bits/warm-tooltip";

import type {
  HydratedPackage,
} from "@/lib/supabase/types";


/* ======================================================
   DEMO MODAL EVENTS
   ====================================================== */

export const OPEN_DEMO_MODAL_EVENT =
  "matchday-studio:open-demo";

export function triggerDemoModal() {
  if (typeof window !== "undefined") {
    window.dispatchEvent(
      new CustomEvent(OPEN_DEMO_MODAL_EVENT)
    );
  }
}

const SIDEBAR_COLLAPSE_KEY =
  "matchday-studio-sidebar-collapsed";


/* ======================================================
   NEXUS LOGO
   ====================================================== */

function NexusLogo({
  collapsed = false,
}: {
  collapsed?: boolean;
}) {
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

        <path
          d="M5 42L13 7L23 17L16 38L5 42Z"
          fill={`url(#${gradientId})`}
        />

        <path
          d="M14 7L24 10L37 32L32 42L14 7Z"
          fill={`url(#${gradientId})`}
          opacity="0.8"
        />

        <path
          d="M33 10L44 5L37 39L28 26L33 10Z"
          fill={`url(#${gradientId})`}
        />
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


/* ======================================================
   PORTAL SHELL
   ====================================================== */

export function PortalShell({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();

  const { theme, setTheme } = useTheme();

  const {
    lang,
    dir,
    toggleLang,
    t,
  } = useI18n();

  const {
    user,
    signInDemo,
    signOut,
  } = useAuth();

  const prefersReduced = useReducedMotion();

  const [mounted, setMounted] = useState(false);

  const [collapsed, setCollapsed] = useState(false);

  const [mobileOpen, setMobileOpen] = useState(false);

  const [cmdOpen, setCmdOpen] = useState(false);

  const [demoOpen, setDemoOpen] = useState(false);

  const [pendingCount, setPendingCount] = useState(0);

  const [outputMode, setOutputMode] = useState<OutputMode>("portal_only");

  const isMarketing = pathname === "/";

  const isLive = isSupabaseBrowserConfigured();

  const isDark = mounted ? theme === "dark" : true;


  /* ====================================================
     INITIALIZATION
     ==================================================== */

  useEffect(() => {
    setMounted(true);

    const saved = window.localStorage.getItem(
      SIDEBAR_COLLAPSE_KEY
    );

    if (saved === "true") {
      setCollapsed(true);
    }

    const onOpenDemo = () => setDemoOpen(true);

    window.addEventListener(
      OPEN_DEMO_MODAL_EVENT,
      onOpenDemo
    );

    return () => {
      window.removeEventListener(
        OPEN_DEMO_MODAL_EVENT,
        onOpenDemo
      );
    };
  }, []);


  /* ====================================================
     PENDING APPROVALS
     ==================================================== */

  const loadPendingApprovals = useCallback(
    async () => {
      try {
        if (!isLive) {
          const items =
            listClientPackagesHydrated();

          setPendingCount(
            items.filter(
              (p) =>
                p.pkg.status === "in_review" ||
                p.pkg.status === "changes_requested"
            ).length
          );
          setOutputMode(getClientOutputMode());

          return;
        }

        const [appRes, outboxRes] = await Promise.all([
          fetch("/api/approvals", { cache: "no-store" }),
          fetch("/api/outbox", { cache: "no-store" }),
        ]);

        if (appRes.ok) {
          const json = (await appRes.json()) as {
            items?: HydratedPackage[];
          };

          const count = (json.items ?? []).filter(
            (p) =>
              p.pkg.status === "in_review" ||
              p.pkg.status === "changes_requested"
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
        // Keep the existing count on network errors.
      }
    },
    [isLive]
  );

  useEffect(() => {
    if (!isMarketing) {
      void loadPendingApprovals();
    }
  }, [isMarketing, loadPendingApprovals]);

  useRealtimeFeed(loadPendingApprovals);


  /* ====================================================
     DEMO RESET
     ==================================================== */

  const handleResetDemo = async () => {
    resetClientDemoStore();

    try {
      await fetch("/api/demo/reset", {
        method: "POST",
      });

    } catch {
      // Browser demo mode can continue offline.
    }

    emitStudioRefresh("demo_reset");

    toast.success(t.common.demoResetSuccess);
  };


  /* ====================================================
     SIDEBAR COLLAPSE
     ==================================================== */

  const toggleCollapse = () => {
    const next = !collapsed;

    setCollapsed(next);

    window.localStorage.setItem(
      SIDEBAR_COLLAPSE_KEY,
      String(next)
    );
  };


  /* ====================================================
     NAVIGATION

     Existing routes are preserved.
     ==================================================== */

  const navGroups = [
    {
      title: t.nav.groups.workspace,

      items: [
        {
          href: "/dashboard",
          label: lang === "en" ? "Home" : "الرئيسية",
          icon: House,
          badge: undefined,
        },
        {
          href: "/matches",
          label: t.nav.matches,
          icon: Swords,
          badge: undefined,
        },
        {
          href: "/run-demo",
          label: t.nav.runDemo,
          icon: Zap,
          badge: undefined,
        },
        {
          href: "/approvals",
          label: t.nav.approvals,
          icon: CheckSquare,
          badge:
            pendingCount > 0
              ? pendingCount
              : undefined,
        },
        {
          href: "/chat",
          label: t.nav.chat,
          icon: MessageSquare,
          badge: undefined,
        },
        {
          href: "/social",
          label: t.nav.social,
          icon: Share2,
          badge: undefined,
        },
      ],
    },

    {
      title: t.nav.groups.compliance,

      items: [
        {
          href: "/guardrails",
          label: t.nav.guardrails,
          icon: ShieldCheck,
          badge: undefined,
        },
        {
          href: "/playbook",
          label: t.nav.playbook,
          icon: BookOpen,
          badge: undefined,
        },
      ],
    },

    {
      title: t.nav.groups.insights,

      items: [
        {
          href: "/reports",
          label: t.nav.reports,
          icon: FileBarChart2,
          badge: undefined,
        },
        {
          href: "/audit",
          label: t.nav.audit,
          icon: ScrollText,
          badge: undefined,
        },
        {
          href: "/architecture",
          label: t.nav.architecture,
          icon: GitBranch,
          badge: undefined,
        },
      ],
    },
  ];


  const isActive = (href: string) =>
    href === "/"
      ? pathname === "/"
      : pathname === href ||
        pathname.startsWith(`${href}/`);


  const getPageTitle = () => {
    if (pathname.startsWith("/dashboard")) {
      return t.nav.dashboard;
    }

    if (pathname.startsWith("/run-demo")) {
      return t.nav.runDemo;
    }

    if (pathname.startsWith("/matches")) {
      return t.nav.matches;
    }

    if (pathname.startsWith("/packages")) {
      return t.pkg.title;
    }

    if (pathname.startsWith("/approvals")) {
      return t.nav.approvals;
    }

    if (pathname.startsWith("/chat")) {
      return t.nav.chat;
    }

    if (pathname.startsWith("/social")) {
      return t.nav.social;
    }

    if (pathname.startsWith("/playbook")) {
      return t.nav.playbook;
    }

    if (pathname.startsWith("/guardrails")) {
      return t.nav.guardrails;
    }

    if (pathname.startsWith("/reports")) {
      return t.nav.reports;
    }

    if (pathname.startsWith("/audit")) {
      return t.nav.audit;
    }

    if (pathname.startsWith("/architecture")) {
      return t.nav.architecture;
    }

    return t.common.brand;
  };


  /* ====================================================
     MARKETING LAYOUT
     ==================================================== */

  if (isMarketing) {
    return (
      <div className="stadium-marketing min-h-screen bg-[var(--canvas)] text-[var(--text)]">

        <MarketingNavbar>

          <div className="mx-auto flex h-20 max-w-[1500px] items-center justify-between gap-4 px-5 sm:px-8">

            <Link href="/">
              <NexusLogo />
            </Link>

            <nav
              aria-label="Marketing navigation"
              className="hidden items-center gap-8 text-sm font-medium text-[var(--text-2)] md:flex"
            >
              <a href="#pipeline">
                {t.nav.pipeline}
              </a>

              <a href="#guardrails">
                {t.nav.guardrails}
              </a>

              <Link href="/architecture">
                {t.nav.architecture}
              </Link>
            </nav>

            <div className="flex items-center gap-2">

              <Button
                variant="ghost"
                size="icon"
                aria-label="Toggle color theme"
                onClick={() =>
                  setTheme(isDark ? "light" : "dark")
                }
              >
                {isDark ? (
                  <Sun className="h-4 w-4" />
                ) : (
                  <Moon className="h-4 w-4" />
                )}
              </Button>

              <Button
                variant="ghost"
                size="sm"
                onClick={toggleLang}
                aria-label="Toggle language"
              >
                <Languages className="h-4 w-4" />

                <span className="text-xs">
                  {lang === "en" ? "AR" : "EN"}
                </span>
              </Button>

              <Link
                href="/dashboard"
                className="stadium-primary-button"
              >
                {t.common.openDashboard}
              </Link>

            </div>

          </div>

        </MarketingNavbar>

        <main>
          <PageTransition>
            {children}
          </PageTransition>
        </main>

        <DemoMatchRunner
          open={demoOpen}
          onOpenChange={setDemoOpen}
        />

        <CommandPalette
          open={cmdOpen}
          onOpenChange={setCmdOpen}
          onRunDemo={() => setDemoOpen(true)}
          onResetDemo={() => void handleResetDemo()}
        />

      </div>
    );
  }


  /* ====================================================
     LEFT SIDEBAR CONTENT
     ==================================================== */

  const renderSidebarLinks = (
    isDrawer = false
  ) => (
    <div className="nexus-sidebar-inner">

      {/* Logo */}

      <div className="nexus-sidebar-header">

        <Link
          href="/"
          onClick={() =>
            isDrawer && setMobileOpen(false)
          }
          className="min-w-0"
        >
          <NexusLogo
            collapsed={collapsed && !isDrawer}
          />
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
            aria-label={
              collapsed
                ? "Expand sidebar"
                : "Collapse sidebar"
            }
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


      {/* Navigation */}

      <nav
        aria-label="Sidebar navigation"
        className="nexus-sidebar-nav"
      >
        {navGroups.map((group) => (
          <div
            key={group.title}
            className="space-y-1.5"
          >
            {(!collapsed || isDrawer) && (
              <div className="nexus-nav-heading">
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
                  aria-current={
                    active ? "page" : undefined
                  }
                  onClick={() =>
                    isDrawer && setMobileOpen(false)
                  }
                  title={
                    collapsed && !isDrawer
                      ? item.label
                      : undefined
                  }
                  className={cn(
                    "stadium-nav-link relative flex items-center gap-3 px-3 text-sm font-medium",
                    collapsed &&
                      !isDrawer &&
                      "justify-center px-0",
                    active
                      ? "text-[var(--text)]"
                      : "text-[var(--text-2)]"
                  )}
                >
                  {active && (
                    <motion.span
                      layoutId={
                        isDrawer
                          ? undefined
                          : "sidebar-active"
                      }
                      transition={
                        prefersReduced
                          ? { duration: 0 }
                          : { duration: 0.2 }
                      }
                      className="nexus-active-indicator"
                    />
                  )}

                  <Icon
                    className={cn(
                      "h-[19px] w-[19px] shrink-0",
                      active
                        ? "text-[var(--stadium-mint)]"
                        : "text-[var(--text-2)]"
                    )}
                  />

                  {(!collapsed || isDrawer) && (
                    <>
                      <span
                        dir={dir}
                        className="flex-1 truncate"
                      >
                        {item.label}
                      </span>

                      {item.badge ? (
                        <span className="nexus-nav-badge">
                          {item.badge}
                        </span>
                      ) : null}
                    </>
                  )}

                </Link>
              );
            })}
          </div>
        ))}
      </nav>


      {/* Workspace Footer */}

      {(!collapsed || isDrawer) && (
        <div className="nexus-sidebar-footer">

          <WarmTooltip
            side="top"
            content={
              isLive
                ? t.common.liveTooltip
                : t.common.demoDataTooltip
            }
            className="w-full"
          >
            <div className="nexus-workspace-status">

              <NexusLogo collapsed />

              <div className="min-w-0 flex-1">

                <div className="truncate text-xs font-semibold">
                  Nexus Football
                </div>

                <div className="mt-1 flex items-center gap-1.5 text-[10px] text-[var(--text-2)]">

                  <span
                    className={cn(
                      "h-1.5 w-1.5 rounded-full",
                      isLive
                        ? "bg-[var(--success)]"
                        : "bg-[var(--accent)]"
                    )}
                  />

                  {isLive
                    ? t.trace.liveBadge
                    : t.trace.demoBadge}

                </div>

              </div>

              <Info className="h-4 w-4 shrink-0 text-[var(--text-3)]" />

            </div>
          </WarmTooltip>

          {!isLive && (
            <HoldButton
              icon={
                <RotateCcw className="h-3.5 w-3.5" />
              }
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


  /* ====================================================
     IMMERSIVE STADIUM WORKSPACE
     ==================================================== */

  return (
    <div
      dir="ltr"
      className="stadium-workspace nexus-workspace"
    >

      {/* Desktop Sidebar — Always Left */}

      <aside
        dir="ltr"
        className={cn(
          "stadium-sidebar nexus-desktop-sidebar hidden lg:block",
          collapsed ? "w-[80px]" : "w-[240px]"
        )}
      >
        {renderSidebarLinks(false)}
      </aside>


      {/* Mobile Sidebar */}

      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">

          <button
            type="button"
            aria-label="Close navigation"
            className="absolute inset-0 bg-black/60 backdrop-blur-sm"
            onClick={() => setMobileOpen(false)}
          />

          <aside
            dir="ltr"
            className="stadium-sidebar nexus-mobile-sidebar"
          >
            {renderSidebarLinks(true)}
          </aside>

        </div>
      )}


      {/* Main Content Column */}

      <div className="stadium-main-column flex min-w-0 flex-1 flex-col">

        {/* Top Bar */}

        <header
          dir="ltr"
          className="stadium-topbar nexus-topbar"
        >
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
                  {lang === "ar"
                    ? "مساحة العمل"
                    : "Workspace"}
                </span>

                <span
                  key={pathname}
                  className="nexus-page-name"
                >
                  {pathname === "/dashboard"
                    ? lang === "ar" ? "الرئيسية" : "Home"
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
                {lang === "en"
                  ? "Search anything..."
                  : t.common.searchOrJump}
              </span>

              <kbd className="nexus-search-shortcut">
                Ctrl K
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
                        : "bg-[var(--accent)]",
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
                aria-label={
                  `Pending approvals: ${pendingCount}`
                }
              >
                <Bell className="h-5 w-5" />

                {pendingCount > 0 && (
                  <span className="nexus-notification-dot" />
                )}
              </Link>

              <Button
                variant="ghost"
                size="sm"
                aria-label="Toggle language"
                onClick={toggleLang}
              >
                <Languages className="h-4 w-4" />

                <span className="font-mono text-xs">
                  {lang === "en" ? "AR" : "EN"}
                </span>
              </Button>

              <Button
                variant="ghost"
                size="icon"
                aria-label="Toggle color theme"
                onClick={() =>
                  setTheme(isDark ? "light" : "dark")
                }
              >
                {isDark ? (
                  <Sun className="h-4 w-4" />
                ) : (
                  <Moon className="h-4 w-4" />
                )}
              </Button>

            </div>

            <div className="nexus-topbar-account">

              {user ? (
                <div className="nexus-profile">

                  <div className="nexus-avatar">
                    {user.name.slice(0, 1).toUpperCase()}
                  </div>

                  <span className="hidden max-w-[100px] truncate text-xs font-medium xl:inline">
                    {user.name}
                  </span>

                  {!isLive && (
                    <Badge
                      variant="outline"
                      className="hidden text-[10px] 2xl:inline-flex"
                    >
                      {t.common.demoData}
                    </Badge>
                  )}

                  <button
                    type="button"
                    onClick={() => void signOut()}
                    aria-label={t.common.signOut}
                    className="text-[var(--text-2)] hover:text-[var(--danger)]"
                  >
                    <LogOut className="h-4 w-4" />
                  </button>

                </div>
              ) : (
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => signInDemo()}
                >
                  <UserCheck className="h-4 w-4" />

                  <span className="hidden sm:inline">
                    {t.common.signIn}
                  </span>
                </Button>
              )}

            </div>

          </div>

        </header>

        {/* Page Content */}

        <main
          dir={dir}
          className="stadium-main nexus-main"
        >
          <PageTransition>
            {children}
          </PageTransition>
        </main>

      </div>


      {/* Global Studio Tools */}

      <AssistantButton />

      <CommandPalette
        open={cmdOpen}
        onOpenChange={setCmdOpen}
        onRunDemo={() => setDemoOpen(true)}
        onResetDemo={() => void handleResetDemo()}
      />

      <DemoMatchRunner
        open={demoOpen}
        onOpenChange={setDemoOpen}
      />

    </div>
  );
}
