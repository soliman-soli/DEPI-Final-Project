"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion, useReducedMotion } from "framer-motion";

import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import {
  Clock,
  RefreshCw,
  ScrollText,
  ShieldAlert,
  ShieldCheck,
  Swords,
  X,
  Sparkles,
  Trophy,
  Layers,
  ExternalLink,
} from "lucide-react";

import { toast } from "sonner";

import { useI18n } from "@/lib/i18n/context";
import { isSupabaseBrowserConfigured } from "@/lib/supabase/client";
import { useRealtimeFeed } from "@/hooks/use-realtime-feed";

import {
  computeClientDashboard,
  getClientDemoStore,
  getOnboardingState,
  listClientPackagesHydrated,
  updateOnboardingState,
  type OnboardingState,
} from "@/lib/data/demo-persistence";

import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

import { PageHeader } from "@/components/studio/page-header";
import { KpiCard } from "@/components/studio/kpi-card";
import { FeedList } from "@/components/studio/feed-list";
import { ErrorState } from "@/components/studio/error-state";
import { EmptyState } from "@/components/studio/empty-state";
import { StatusPill } from "@/components/status-badge";
import { SpringCheck } from "@/components/react-bits/spring-check";
import { SegmentedControl } from "@/components/react-bits/segmented-control";

import {
  TacticalSnapshot,
} from "@/components/studio/tactical-network/tactical-snapshot";

import type {
  AuditLogRecord,
  HydratedPackage,
} from "@/lib/supabase/types";


/* ======================================================
   TYPES
   ====================================================== */

interface DashboardPayload {
  source: "supabase" | "demo";

  kpis: {
    matchesProcessed: number;
    avgApprovalMinutes: number;
    approvedCount: number;
    rejectedCount: number;
    complianceCatches: number;
    rewriteRate: number;
  };

  postsPerWeek: Array<{
    week: string;
    approved: number;
    flagged: number;
  }>;

  rejectionsByReason: Array<{
    reason: string;
    count: number;
  }>;

  liveFeed: AuditLogRecord[];
}

type PackageFilter = "all" | "review" | "published";


/* ======================================================
   UTILITIES
   ====================================================== */

function formatRelativeTime(iso: string): string {
  const diffMin = Math.max(
    1,
    Math.round((Date.now() - new Date(iso).getTime()) / 60000)
  );

  if (diffMin < 60) return `${diffMin}m ago`;

  const diffHr = Math.round(diffMin / 60);

  if (diffHr < 24) return `${diffHr}h ago`;

  return `${Math.round(diffHr / 24)}d ago`;
}

const BAR_COLORS = [
  "bg-[var(--accent)]",
  "bg-[var(--chart-2)]",
  "bg-[var(--warning)]",
  "bg-[var(--danger)]",
];


/* ======================================================
   HERO
   ====================================================== */

function DashboardHero({ arabic }: { arabic: boolean }) {
  return (
    <section className="nexus-dashboard-hero">

      <div className="nexus-hero-image" aria-hidden="true" />
      <div className="nexus-hero-overlay" aria-hidden="true" />

      <div className="nexus-hero-content">

        <h1 className="nexus-hero-heading">
          <span>
            {arabic ? "يوم المباراة" : "Matchday"}
          </span>

          <span className="nexus-hero-accent">
            {arabic ? "مركز التحكم" : "Command Center"}
          </span>
        </h1>

        <p className="nexus-hero-subtitle">
          {arabic
            ? "أنشئ · تحقق · وافق · انشر محتوى المباريات."
            : "Create · Verify · Approve · Deliver matchday content."}
        </p>

        <div className="nexus-hero-actions">
          <Link href="/run-demo"
            className="stadium-primary-button"
          >
            <Sparkles className="h-5 w-5" />

            <span>
              {arabic
                ? "إنشاء محتوى المباراة"
                : "Generate Matchday Content"}
            </span>
          </Link>
        </div>

      </div>

    </section>
  );
}


/* ======================================================
   PREMIUM MATCH SCOREBOARD
   ====================================================== */

function LatestMatch({
  item,
  arabic,
}: {
  item?: HydratedPackage;
  arabic: boolean;
}) {
  const reducedMotion = useReducedMotion();

  if (!item) {
    return (
      <section className="nexus-match-banner">

        <div className="nexus-match-empty">

          <Trophy className="h-7 w-7 text-[var(--stadium-glow)]" />

          <div>
            <h2 className="font-semibold">
              {arabic ? "لا توجد مباريات" : "No matches available"}
            </h2>

            <p className="mt-1 text-sm text-[var(--text-2)]">
              {arabic
                ? "قم بتشغيل مباراة تجريبية للبدء."
                : "Run a demo match to get started."}
            </p>
          </div>

          <Link href="/run-demo"
            className="stadium-primary-button"
          >
            {arabic ? "تشغيل تجربة" : "Run Demo"}
          </Link>

        </div>

      </section>
    );
  }

  const payload = item.match.payload;
  const { home, away } = payload.teams;

  return (
    <section className="nexus-match-banner nexus-scoreboard-v2">

      <div className="nexus-match-background" aria-hidden="true" />

      <div className="nexus-match-meta">

        <span className="nexus-match-tag">
          {arabic ? "آخر مباراة" : "LATEST MATCH"}
        </span>

        <span className="text-xs text-[var(--text-2)]">
          {payload.league} · {payload.format}
        </span>

        <span className="font-mono text-xs text-[var(--text-3)]">
          {item.match.external_id}
        </span>

        <div className="ms-auto">
          <StatusPill status={item.pkg.status} />
        </div>

      </div>

      <div className="nexus-match-teams" dir="ltr">

        {/* HOME TEAM */}

        <div className="nexus-team">

          <motion.div
            className="nexus-team-crest nexus-team-home nexus-team-tag"
            whileHover={reducedMotion ? undefined : { scale: 1.08 }}
          >
            {home.tag}
          </motion.div>

          <span className="nexus-team-name">
            {home.name}
          </span>

        </div>

        <span className="nexus-match-divider" aria-hidden="true" />

        {/* ACTUAL MATCH SCORE */}

        <motion.div
          key={`${item.match.id}-${home.score}-${away.score}`}
          className="nexus-final-score"
          initial={
            reducedMotion ? false : { opacity: 0, y: 8, scale: 0.96 }
          }
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{
            duration: reducedMotion ? 0 : 0.7,
            ease: "easeOut",
          }}
        >
          <div className="nexus-score-digits">
            <span>{home.score}</span>
            <span className="nexus-score-separator">:</span>
            <span>{away.score}</span>
          </div>

          <span className="nexus-score-caption">
            {arabic ? "نتيجة المباراة" : "MATCH RESULT"}
          </span>
        </motion.div>

        <span className="nexus-match-divider" aria-hidden="true" />

        {/* AWAY TEAM */}

        <div className="nexus-team">

          <motion.div
            className="nexus-team-crest nexus-team-away nexus-team-tag"
            whileHover={reducedMotion ? undefined : { scale: 1.08 }}
          >
            {away.tag}
          </motion.div>

          <span className="nexus-team-name">
            {away.name}
          </span>

        </div>

      </div>

      <div className="nexus-match-footer">

        <div className="flex flex-wrap items-center gap-4">

          <span className="inline-flex items-center gap-2 text-xs text-[var(--text-2)]">
            <Trophy size={14} className="text-[#65DDA1]" />
            MVP: {payload.mvp.player}
          </span>

          <span className="text-xs text-[var(--text-2)]">
            KDA {payload.mvp.kda}
          </span>

          <span className="text-xs text-[var(--text-2)]">
            {arabic ? "الراعي:" : "Sponsor:"} {payload.sponsor}
          </span>

        </div>

        <Link
          href={`/matches/${encodeURIComponent(item.match.id)}`}
          className="nexus-text-link"
        >
          {arabic ? "تفاصيل المباراة" : "Match details"}
          <ExternalLink className="h-3.5 w-3.5" />
        </Link>

      </div>

    </section>
  );
}


/* ======================================================
   ANIMATED OVERVIEW CARDS
   ====================================================== */

function OverviewStat({
  label,
  value,
  icon,
  color,
  href,
}: {
  label: string;
  value: string | number;
  icon: ReactNode;
  color: "cyan" | "green" | "gold" | "purple";
  href: string;
}) {
  const reducedMotion = useReducedMotion();

  return (
    <Link href={href} className="nexus-overview-card">

      <div className={`nexus-stat-icon nexus-stat-${color}`}>
        {icon}
      </div>

      <div className="min-w-0">

        <motion.div
          key={String(value)}
          className="nexus-overview-value"
          initial={reducedMotion ? false : { opacity: 0, y: 5 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: reducedMotion ? 0 : 0.4 }}
        >
          {value}
        </motion.div>

        <div className="nexus-overview-label">
          {label}
        </div>

      </div>

    </Link>
  );
}


/* ======================================================
   MAIN DASHBOARD
   ====================================================== */

export default function DashboardPage() {
  const router = useRouter();
  const { t, lang } = useI18n();

  const arabic = lang === "ar";

  const [data, setData] = useState<DashboardPayload | null>(null);
  const [packages, setPackages] = useState<HydratedPackage[]>([]);
  const [pkgFilter, setPkgFilter] = useState<PackageFilter>("all");
  const [unapprovedLeaks, setUnapprovedLeaks] = useState(0);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [onboarding, setOnboarding] = useState<OnboardingState>({
    dismissed: false,
    demoMatch: false,
    approved: false,
    auditVisited: false,
  });


  /* ====================================================
     DATA LOADING
     ==================================================== */

  const loadData = useCallback(async () => {
    setErrorMsg(null);

    try {
      setOnboarding(getOnboardingState());

      if (!isSupabaseBrowserConfigured()) {
        const dash = computeClientDashboard();
        const pkgs = listClientPackagesHydrated();
        const store = getClientDemoStore();

        const leaks = store.publishLogs.filter(
          (log) =>
            !store.approvals.some(
              (approval) =>
                approval.package_id === log.package_id &&
                approval.decision === "approved" &&
                approval.reviewer_name.trim().length > 0
            )
        ).length;

        setData(dash);
        setPackages(pkgs);
        setUnapprovedLeaks(leaks);
        setLoading(false);

        return;
      }

      const [dashRes, appRes] = await Promise.all([
        fetch("/api/dashboard", { cache: "no-store" }),
        fetch("/api/approvals", { cache: "no-store" }),
      ]);

      if (!dashRes.ok) {
        throw new Error("Failed to load dashboard metrics");
      }

      if (!appRes.ok) {
        throw new Error("Failed to load approval records");
      }

      const dashJson = (await dashRes.json()) as DashboardPayload;

      const appJson = (await appRes.json()) as {
        items?: HydratedPackage[];
      };

      const items = appJson.items ?? [];

      const leaks = items.filter(
        (item) =>
          item.publishLogs.length > 0 &&
          !item.approvals.some(
            (approval) =>
              approval.decision === "approved" &&
              approval.reviewer_name.trim().length > 0
          )
      ).length;

      setData(dashJson);
      setPackages(items);
      setUnapprovedLeaks(leaks);

    } catch (err) {
      const msg = err instanceof Error
        ? err.message
        : "Dashboard load error";

      setErrorMsg(msg);
      toast.error(msg);

    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  useRealtimeFeed(loadData);


  /* ====================================================
     ONBOARDING
     ==================================================== */

  const dismissOnboarding = () => {
    setOnboarding(
      updateOnboardingState({ dismissed: true })
    );
  };


  /* ====================================================
     DERIVED STATISTICS
     ==================================================== */

  const derivedStats = useMemo(() => {
    const publishedCount = packages.filter(
      (item) => item.pkg.status === "published"
    ).length;

    const reviewCount = packages.filter(
      (item) =>
        item.pkg.status === "in_review" ||
        item.pkg.status === "changes_requested"
    ).length;

    const withCompliance = packages.filter(
      (item) => item.compliance !== null
    );

    const passedCompliance = withCompliance.filter(
      (item) => item.compliance?.passed
    ).length;

    const passRate = withCompliance.length > 0
      ? Math.round((passedCompliance / withCompliance.length) * 100)
      : null;

    const totalReasons = (data?.rejectionsByReason ?? []).reduce(
      (acc, item) => acc + item.count,
      0
    );

    return {
      publishedCount,
      reviewCount,
      passRate,
      totalReasons,
    };
  }, [packages, data]);


  const sortedPackages = useMemo(
    () => [...packages].sort(
      (a, b) =>
        new Date(b.pkg.created_at).getTime() -
        new Date(a.pkg.created_at).getTime()
    ),
    [packages]
  );

  const latestPackage = sortedPackages[0];

  const filteredPackages = useMemo(() => {
    return sortedPackages
      .filter((item) => {
        if (pkgFilter === "published") {
          return item.pkg.status === "published";
        }

        if (pkgFilter === "review") {
          return (
            item.pkg.status === "in_review" ||
            item.pkg.status === "changes_requested"
          );
        }

        return true;
      })
      .slice(0, 5);
  }, [sortedPackages, pkgFilter]);


  /* ====================================================
     LOADING & ERROR
     ==================================================== */

  if (loading) {
    return (
      <div className="nexus-dashboard space-y-5">

        <Skeleton className="h-[500px] w-full rounded-2xl" />
        <Skeleton className="h-40 w-full rounded-2xl" />

        <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
          {Array.from({ length: 4 }).map((_, index) => (
            <Skeleton
              key={index}
              className="h-24 w-full rounded-xl"
            />
          ))}
        </div>

      </div>
    );
  }

  if (errorMsg || !data) {
    return (
      <div className="nexus-dashboard space-y-6">

        <DashboardHero arabic={arabic} />

        <PageHeader
          title={t.dashboard.title}
          subtitle={t.dashboard.subtitle}
        />

        <ErrorState
          message={errorMsg ?? "Unable to load dashboard metrics."}
          onRetry={() => void loadData()}
          retryLabel={t.common.retry}
        />

      </div>
    );
  }

  const maxReasonCount = Math.max(
    1,
    ...data.rejectionsByReason.map((item) => item.count)
  );


  /* ====================================================
     DASHBOARD RENDER
     ==================================================== */

  return (
    <div className="nexus-dashboard">

      {/* HERO */}

      <DashboardHero arabic={arabic} />

      {/* LATEST MATCH */}



      {/* OVERVIEW CARDS */}

      <section className="nexus-overview-grid">

        <OverviewStat
          label={arabic ? "حزم المحتوى" : "Content Packages"}
          value={packages.length}
          icon={<Layers className="h-6 w-6" />}
          color="cyan"
          href="/matches"
        />

        <OverviewStat
          label={arabic ? "نسبة الامتثال" : "Compliance"}
          value={
            derivedStats.passRate !== null
              ? `${derivedStats.passRate}%`
              : "—"
          }
          icon={<ShieldCheck className="h-6 w-6" />}
          color="green"
          href="/guardrails"
        />

        <OverviewStat
          label={arabic ? "بانتظار المراجعة" : "Pending Review"}
          value={derivedStats.reviewCount}
          icon={<Clock className="h-6 w-6" />}
          color="gold"
          href="/approvals"
        />

        <OverviewStat
          label={arabic ? "تم النشر" : "Published Packages"}
          value={derivedStats.publishedCount}
          icon={<ScrollText className="h-6 w-6" />}
          color="purple"
          href="/reports"
        />

      </section>

      <LatestMatch
        item={latestPackage}
        arabic={arabic}
      />

      {/* TACTICAL NETWORK SNAPSHOT */}

      <TacticalSnapshot
        key={latestPackage?.pkg.id ?? "empty"}
        item={latestPackage}
        arabic={arabic}
      />

      {/* OPERATIONS */}

      <div className="nexus-dashboard-details">

        <div className="flex flex-wrap items-center justify-between gap-3">

          <div>
            <h2 className="text-xl font-semibold text-[var(--text)]">
              {arabic ? "نظرة عامة على العمليات" : "Operations Overview"}
            </h2>

            <p className="mt-1 text-sm text-[var(--text-2)]">
              {arabic
                ? "متابعة أداء النظام والامتثال والموافقات."
                : "Manage recent content and review your matchday activity."}
            </p>
          </div>

          <Button asChild variant="secondary" size="sm">
            <Link href="/audit">
              <ScrollText className="h-4 w-4" />
              {t.dashboard.inspectTrace}
            </Link>
          </Button>

        </div>

        {/* ONBOARDING */}

        {!onboarding.dismissed && (
          <Card className="stadium-glass-card p-4 sm:p-5">

            <div className="flex items-start justify-between gap-3">

              <div>
                <h2 className="text-sm font-semibold text-[var(--text)]">
                  {t.dashboard.onboarding.title}
                </h2>

                <p className="mt-1 text-xs text-[var(--text-2)]">
                  {t.dashboard.onboarding.subtitle}
                </p>
              </div>

              <Button
                variant="ghost"
                size="icon"
                onClick={dismissOnboarding}
                aria-label={t.dashboard.onboarding.dismiss}
              >
                <X className="h-4 w-4" />
              </Button>

            </div>

            <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-3">

              <Link href="/run-demo"
                className="nexus-onboarding-item"
              >
                <SpringCheck
                  checked={onboarding.demoMatch}
                  className="mt-0.5"
                />

                <div>
                  <div className="text-sm font-medium">
                    {t.dashboard.onboarding.step1Title}
                  </div>

                  <div className="mt-1 text-xs text-[var(--text-2)]">
                    {t.dashboard.onboarding.step1Desc}
                  </div>
                </div>
              </Link>

              <Link
                href="/approvals"
                className="nexus-onboarding-item"
              >
                <SpringCheck
                  checked={onboarding.approved}
                  className="mt-0.5"
                />

                <div>
                  <div className="text-sm font-medium">
                    {t.dashboard.onboarding.step2Title}
                  </div>

                  <div className="mt-1 text-xs text-[var(--text-2)]">
                    {t.dashboard.onboarding.step2Desc}
                  </div>
                </div>
              </Link>

              <Link
                href="/audit"
                className="nexus-onboarding-item"
              >
                <SpringCheck
                  checked={onboarding.auditVisited}
                  className="mt-0.5"
                />

                <div>
                  <div className="text-sm font-medium">
                    {t.dashboard.onboarding.step3Title}
                  </div>

                  <div className="mt-1 text-xs text-[var(--text-2)]">
                    {t.dashboard.onboarding.step3Desc}
                  </div>
                </div>
              </Link>

            </div>

          </Card>
        )}

        {/* KPI CARDS */}

        <div className="nexus-operational-kpis grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">

          <KpiCard
            label={t.dashboard.kpis.matchesProcessed}
            value={data.kpis.matchesProcessed}
            icon={<Swords className="h-4 w-4" />}
            caption={`${derivedStats.publishedCount} published · ${derivedStats.reviewCount} in review`}
          />

          <KpiCard
            label={t.dashboard.kpis.avgApprovalTime}
            value={`${data.kpis.avgApprovalMinutes.toFixed(1)}m`}
            icon={<Clock className="h-4 w-4" />}
            caption="Human review time"
          />

          <KpiCard
            label={t.dashboard.kpis.complianceCatches}
            value={data.kpis.complianceCatches}
            chip={
              derivedStats.passRate !== null
                ? `${derivedStats.passRate}% pass`
                : undefined
            }
            icon={<ShieldAlert className="h-4 w-4" />}
            caption="Sponsor and content checks"
          />

          <KpiCard
            label={t.dashboard.kpis.rewriteRate}
            value={`${data.kpis.rewriteRate}%`}
            icon={<RefreshCw className="h-4 w-4" />}
            caption="Content revision rate"
          />

        </div>

        {/* RECENT PACKAGES & LIVE FEED */}

        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">

          <Card className="stadium-glass-card min-w-0 overflow-hidden lg:col-span-8">

            <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-3 border-b border-[var(--border)] py-4">

              <div>
                <CardTitle>
                  {t.dashboard.recentPackages}
                </CardTitle>

                <p className="mt-1 text-xs text-[var(--text-3)]">
                  {t.dashboard.recentPackagesSub}
                </p>
              </div>

              <SegmentedControl
                layoutId="dashboard-packages-filter"
                size="xs"
                value={pkgFilter}
                onChange={setPkgFilter}
                options={[
                  { value: "all", label: t.common.all },
                  { value: "review", label: arabic ? "المراجعة" : "Review" },
                  { value: "published", label: arabic ? "تم النشر" : "Published" },
                ]}
              />

            </CardHeader>

            {filteredPackages.length === 0 ? (

              <EmptyState
                icon={<Swords className="h-4 w-4" />}
                message={t.common.empty}
              />

            ) : (

              <div className="overflow-x-auto">

                <Table>

                  <TableHeader>
                    <TableRow>
                      <TableHead>Match ID</TableHead>
                      <TableHead>Matchup</TableHead>
                      <TableHead>Sponsor</TableHead>
                      <TableHead className="text-end">Tone</TableHead>
                      <TableHead>{t.common.status}</TableHead>
                      <TableHead className="text-end">Updated</TableHead>
                    </TableRow>
                  </TableHeader>

                  <TableBody>

                    {filteredPackages.map((item) => {
                      const toneNum = item.compliance
                        ? Number(item.compliance.tone_score).toFixed(2)
                        : "—";

                      return (
                        <TableRow
                          key={item.pkg.id}
                          className="cursor-pointer"
                          onClick={() =>
                            router.push(
                              `/approvals?package=${encodeURIComponent(item.pkg.id)}`
                            )
                          }
                        >

                          <TableCell className="font-mono text-xs font-medium text-[var(--text)]">
                            {item.match.external_id}
                          </TableCell>

                          <TableCell className="font-medium text-[var(--text)]">
                            {item.match.payload.teams.home.name}
                            {" vs "}
                            {item.match.payload.teams.away.name}
                          </TableCell>

                          <TableCell className="text-[var(--text-2)]">
                            {item.match.payload.sponsor}
                          </TableCell>

                          <TableCell className="text-end font-mono tabular-nums">
                            {toneNum}
                          </TableCell>

                          <TableCell>
                            <StatusPill status={item.pkg.status} />
                          </TableCell>

                          <TableCell className="text-end font-mono text-xs text-[var(--text-3)]">
                            {formatRelativeTime(item.pkg.created_at)}
                          </TableCell>

                        </TableRow>
                      );
                    })}

                  </TableBody>

                </Table>

              </div>

            )}

          </Card>

          <div className="min-w-0 lg:col-span-4">

            <FeedList
              items={data.liveFeed}
              title={t.dashboard.liveFeed}
              headerTag={
                data.source === "supabase" ? "n8n + DB" : "demo store"
              }
              footerLabel={t.dashboard.auditFooter}
              viewAllHref="/audit"
              viewAllLabel={t.dashboard.viewAll}
              emptyMessage={t.common.empty}
            />

          </div>

        </div>


        <details className="nexus-advanced-analytics">

          <summary className="nexus-analytics-summary">

            <div>
              <h3>
                {arabic
                  ? "الإحصائيات المتقدمة"
                  : "Advanced Analytics"}
              </h3>

              <p>
                {arabic
                  ? "الأداء والامتثال وإحصائيات المحتوى"
                  : "Performance, compliance and content statistics"}
              </p>
            </div>

            <span
              className="nexus-analytics-chevron"
              aria-hidden="true"
            >
              ↓
            </span>

          </summary>

          <div className="nexus-analytics-body">
            <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">

          <Card className="stadium-glass-card min-w-0 lg:col-span-8">

            <CardHeader className="flex flex-row flex-wrap items-start justify-between gap-3">

              <div>
                <CardTitle>
                  {t.dashboard.charts.postsPerWeek}
                </CardTitle>

                <p className="mt-1 text-xs text-[var(--text-3)]">
                  EN + Egyptian Arabic variants processed per week
                </p>
              </div>

              <div className="flex items-center gap-4 text-xs text-[var(--text-2)]">

                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full bg-[var(--chart-1)]" />
                  Approved
                </span>

                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full bg-[var(--warning)]" />
                  Flagged
                </span>

              </div>

            </CardHeader>

            <CardContent className="h-64">

              <ResponsiveContainer width="100%" height="100%">

                <LineChart data={data.postsPerWeek}>

                  <CartesianGrid
                    stroke="var(--border)"
                    vertical={false}
                    strokeDasharray="3 3"
                  />

                  <XAxis
                    dataKey="week"
                    stroke="var(--text-3)"
                    fontSize={12}
                    tickLine={false}
                    axisLine={false}
                  />

                  <YAxis
                    stroke="var(--text-3)"
                    fontSize={12}
                    tickLine={false}
                    axisLine={false}
                  />

                  <Tooltip
                    contentStyle={{
                      backgroundColor: "var(--panel)",
                      borderColor: "var(--border-strong)",
                      borderRadius: "12px",
                      fontSize: "12px",
                      color: "var(--text)",
                    }}
                  />

                  <Line
                    type="monotone"
                    dataKey="approved"
                    stroke="var(--chart-1)"
                    strokeWidth={2}
                    dot={{ r: 3, fill: "var(--chart-1)" }}
                  />

                  <Line
                    type="monotone"
                    dataKey="flagged"
                    stroke="var(--warning)"
                    strokeWidth={2}
                    dot={{ r: 3, fill: "var(--warning)" }}
                  />

                </LineChart>

              </ResponsiveContainer>

            </CardContent>

          </Card>

          {/* REJECTION REASONS */}

          <Card className="stadium-glass-card flex min-w-0 flex-col justify-between overflow-hidden lg:col-span-4">

            <CardHeader>
              <CardTitle>
                {t.dashboard.charts.rejectionsByReason}
              </CardTitle>

              <p className="mt-1 text-xs text-[var(--text-3)]">
                {derivedStats.totalReasons} flagged events recorded
              </p>
            </CardHeader>

            <CardContent className="flex-1 space-y-3.5">

              {data.rejectionsByReason.map((item, index) => (
                <div key={item.reason} className="space-y-1.5">

                  <div className="flex items-center justify-between text-xs">

                    <span className="text-[var(--text-2)]">
                      {item.reason}
                    </span>

                    <span className="font-mono tabular-nums text-[var(--text)]">
                      {item.count}
                    </span>

                  </div>

                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--elevated)]">

                    <div
                      className={`h-full rounded-full ${BAR_COLORS[index % BAR_COLORS.length]}`}
                      style={{
                        width: `${Math.round(
                          (item.count / maxReasonCount) * 100
                        )}%`,
                      }}
                    />

                  </div>

                </div>
              ))}

            </CardContent>

            <div className="flex items-center justify-between gap-2 border-t border-[var(--border)] px-4 py-3 text-xs">

              <span className="break-all font-mono text-[var(--text-3)]">
                Publishing safety check
              </span>

              <StatusPill
                status={unapprovedLeaks === 0 ? "passed" : "blocked"}
                label={`${unapprovedLeaks} leaks`}
              />

            </div>

          </Card>

        </div>
          </div>

        </details>

      </div>

    </div>
  );
}