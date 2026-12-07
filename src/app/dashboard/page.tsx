"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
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
  Play,
  RefreshCw,
  ScrollText,
  ShieldAlert,
  Swords,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { useI18n } from "@/lib/i18n/context";
import { isSupabaseBrowserConfigured } from "@/lib/supabase/client";
import { useRealtimeFeed } from "@/hooks/use-realtime-feed";
import { triggerDemoModal } from "@/components/layout/portal-shell";
import {
  computeClientDashboard,
  getClientDemoStore,
  getOnboardingState,
  listClientPackagesHydrated,
  updateOnboardingState,
  type OnboardingState,
} from "@/lib/data/demo-persistence";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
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
import type { AuditLogRecord, HydratedPackage } from "@/lib/supabase/types";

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
  postsPerWeek: Array<{ week: string; approved: number; flagged: number }>;
  rejectionsByReason: Array<{ reason: string; count: number }>;
  liveFeed: AuditLogRecord[];
}

type PackageFilter = "all" | "review" | "published";

function formatRelativeTime(iso: string): string {
  const diffMin = Math.max(
    1,
    Math.round((Date.now() - new Date(iso).getTime()) / 60000),
  );
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.round(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  return `${Math.round(diffHr / 24)}d ago`;
}

const BAR_COLORS = [
  "bg-[var(--warning)]",
  "bg-[var(--primary)]",
  "bg-[var(--danger)]",
  "bg-[var(--chart-2)]",
];

export default function DashboardPage() {
  const router = useRouter();
  const { t } = useI18n();
  const [data, setData] = useState<DashboardPayload | null>(null);
  const [packages, setPackages] = useState<HydratedPackage[]>([]);
  const [pkgFilter, setPkgFilter] = useState<PackageFilter>("all");
  const [unapprovedLeaks, setUnapprovedLeaks] = useState<number>(0);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [onboarding, setOnboarding] = useState<OnboardingState>({
    dismissed: false,
    demoMatch: false,
    approved: false,
    auditVisited: false,
  });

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
              (a) =>
                a.package_id === log.package_id &&
                a.decision === "approved" &&
                a.reviewer_name.trim().length > 0,
            ),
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
      if (!dashRes.ok) throw new Error("Failed to load dashboard metrics");
      const dashJson = (await dashRes.json()) as DashboardPayload;
      const appJson = appRes.ok
        ? ((await appRes.json()) as { items?: HydratedPackage[] })
        : { items: [] };
      const items = appJson.items ?? [];
      const leaks = items.filter(
        (item) =>
          item.publishLogs.length > 0 &&
          !item.approvals.some(
            (a) => a.decision === "approved" && a.reviewer_name.trim().length > 0,
          ),
      ).length;
      setData(dashJson);
      setPackages(items);
      setUnapprovedLeaks(leaks);
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Dashboard load error";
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

  const dismissOnboarding = () => {
    setOnboarding(updateOnboardingState({ dismissed: true }));
  };

  const derivedStats = useMemo(() => {
    const publishedCount = packages.filter((p) => p.pkg.status === "published").length;
    const reviewCount = packages.filter(
      (p) => p.pkg.status === "in_review" || p.pkg.status === "changes_requested",
    ).length;
    const withCompliance = packages.filter((p) => p.compliance !== null);
    const passedCompliance = withCompliance.filter((p) => p.compliance?.passed).length;
    const passRate =
      withCompliance.length > 0
        ? Math.round((passedCompliance / withCompliance.length) * 100)
        : null;
    const totalReasons = (data?.rejectionsByReason ?? []).reduce(
      (acc, r) => acc + r.count,
      0,
    );
    return { publishedCount, reviewCount, passRate, totalReasons };
  }, [packages, data]);

  const filteredPackages = useMemo(() => {
    return packages
      .filter((item) => {
        if (pkgFilter === "published") return item.pkg.status === "published";
        if (pkgFilter === "review") {
          return (
            item.pkg.status === "in_review" ||
            item.pkg.status === "changes_requested"
          );
        }
        return true;
      })
      .slice(0, 5);
  }, [packages, pkgFilter]);

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <Skeleton className="h-12 w-64" />
          <Skeleton className="h-9 w-56" />
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-28 w-full" />
          ))}
        </div>
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <Skeleton className="h-72 w-full lg:col-span-8" />
          <Skeleton className="h-72 w-full lg:col-span-4" />
        </div>
      </div>
    );
  }

  if (errorMsg || !data) {
    return (
      <div className="space-y-6">
        <PageHeader title={t.dashboard.title} subtitle={t.dashboard.subtitle} />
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
    ...data.rejectionsByReason.map((r) => r.count),
  );

  return (
    <div className="space-y-6">
      <PageHeader
        title={t.dashboard.title}
        subtitle={t.dashboard.subtitle}
        actions={
          <>
            <Button asChild variant="secondary" size="sm">
              <Link href="/audit">
                <ScrollText className="h-3.5 w-3.5" />
                <span>{t.dashboard.inspectTrace}</span>
              </Link>
            </Button>
            <Button size="sm" asChild>
              <Link href="/run-demo">
                <Play className="h-3.5 w-3.5" />
                <span>{t.common.runDemoMatch}</span>
              </Link>
            </Button>
          </>
        }
      />

      {/* Dismissible 3-Step Onboarding Checklist */}
      {!onboarding.dismissed ? (
        <Card className="p-4 sm:p-5">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="text-[14px] font-semibold text-[var(--text)]">
                {t.dashboard.onboarding.title}
              </h2>
              <p className="mt-0.5 text-[12px] text-[var(--text-2)]">
                {t.dashboard.onboarding.subtitle}
              </p>
            </div>
            <Button
              variant="ghost"
              size="icon"
              onClick={dismissOnboarding}
              aria-label={t.dashboard.onboarding.dismiss}
            >
              <X className="h-3.5 w-3.5" />
            </Button>
          </div>

          <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-3">
            <button
              type="button"
              onClick={() => triggerDemoModal()}
              className="flex cursor-pointer items-start gap-2.5 rounded-[6px] border border-[var(--border)] bg-[var(--canvas)] p-3 text-start transition-colors hover:bg-[var(--hover)]"
            >
              <SpringCheck checked={onboarding.demoMatch} className="mt-0.5" />
              <div>
                <div className="text-[13px] font-medium text-[var(--text)]">
                  {t.dashboard.onboarding.step1Title}
                </div>
                <div className="mt-0.5 text-[12px] text-[var(--text-2)]">
                  {t.dashboard.onboarding.step1Desc}
                </div>
              </div>
            </button>

            <Link
              href="/approvals"
              className="flex items-start gap-2.5 rounded-[6px] border border-[var(--border)] bg-[var(--canvas)] p-3 transition-colors hover:bg-[var(--hover)]"
            >
              <SpringCheck checked={onboarding.approved} className="mt-0.5" />
              <div>
                <div className="text-[13px] font-medium text-[var(--text)]">
                  {t.dashboard.onboarding.step2Title}
                </div>
                <div className="mt-0.5 text-[12px] text-[var(--text-2)]">
                  {t.dashboard.onboarding.step2Desc}
                </div>
              </div>
            </Link>

            <Link
              href="/audit"
              className="flex items-start gap-2.5 rounded-[6px] border border-[var(--border)] bg-[var(--canvas)] p-3 transition-colors hover:bg-[var(--hover)]"
            >
              <SpringCheck checked={onboarding.auditVisited} className="mt-0.5" />
              <div>
                <div className="text-[13px] font-medium text-[var(--text)]">
                  {t.dashboard.onboarding.step3Title}
                </div>
                <div className="mt-0.5 text-[12px] text-[var(--text-2)]">
                  {t.dashboard.onboarding.step3Desc}
                </div>
              </div>
            </Link>
          </div>
        </Card>
      ) : null}

      {/* 4 KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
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
          caption="Portal & Slack sign-off"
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
          caption="Playbook RAG & grounding"
        />
        <KpiCard
          label={t.dashboard.kpis.rewriteRate}
          value={`${data.kpis.rewriteRate}%`}
          icon={<RefreshCw className="h-4 w-4" />}
          caption="Max 2 rewrite loops"
        />
      </div>

      {/* Row 2: Line Chart (2/3) + Catches by Reason (1/3) */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-8">
          <CardHeader className="flex flex-row flex-wrap items-start justify-between gap-3">
            <div>
              <CardTitle>{t.dashboard.charts.postsPerWeek}</CardTitle>
              <p className="mt-1 text-[12px] text-[var(--text-3)]">
                EN + Egyptian Arabic variants processed per week
              </p>
            </div>
            <div className="flex items-center gap-4 text-[11px] text-[var(--text-2)]">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-[var(--chart-1)]" />
                <span>Approved</span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-[var(--warning)]" />
                <span>Flagged</span>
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
                    borderRadius: "6px",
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

        <Card className="flex flex-col justify-between lg:col-span-4">
          <CardHeader>
            <CardTitle>{t.dashboard.charts.rejectionsByReason}</CardTitle>
            <p className="mt-0.5 text-[12px] text-[var(--text-3)]">
              {derivedStats.totalReasons} flagged events recorded
            </p>
          </CardHeader>
          <CardContent className="flex-1 space-y-3.5">
            {data.rejectionsByReason.map((item, idx) => (
              <div key={item.reason} className="space-y-1.5">
                <div className="flex items-center justify-between text-[12px]">
                  <span className="text-[var(--text-2)]">{item.reason}</span>
                  <span className="font-mono tabular-nums text-[var(--text)]">
                    {item.count}
                  </span>
                </div>
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--elevated)]">
                  <div
                    className={`h-full rounded-full ${BAR_COLORS[idx % BAR_COLORS.length]}`}
                    style={{
                      width: `${Math.round((item.count / maxReasonCount) * 100)}%`,
                    }}
                  />
                </div>
              </div>
            ))}
          </CardContent>
          <div className="flex items-center justify-between gap-2 border-t border-[var(--border)] bg-[var(--canvas)] px-4 py-2.5 text-[11px]">
            <span className="font-mono text-[var(--text-3)]">
              trg_guardrail1_publish_log
            </span>
            <StatusPill
              status={unapprovedLeaks === 0 ? "passed" : "blocked"}
              label={`${unapprovedLeaks} leaks`}
            />
          </div>
        </Card>
      </div>

      {/* Row 3: Recent Match Packages (2/3) + Live Execution Feed (1/3) */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <Card className="overflow-hidden lg:col-span-8">
          <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-3 border-b border-[var(--border)] py-3.5">
            <div>
              <CardTitle>{t.dashboard.recentPackages}</CardTitle>
              <p className="mt-0.5 text-[12px] text-[var(--text-3)]">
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
                { value: "review", label: "Review" },
                { value: "published", label: "Published" },
              ]}
            />
          </CardHeader>

          {filteredPackages.length === 0 ? (
            <EmptyState
              icon={<Swords className="h-4 w-4" />}
              message={t.common.empty}
            />
          ) : (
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
                      onClick={() =>
                        router.push(
                          `/approvals?package=${encodeURIComponent(item.pkg.id)}`,
                        )
                      }
                      className="cursor-pointer"
                    >
                      <TableCell className="font-mono text-[12px] font-medium text-[var(--text)]">
                        {item.match.external_id}
                      </TableCell>
                      <TableCell className="font-medium text-[var(--text)]">
                        {item.match.payload.teams.home.name} vs{" "}
                        {item.match.payload.teams.away.name}
                      </TableCell>
                      <TableCell className="text-[var(--text-2)]">
                        {item.match.payload.sponsor}
                      </TableCell>
                      <TableCell className="text-end font-mono tabular-nums text-[var(--text)]">
                        {toneNum}
                      </TableCell>
                      <TableCell>
                        <StatusPill status={item.pkg.status} />
                      </TableCell>
                      <TableCell className="text-end font-mono text-[12px] tabular-nums text-[var(--text-3)]">
                        {formatRelativeTime(item.pkg.created_at)}
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          )}
        </Card>

        <div className="lg:col-span-4">
          <FeedList
            items={data.liveFeed}
            title={t.dashboard.liveFeed}
            headerTag={data.source === "supabase" ? "n8n + DB" : "demo store"}
            footerLabel={t.dashboard.auditFooter}
            viewAllHref="/audit"
            viewAllLabel={t.dashboard.viewAll}
            emptyMessage={t.common.empty}
          />
        </div>
      </div>
    </div>
  );
}
