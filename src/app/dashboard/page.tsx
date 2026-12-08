
"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";

import Link from "next/link";
import DashboardHoverEffects from "./dashboard-hover-effects";
import {
  motion,
  useReducedMotion,
} from "framer-motion";

import {
  Activity,
  ArrowRight,
  ArrowUpRight,
  CalendarClock,
  CheckCircle2,
  CircleDashed,
  Clock,
  Library,
  RefreshCw,
  Share2,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Swords,
  Trophy,
} from "lucide-react";

import { toast } from "sonner";

import { useI18n } from "@/lib/i18n/context";

import {
  isSupabaseBrowserConfigured,
} from "@/lib/supabase/client";

import {
  getMatchTeams,
} from "@/lib/football/dossier";

import {
  useRealtimeFeed,
} from "@/hooks/use-realtime-feed";

import {
  computeClientDashboard,
  listClientPackagesHydrated,
} from "@/lib/data/demo-persistence";

import type {
  AuditLogRecord,
  HydratedPackage,
} from "@/lib/supabase/types";

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/studio/empty-state";
import { ErrorState } from "@/components/studio/error-state";
import { FeedList } from "@/components/studio/feed-list";
import { StatusBadge } from "@/components/status-badge";

import "./dashboard-enhanced.css";


/* ======================================================
   TYPES — PRESERVE FOOTBALL DATA MODEL
   ====================================================== */

interface DashboardPayload {
  source: "supabase" | "demo";

  kpis: {
    matchesImported: number;
    momentsPlanned: number;
    packagesInReview: number;
    publishedOrSimulatedPosts: number;
    complianceCatches: number;
    rewriteRate: number;
    approvedCount: number;
  };

  prepareDemo: {
    hasImportedMatch: boolean;
    hasStoryGenerated: boolean;
    hasPlaybookIndexed: boolean;
    hasSponsorsSeeded: boolean;
  };

  rejectionsByReason: Array<{
    reason: string;
    count: number;
  }>;

  liveFeed: AuditLogRecord[];
}


type MetricTone =
  | "cyan"
  | "green"
  | "amber"
  | "violet";


/* ======================================================
   ANIMATED SECTION
   ====================================================== */

function AnimatedSection({
  children,
  className = "",
  delay = 0,
}: {
  children: ReactNode;
  className?: string;
  delay?: number;
}) {
  const reducedMotion = useReducedMotion();

  return (
    <motion.div
      className={className}
      initial={
        reducedMotion
          ? false
          : {
              opacity: 0,
              y: 20,
            }
      }
      animate={{
        opacity: 1,
        y: 0,
      }}
      transition={{
        duration: reducedMotion ? 0 : 0.55,
        delay: reducedMotion ? 0 : delay,
        ease: "easeOut",
      }}
    >
      {children}
    </motion.div>
  );
}


/* ======================================================
   CINEMATIC HERO
   ====================================================== */

function DashboardHero({
  arabic,
  data,
}: {
  arabic: boolean;
  data: DashboardPayload | null;
}) {
  const reducedMotion = useReducedMotion();

  return (
    <motion.section
      className="nxd-hero"
      initial={
        reducedMotion
          ? false
          : { opacity: 0, y: 12 }
      }
      animate={{
        opacity: 1,
        y: 0,
      }}
      transition={{
        duration: reducedMotion ? 0 : 0.65,
      }}
    >
      {/* ORIGINAL PROJECT IMAGE */}

      <motion.div
        className="nxd-hero-image nexus-hero-image"
        aria-hidden="true"
        initial={
          reducedMotion
            ? false
            : { scale: 1.06 }
        }
        animate={{ scale: 1 }}
        transition={{
          duration: reducedMotion ? 0 : 1.6,
          ease: "easeOut",
        }}
      />

      <div
        className="nxd-hero-overlay"
        aria-hidden="true"
      />

      <div
        className="nxd-hero-glow"
        aria-hidden="true"
      />

      <div
        className="nxd-hero-shine"
        aria-hidden="true"
      />

      <div
        className="nxd-hero-particles"
        aria-hidden="true"
      >
        {Array.from({ length: 10 }).map((_, index) => (
          <i
            key={index}
            style={{
              left: `${(index * 23 + 11) % 100}%`,
              top: `${(index * 37 + 17) % 100}%`,
              animationDelay: `${index * 0.6}s`,
            }}
          />
        ))}
      </div>


      {/* HERO CONTENT */}

      <div
        className="nxd-hero-content"
        dir={arabic ? "rtl" : "ltr"}
      >

        <motion.div
          className="nxd-hero-eyebrow"
          initial={
            reducedMotion
              ? false
              : { opacity: 0, x: -12 }
          }
          animate={{ opacity: 1, x: 0 }}
          transition={{
            delay: reducedMotion ? 0 : 0.15,
          }}
        >
          <Sparkles size={14} />

          {arabic
            ? "ذكاء يوم المباراة"
            : "MATCHDAY INTELLIGENCE"}

        </motion.div>


        <motion.h1
          className="nxd-hero-title"
          initial={
            reducedMotion
              ? false
              : { opacity: 0, y: 15 }
          }
          animate={{ opacity: 1, y: 0 }}
          transition={{
            duration: reducedMotion ? 0 : 0.65,
            delay: reducedMotion ? 0 : 0.2,
          }}
        >

          <span>
            {arabic ? "يوم المباراة" : "Matchday"}
          </span>

          <span className="nxd-hero-title-accent">
            {arabic
              ? "مركز التحكم"
              : "Command Center"}
          </span>

        </motion.h1>


        <motion.p
          className="nxd-hero-description"
          initial={
            reducedMotion
              ? false
              : { opacity: 0, y: 10 }
          }
          animate={{ opacity: 1, y: 0 }}
          transition={{
            delay: reducedMotion ? 0 : 0.35,
          }}
        >
          {arabic
            ? "أنشئ · تحقق · وافق · انشر محتوى المباريات."
            : "Create · Verify · Approve · Deliver matchday content."}
        </motion.p>


        <motion.div
          className="nxd-hero-actions"
          initial={
            reducedMotion
              ? false
              : { opacity: 0, y: 12 }
          }
          animate={{ opacity: 1, y: 0 }}
          transition={{
            delay: reducedMotion ? 0 : 0.45,
          }}
        >

          <Link
            href="/matchday?tab=story"
            className="nxd-button nxd-button-primary"
          >
            <Sparkles size={18} />

            <span>
              {arabic
                ? "إنشاء قصة المباراة"
                : "Generate Match Story"}
            </span>

            <ArrowRight
              size={16}
              className="nxd-button-arrow"
            />
          </Link>


          <Link
            href="/matchday?tab=library"
            className="nxd-button nxd-button-secondary"
          >
            <Library size={17} />

            {arabic
              ? "مكتبة المباريات"
              : "Match Library"}
          </Link>

        </motion.div>


        {/* ACTUAL WORKSPACE STATE */}

        <div className="nxd-hero-status">

          <span className="nxd-source">

            <i
              className={
                data?.source === "supabase"
                  ? "nxd-status-dot nxd-status-live"
                  : "nxd-status-dot"
              }
            />

            {!data
              ? arabic
                ? "غير محدد"
                : "Unavailable"
              : data.source === "supabase"
                ? "Supabase"
                : "Local store"}

          </span>

          <span className="nxd-status-divider" />

          <span>
            {arabic ? "قيد المراجعة" : "In review"}:

            <strong>
              {data?.kpis.packagesInReview ?? "—"}
            </strong>
          </span>

          <span className="nxd-status-divider" />

          <span>
            {arabic ? "تم الاعتماد" : "Approved"}:

            <strong>
              {data?.kpis.approvedCount ?? "—"}
            </strong>
          </span>

        </div>

      </div>


      <div className="nxd-hero-brand">

        <span>NEXUS STUDIO</span>

        <small>FOOTBALL INTELLIGENCE</small>

      </div>

    </motion.section>
  );
}


/* ======================================================
   ANIMATED METRIC CARD
   ====================================================== */

function MetricCard({
  href,
  icon,
  label,
  value,
  tone = "cyan",
  index = 0,
}: {
  href: string;
  icon: ReactNode;
  label: string;
  value: string | number;
  tone?: MetricTone;
  index?: number;
}) {
  const reducedMotion = useReducedMotion();

  return (
    <motion.div
      className="nxd-metric-wrapper"
      initial={
        reducedMotion
          ? false
          : {
              opacity: 0,
              y: 18,
              scale: 0.97,
            }
      }
      animate={{
        opacity: 1,
        y: 0,
        scale: 1,
      }}
      transition={{
        duration: reducedMotion ? 0 : 0.4,
        delay: reducedMotion ? 0 : index * 0.07,
      }}
      whileHover={
        reducedMotion
          ? undefined
          : { y: -4 }
      }
    >

      <Link
        href={href}
        className={`nxd-metric nxd-tone-${tone}`}
      >

        <div className="nxd-metric-main">

          <div className="nxd-metric-icon">
            {icon}
          </div>

          <div className="nxd-metric-text">

            <span className="nxd-metric-label">
              {label}
            </span>

            <motion.strong
              key={String(value)}
              className="nxd-metric-value"
              initial={
                reducedMotion
                  ? false
                  : {
                      opacity: 0,
                      y: 7,
                    }
              }
              animate={{
                opacity: 1,
                y: 0,
              }}
              transition={{
                duration: reducedMotion ? 0 : 0.35,
              }}
            >
              {value}
            </motion.strong>

          </div>

        </div>

        <ArrowUpRight
          size={15}
          className="nxd-metric-arrow"
        />

        <div
          className="nxd-metric-line"
          aria-hidden="true"
        />

      </Link>

    </motion.div>
  );
}


/* ======================================================
   LATEST MATCH SCOREBOARD
   ====================================================== */

function LatestMatchCard({
  item,
  arabic,
}: {
  item?: HydratedPackage;
  arabic: boolean;
}) {
  const reducedMotion = useReducedMotion();

  if (!item) {
    return (
      <section className="nxd-panel nxd-match-empty">

        <div className="nxd-empty-icon">
          <Trophy size={24} />
        </div>

        <div className="nxd-empty-copy">

          <h3>
            {arabic
              ? "لا توجد حزم مباريات بعد"
              : "No match packages yet"}
          </h3>

          <p>
            {arabic
              ? "استورد مباراة وأنشئ قصة المحتوى للبدء."
              : "Import a match and generate its story to get started."}
          </p>

        </div>

        <Link
          href="/matchday?tab=library"
          className="nxd-button nxd-button-primary"
        >
          <Library size={16} />

          {arabic
            ? "استيراد مباراة"
            : "Import Match"}
        </Link>

      </section>
    );
  }

  const payload = item.match.payload;

  const { home, away } = getMatchTeams(payload);

  const rawHome = Array.isArray(payload.teams)
    ? payload.teams.find(
        (team) => team.name === home.name
      )
    : payload.teams?.home;

  const rawAway = Array.isArray(payload.teams)
    ? payload.teams.find(
        (team) => team.name === away.name
      )
    : payload.teams?.away;

  const homeScore =
    payload.score?.ft?.home ??
    rawHome?.score ??
    "—";

  const awayScore =
    payload.score?.ft?.away ??
    rawAway?.score ??
    "—";

  return (
    <section className="nxd-panel nxd-scoreboard">

      <div className="nxd-scoreboard-header">

        <div>

          <div className="nxd-panel-eyebrow">

            <Trophy size={14} />

            {arabic
              ? "أحدث مباراة مرتبطة بالمحتوى"
              : "LATEST PACKAGE MATCH"}

          </div>

          <h3>
            {[
              payload.league,
              payload.round ?? payload.format,
            ]
              .filter(Boolean)
              .join(" · ")}
          </h3>

        </div>

        <StatusBadge status={item.pkg.status} />

      </div>


      <div
        className="nxd-scoreboard-teams"
        dir="ltr"
      >

        {/* HOME */}

        <div className="nxd-team">

          <motion.div
            className="nxd-team-crest nxd-team-home"
            whileHover={
              reducedMotion
                ? undefined
                : {
                    scale: 1.08,
                    rotate: -4,
                  }
            }
          >
            {rawHome?.tag ||
              home.name.slice(0, 3).toUpperCase()}
          </motion.div>

          <span>{home.name}</span>

        </div>


        {/* ACTUAL SCORE */}

        <div className="nxd-score-center">

          <motion.div
            key={`${item.match.id}-${homeScore}-${awayScore}`}
            className="nxd-score-digits"
            initial={
              reducedMotion
                ? false
                : {
                    scale: 0.8,
                    opacity: 0,
                  }
            }
            animate={{
              scale: 1,
              opacity: 1,
            }}
            transition={{
              duration: reducedMotion ? 0 : 0.5,
            }}
          >

            <span>{homeScore}</span>

            <i>:</i>

            <span>{awayScore}</span>

          </motion.div>

          <small>
            {arabic
              ? "نتيجة المباراة"
              : "MATCH RESULT"}
          </small>

        </div>


        {/* AWAY */}

        <div className="nxd-team">

          <motion.div
            className="nxd-team-crest nxd-team-away"
            whileHover={
              reducedMotion
                ? undefined
                : {
                    scale: 1.08,
                    rotate: 4,
                  }
            }
          >
            {rawAway?.tag ||
              away.name.slice(0, 3).toUpperCase()}
          </motion.div>

          <span>{away.name}</span>

        </div>

      </div>


      <div className="nxd-scoreboard-footer">

        <div className="nxd-scoreboard-facts">

          <span>
            MVP:

            <strong>
              {payload.mvp?.player ?? "—"}
            </strong>
          </span>

          {payload.mvp?.rating != null && (
            <span>
              {arabic ? "التقييم" : "Rating"}:

              <strong>
                {payload.mvp.rating}
              </strong>
            </span>
          )}

          <span>
            {arabic ? "الراعي" : "Sponsor"}:

            <strong>
              {payload.sponsor ?? "—"}
            </strong>
          </span>

        </div>

        <Link
          href={`/matches/${encodeURIComponent(item.match.id)}`}
          className="nxd-text-link"
        >
          {arabic
            ? "تفاصيل المباراة"
            : "Match Details"}

          <ArrowUpRight size={15} />
        </Link>

      </div>

    </section>
  );
}


/* ======================================================
   MAIN DASHBOARD
   ====================================================== */

export default function DashboardPage() {

  const { t, lang } = useI18n();

  const arabic = lang === "ar";

  const reducedMotion = useReducedMotion();

  const [data, setData] =
    useState<DashboardPayload | null>(null);

  const [packages, setPackages] =
    useState<HydratedPackage[]>([]);

  const [loading, setLoading] = useState(true);

  const [errorMsg, setErrorMsg] =
    useState<string | null>(null);


  /* ====================================================
     ORIGINAL FUNCTIONALITY — DATA LOADING
     ==================================================== */

  const loadDashboard = useCallback(async () => {

    setErrorMsg(null);

    try {

      if (!isSupabaseBrowserConfigured()) {

        setData(computeClientDashboard());

        setPackages(
          listClientPackagesHydrated().slice(0, 6)
        );

        setLoading(false);

        return;
      }


      const [dRes, pRes] = await Promise.all([

        fetch("/api/dashboard", {
          cache: "no-store",
        }),

        fetch("/api/packages", {
          cache: "no-store",
        }),

      ]);


      if (!dRes.ok) {
        throw new Error("Failed to load dashboard");
      }


      const dJson = await dRes.json();

      setData(dJson);


      if (pRes.ok) {

        const pJson = await pRes.json();

        setPackages(
          (pJson.items ?? []).slice(0, 6)
        );

      }

    } catch (err) {

      const msg =
        err instanceof Error
          ? err.message
          : "Failed to load dashboard";

      setErrorMsg(msg);

      toast.error(msg);

    } finally {

      setLoading(false);

    }

  }, []);


  useEffect(() => {

    void loadDashboard();

  }, [loadDashboard]);


  /* ORIGINAL REALTIME INTEGRATION */

  useRealtimeFeed(loadDashboard);


  /* ====================================================
     LATEST PACKAGE
     ==================================================== */

  const latestPackage = useMemo(() => {

    return [...packages].sort(
      (a, b) =>
        new Date(b.pkg.created_at).getTime() -
        new Date(a.pkg.created_at).getTime()
    )[0];

  }, [packages]);


  /* ====================================================
     ORIGINAL PREPARE DEMO CHECKLIST
     ==================================================== */

  const checklist = data
    ? [
        {
          done: data.prepareDemo.hasImportedMatch,
          label: t.dashboard.prepareDemo.importedMatch,
          href: "/matchday?tab=library",
        },

        {
          done: data.prepareDemo.hasStoryGenerated,
          label: t.dashboard.prepareDemo.storyGenerated,
          href: "/matchday?tab=story",
        },

        {
          done: data.prepareDemo.hasPlaybookIndexed,
          label: t.dashboard.prepareDemo.playbookIndexed,
          href: "/playbook",
        },

        {
          done: data.prepareDemo.hasSponsorsSeeded,
          label: t.dashboard.prepareDemo.sponsorsSeeded,
          href: "/playbook",
        },
      ]
    : [];


  const completedSteps = checklist.filter(
    (item) => item.done
  ).length;


  /* ====================================================
     RENDER
     ==================================================== */

  return (
    <div className="nxd-dashboard">

      <DashboardHoverEffects />
      <DashboardHero
        arabic={arabic}
        data={data}
      />


      {errorMsg ? (

        <ErrorState
          message={errorMsg}
          onRetry={loadDashboard}
          retryLabel={t.common.retry}
        />

      ) : loading || !data ? (

        <div className="nxd-loading">

          <div className="nxd-kpi-grid">

            {Array.from({ length: 6 }).map(
              (_, index) => (
                <Skeleton
                  key={index}
                  className="h-28 w-full rounded-2xl"
                />
              )
            )}

          </div>

          <Skeleton className="h-52 w-full rounded-2xl" />

          <Skeleton className="h-72 w-full rounded-2xl" />

        </div>

      ) : (

        <>

          {/* ==========================================
              WORKSPACE OVERVIEW
              ========================================== */}

          <AnimatedSection
            className="nxd-section-heading"
            delay={0.1}
          >

            <div>

              <span className="nxd-panel-eyebrow">

                <Activity size={13} />

                {arabic
                  ? "أداء النظام"
                  : "WORKSPACE OVERVIEW"}

              </span>

              <h2>
                {arabic
                  ? "نظرة عامة"
                  : "Matchday Overview"}
              </h2>

            </div>

            <Button
              variant="ghost"
              size="sm"
              onClick={() => void loadDashboard()}
            >
              <RefreshCw className="h-4 w-4" />

              {arabic ? "تحديث" : "Refresh"}
            </Button>

          </AnimatedSection>


          {/* ==========================================
              SIX ORIGINAL FOOTBALL KPIs
              ========================================== */}

          <section className="nxd-kpi-grid">

            <MetricCard
              index={0}
              href="/matchday?tab=library"
              icon={<Swords size={21} />}
              label={t.dashboard.kpis.matchesImported}
              value={data.kpis.matchesImported}
              tone="cyan"
            />

            <MetricCard
              index={1}
              href="/matchday?tab=story"
              icon={<CalendarClock size={21} />}
              label={t.dashboard.kpis.momentsPlanned}
              value={data.kpis.momentsPlanned}
              tone="violet"
            />

            <MetricCard
              index={2}
              href="/approvals"
              icon={<Clock size={21} />}
              label={t.dashboard.kpis.packagesInReview}
              value={data.kpis.packagesInReview}
              tone="amber"
            />

            <MetricCard
              index={3}
              href="/social"
              icon={<Share2 size={21} />}
              label={t.dashboard.kpis.publishedOrSimulated}
              value={data.kpis.publishedOrSimulatedPosts}
              tone="green"
            />

            <MetricCard
              index={4}
              href="/approvals"
              icon={<ShieldAlert size={21} />}
              label={t.dashboard.kpis.complianceCatches}
              value={data.kpis.complianceCatches}
              tone="amber"
            />

            <MetricCard
              index={5}
              href="/approvals"
              icon={<RefreshCw size={21} />}
              label={t.dashboard.kpis.rewriteRate}
              value={`${data.kpis.rewriteRate}%`}
              tone="cyan"
            />

          </section>


          {/* ==========================================
              LATEST MATCH
              ========================================== */}

          <AnimatedSection delay={0.15}>

            <LatestMatchCard
              item={latestPackage}
              arabic={arabic}
            />

          </AnimatedSection>


          {/* ==========================================
              OPERATIONS
              ========================================== */}

          <AnimatedSection
            className="nxd-section-heading"
            delay={0.2}
          >

            <div>

              <span className="nxd-panel-eyebrow">

                <ShieldCheck size={13} />

                {arabic
                  ? "إدارة المحتوى"
                  : "CONTENT OPERATIONS"}

              </span>

              <h2>
                {arabic
                  ? "مركز العمليات"
                  : "Operations Center"}
              </h2>

            </div>

            <Link
              href="/approvals"
              className="nxd-text-link"
            >
              {arabic
                ? "مركز المراجعة"
                : "Review Studio"}

              <ArrowRight size={15} />
            </Link>

          </AnimatedSection>


          <div className="nxd-operations-grid">

            {/* ========================================
                RECENT PACKAGES
                ======================================== */}

            <AnimatedSection
              className="nxd-operations-main"
              delay={0.25}
            >

              <Card className="nxd-panel nxd-recent-card">

                <CardHeader className="nxd-card-header">

                  <div>

                    <CardTitle className="nxd-card-title">
                      {t.dashboard.recentPackages}
                    </CardTitle>

                    <CardDescription>
                      {t.dashboard.recentPackagesSub}
                    </CardDescription>

                  </div>

                  <Link
                    href="/approvals"
                    className="nxd-text-link"
                  >
                    {t.dashboard.viewAll}

                    <ArrowUpRight size={14} />
                  </Link>

                </CardHeader>


                <CardContent className="nxd-card-content">

                  {packages.length === 0 ? (

                    <EmptyState
                      icon={<Swords className="h-5 w-5" />}
                      message={t.common.empty}
                      action={
                        <Link
                          href="/matchday?tab=library"
                          className="nxd-button nxd-button-primary"
                        >
                          <Library size={15} />

                          {t.nav.library}
                        </Link>
                      }
                    />

                  ) : (

                    <div className="nxd-package-list">

                      {packages.map((item, index) => {

                        const { home, away } =
                          getMatchTeams(item.match.payload);

                        return (

                          <motion.div
                            key={item.pkg.id}
                            initial={
                              reducedMotion
                                ? false
                                : {
                                    opacity: 0,
                                    x: -8,
                                  }
                            }
                            animate={{
                              opacity: 1,
                              x: 0,
                            }}
                            transition={{
                              delay: reducedMotion
                                ? 0
                                : index * 0.06,
                            }}
                          >

                            <Link
                              href={`/packages/${item.pkg.id}`}
                              className="nxd-package-row"
                            >

                              <div className="nxd-package-icon">

                                <Sparkles size={17} />

                              </div>


                              <div className="nxd-package-copy">

                                <strong>
                                  {item.moment?.title ??
                                    item.match.external_id}
                                </strong>

                                <span>
                                  {home.name} vs {away.name}
                                </span>

                                <small>
                                  {item.match.external_id}
                                </small>

                              </div>


                              <StatusBadge
                                status={item.pkg.status}
                              />

                              <ArrowUpRight
                                size={15}
                                className="nxd-package-arrow"
                              />

                            </Link>

                          </motion.div>

                        );

                      })}

                    </div>

                  )}

                </CardContent>

              </Card>

            </AnimatedSection>


            {/* ========================================
                PREPARE DEMO
                ======================================== */}

            <AnimatedSection
              className="nxd-operations-side"
              delay={0.32}
            >

              <Card className="nxd-panel nxd-checklist-card">

                <CardHeader>

                  <div className="nxd-checklist-heading">

                    <div>

                      <CardTitle className="nxd-card-title">

                        {t.dashboard.prepareDemo.title}

                      </CardTitle>

                      <CardDescription>

                        {t.dashboard.prepareDemo.subtitle}

                      </CardDescription>

                    </div>

                    <div className="nxd-progress-number">

                      {completedSteps}

                      <span>/{checklist.length}</span>

                    </div>

                  </div>

                </CardHeader>


                <CardContent className="nxd-card-content">

                  <div className="nxd-progress-track">

                    <motion.div
                      initial={
                        reducedMotion
                          ? false
                          : { width: 0 }
                      }
                      animate={{
                        width: `${
                          checklist.length
                            ? (completedSteps /
                                checklist.length) *
                              100
                            : 0
                        }%`,
                      }}
                      transition={{
                        duration: reducedMotion ? 0 : 0.8,
                        ease: "easeOut",
                      }}
                    />

                  </div>


                  <div className="nxd-checklist">

                    {checklist.map((item, index) => (

                      <motion.div
                        key={item.label}
                        initial={
                          reducedMotion
                            ? false
                            : {
                                opacity: 0,
                                y: 7,
                              }
                        }
                        animate={{
                          opacity: 1,
                          y: 0,
                        }}
                        transition={{
                          delay: reducedMotion
                            ? 0
                            : index * 0.08,
                        }}
                      >

                        <Link
                          href={item.href}
                          className="nxd-checklist-item"
                          data-done={item.done}
                        >

                          {item.done ? (

                            <CheckCircle2 size={18} />

                          ) : (

                            <CircleDashed size={18} />

                          )}


                          <span>
                            {item.label}
                          </span>


                          <small>

                            {item.done
                              ? t.dashboard.prepareDemo.ready
                              : t.dashboard.prepareDemo.needed}

                          </small>

                        </Link>

                      </motion.div>

                    ))}

                  </div>

                </CardContent>

              </Card>

            </AnimatedSection>

          </div>


          {/* ==========================================
              ORIGINAL AUDIT + OUTBOX LIVE FEED
              ========================================== */}

          <AnimatedSection
            className="nxd-live-feed"
            delay={0.4}
          >

            <FeedList
              items={data.liveFeed}
              title={t.dashboard.liveFeed}
              footerLabel={t.dashboard.auditFooter}
              viewAllHref=""
              viewAllLabel={t.dashboard.viewAll}
              emptyMessage={t.common.empty}
            />

          </AnimatedSection>

        </>

      )}

    </div>
  );
}
