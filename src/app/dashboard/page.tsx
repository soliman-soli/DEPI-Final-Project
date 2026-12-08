"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  Activity,
  CalendarClock,
  CheckCircle2,
  CircleDashed,
  Clock,
  Library,
  RefreshCw,
  Share2,
  ShieldAlert,
  Swords,
} from "lucide-react";
import { toast } from "sonner";
import { useI18n } from "@/lib/i18n/context";
import { isSupabaseBrowserConfigured } from "@/lib/supabase/client";
import { getMatchTeams } from "@/lib/football/dossier";
import { useRealtimeFeed } from "@/hooks/use-realtime-feed";
import {
  computeClientDashboard,
  listClientPackagesHydrated,
} from "@/lib/data/demo-persistence";
import type { AuditLogRecord, HydratedPackage } from "@/lib/supabase/types";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/studio/empty-state";
import { ErrorState } from "@/components/studio/error-state";
import { KpiCard } from "@/components/studio/kpi-card";
import { PageHeader } from "@/components/studio/page-header";
import { FeedList } from "@/components/studio/feed-list";
import { StatusBadge } from "@/components/status-badge";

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
  rejectionsByReason: Array<{ reason: string; count: number }>;
  liveFeed: AuditLogRecord[];
}

export default function DashboardPage() {
  const { t } = useI18n();
  const [data, setData] = useState<DashboardPayload | null>(null);
  const [packages, setPackages] = useState<HydratedPackage[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const loadDashboard = useCallback(async () => {
    setErrorMsg(null);
    try {
      if (!isSupabaseBrowserConfigured()) {
        setData(computeClientDashboard());
        setPackages(listClientPackagesHydrated().slice(0, 6));
        setLoading(false);
        return;
      }

      const [dRes, pRes] = await Promise.all([
        fetch("/api/dashboard", { cache: "no-store" }),
        fetch("/api/packages", { cache: "no-store" }),
      ]);
      if (!dRes.ok) throw new Error("Failed to load dashboard");
      const dJson = await dRes.json();
      setData(dJson);
      if (pRes.ok) {
        const pJson = await pRes.json();
        setPackages((pJson.items ?? []).slice(0, 6));
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Failed to load dashboard";
      setErrorMsg(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadDashboard();
  }, [loadDashboard]);

  useRealtimeFeed(loadDashboard);

  const checklist = data
    ? [
        {
          done: data.prepareDemo.hasImportedMatch,
          label: t.dashboard.prepareDemo.importedMatch,
          href: "/library",
        },
        {
          done: data.prepareDemo.hasStoryGenerated,
          label: t.dashboard.prepareDemo.storyGenerated,
          href: "/story",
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

  return (
    <div className="space-y-6">
      <PageHeader
        title={t.dashboard.title}
        subtitle={t.dashboard.subtitle}
        actions={
          <div className="flex flex-wrap gap-2">
            <Link href="/library">
              <Button variant="secondary" size="sm">
                <Library className="h-3.5 w-3.5" />
                <span>{t.nav.library}</span>
              </Button>
            </Link>
            <Link href="/story">
              <Button size="sm">{t.library.openStory}</Button>
            </Link>
          </div>
        }
      />

      {errorMsg ? (
        <ErrorState message={errorMsg} onRetry={loadDashboard} retryLabel={t.common.retry} />
      ) : loading || !data ? (
        <div className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 6 }).map((_, idx) => (
              <Skeleton key={idx} className="h-24 w-full" />
            ))}
          </div>
          <Skeleton className="h-64 w-full" />
        </div>
      ) : (
        <>
          {/* 6 Football KPIs */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <KpiCard
              label={t.dashboard.kpis.matchesImported}
              value={data.kpis.matchesImported}
              icon={<Swords className="h-4 w-4" />}
            />
            <KpiCard
              label={t.dashboard.kpis.momentsPlanned}
              value={data.kpis.momentsPlanned}
              icon={<CalendarClock className="h-4 w-4" />}
            />
            <KpiCard
              label={t.dashboard.kpis.packagesInReview}
              value={data.kpis.packagesInReview}
              icon={<Clock className="h-4 w-4" />}
            />
            <KpiCard
              label={t.dashboard.kpis.publishedOrSimulated}
              value={data.kpis.publishedOrSimulatedPosts}
              icon={<Share2 className="h-4 w-4" />}
            />
            <KpiCard
              label={t.dashboard.kpis.complianceCatches}
              value={data.kpis.complianceCatches}
              icon={<ShieldAlert className="h-4 w-4" />}
            />
            <KpiCard
              label={t.dashboard.kpis.rewriteRate}
              value={`${data.kpis.rewriteRate}%`}
              icon={<RefreshCw className="h-4 w-4" />}
            />
          </div>

          {/* Prepare Demo Checklist */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <Activity className="h-4 w-4 text-[var(--accent)]" />
                <span>{t.dashboard.prepareDemo.title}</span>
              </CardTitle>
              <CardDescription>{t.dashboard.prepareDemo.subtitle}</CardDescription>
            </CardHeader>
            <CardContent className="grid grid-cols-1 gap-3 md:grid-cols-2">
              {checklist.map((item) => (
                <Link
                  key={item.label}
                  href={item.href}
                  className="flex items-center justify-between gap-3 rounded-lg border border-[var(--border)] bg-[var(--elevated)] px-4 py-3 transition-colors hover:bg-[var(--hover)]"
                >
                  <div className="flex items-center gap-2.5 text-xs font-medium text-[var(--text)]">
                    {item.done ? (
                      <CheckCircle2 className="h-4 w-4 shrink-0 text-[var(--success-text)]" />
                    ) : (
                      <CircleDashed className="h-4 w-4 shrink-0 text-[var(--accent)]" />
                    )}
                    <span>{item.label}</span>
                  </div>
                  <span
                    className={`font-mono text-[11px] font-semibold ${
                      item.done ? "text-[var(--success-text)]" : "text-[var(--accent)]"
                    }`}
                  >
                    {item.done
                      ? t.dashboard.prepareDemo.ready
                      : t.dashboard.prepareDemo.needed}
                  </span>
                </Link>
              ))}
            </CardContent>
          </Card>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            {/* Recent Packages */}
            <Card className="lg:col-span-7">
              <CardHeader className="flex flex-row items-center justify-between">
                <div>
                  <CardTitle className="text-base">{t.dashboard.recentPackages}</CardTitle>
                  <CardDescription>{t.dashboard.recentPackagesSub}</CardDescription>
                </div>
                <Link href="/approvals" className="text-xs font-medium text-[var(--accent)] hover:underline">
                  {t.dashboard.viewAll}
                </Link>
              </CardHeader>
              <CardContent>
                {packages.length === 0 ? (
                  <EmptyState
                    icon={<Swords className="h-4 w-4" />}
                    message={t.common.empty}
                    action={
                      <Link href="/library">
                        <Button size="sm">{t.nav.library}</Button>
                      </Link>
                    }
                  />
                ) : (
                  <div className="divide-y divide-[var(--border)] rounded-lg border border-[var(--border)]">
                    {packages.map((item) => {
                      const { home, away } = getMatchTeams(item.match.payload);
                      return (
                        <Link
                          key={item.pkg.id}
                          href={`/packages/${item.pkg.id}`}
                          className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 transition-colors hover:bg-[var(--hover)]"
                        >
                          <div className="min-w-0 space-y-0.5">
                            <div className="truncate text-xs font-semibold text-[var(--text)]">
                              {item.moment?.title ?? item.match.external_id}
                            </div>
                            <div className="truncate text-[11px] text-[var(--text-2)]">
                              {home.name} vs {away.name} · {item.match.external_id}
                            </div>
                          </div>
                          <StatusBadge status={item.pkg.status} />
                        </Link>
                      );
                    })}
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Merged Audit + Outbox Live Feed */}
            <div className="lg:col-span-5">
              <FeedList
                items={data.liveFeed}
                title={t.dashboard.liveFeed}
                footerLabel={t.dashboard.auditFooter}
                viewAllHref="/audit"
                viewAllLabel={t.dashboard.viewAll}
                emptyMessage={t.common.empty}
              />
            </div>
          </div>
        </>
      )}
    </div>
  );
}
