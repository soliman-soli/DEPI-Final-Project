"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  CheckSquare,
  Clock,
  Play,
  ShieldAlert,
  Swords,
} from "lucide-react";
import { toast } from "sonner";
import { useI18n } from "@/lib/i18n/context";
import { useRealtimeFeed } from "@/hooks/use-realtime-feed";
import { triggerDemoModal } from "@/components/layout/portal-shell";
import { CountUp } from "@/components/react-bits/count-up";
import { StatCard } from "@/components/studio/stat-card";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import type { AuditLogRecord } from "@/lib/supabase/types";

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

function formatRelativeTime(iso: string): string {
  const diffMin = Math.max(1, Math.round((Date.now() - new Date(iso).getTime()) / 60000));
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.round(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  return `${Math.round(diffHr / 24)}d ago`;
}

export default function OverviewPage() {
  const { t } = useI18n();
  const [data, setData] = useState<DashboardPayload | null>(null);
  const [loading, setLoading] = useState(true);

  const loadData = useCallback(async () => {
    try {
      const res = await fetch("/api/dashboard", { cache: "no-store" });
      if (!res.ok) throw new Error("Failed to load overview metrics");
      const json = (await res.json()) as DashboardPayload;
      setData(json);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Overview error");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  useRealtimeFeed(loadData);

  if (loading || !data) {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <Skeleton className="h-8 w-44" />
          <Skeleton className="h-9 w-36" />
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-24 w-full" />
          ))}
        </div>
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          <Skeleton className="h-72 w-full lg:col-span-2" />
          <Skeleton className="h-72 w-full" />
        </div>
      </div>
    );
  }

  const maxReasonCount = Math.max(
    1,
    ...data.rejectionsByReason.map((r) => r.count)
  );

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-[var(--text)]">
            {t.dashboard.title}
          </h1>
          <p className="mt-1 text-[13px] text-[var(--text-2)]">
            {t.dashboard.subtitle}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Badge variant="outline">{t.dashboard.dateRange}</Badge>
          <Button onClick={() => triggerDemoModal()}>
            <Play className="h-3.5 w-3.5" />
            <span>{t.common.runDemoMatch}</span>
          </Button>
        </div>
      </div>

      {/* 4 StatCards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label={t.dashboard.kpis.matchesProcessed}
          value={<CountUp to={data.kpis.matchesProcessed} />}
          icon={<Swords className="h-4 w-4" />}
        />
        <StatCard
          label={t.dashboard.kpis.avgApprovalTime}
          value={
            <CountUp to={data.kpis.avgApprovalMinutes} decimals={1} suffix="m" />
          }
          icon={<Clock className="h-4 w-4" />}
        />
        <StatCard
          label={t.dashboard.kpis.approvalRate}
          value={
            <span>
              <CountUp to={data.kpis.approvedCount} />
              <span className="mx-1 text-[var(--text-3)]">/</span>
              <span className="text-[var(--text-2)]">
                <CountUp to={data.kpis.rejectedCount} />
              </span>
            </span>
          }
          icon={<CheckSquare className="h-4 w-4" />}
        />
        <StatCard
          label={t.dashboard.kpis.complianceCatches}
          value={<CountUp to={data.kpis.complianceCatches} />}
          icon={<ShieldAlert className="h-4 w-4" />}
        />
      </div>

      {/* Line/Area Chart + Bar List */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>{t.dashboard.charts.postsPerWeek}</CardTitle>
          </CardHeader>
          <CardContent className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={data.postsPerWeek}>
                <defs>
                  <linearGradient id="approvedFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="var(--primary)" stopOpacity={0.08} />
                    <stop offset="100%" stopColor="var(--primary)" stopOpacity={0} />
                  </linearGradient>
                </defs>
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
                    borderRadius: "8px",
                    fontSize: "12px",
                    color: "var(--text)",
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="approved"
                  stroke="var(--primary)"
                  strokeWidth={1.5}
                  fill="url(#approvedFill)"
                />
                <Area
                  type="monotone"
                  dataKey="flagged"
                  stroke="var(--text-3)"
                  strokeWidth={1.5}
                  fill="transparent"
                />
              </AreaChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>{t.dashboard.charts.rejectionsByReason}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3.5">
            {data.rejectionsByReason.map((item) => (
              <div key={item.reason} className="space-y-1.5">
                <div className="flex items-center justify-between text-[12px]">
                  <span className="text-[var(--text-2)]">{item.reason}</span>
                  <span className="font-mono tabular-nums text-[var(--text)]">
                    {item.count}
                  </span>
                </div>
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--elevated)]">
                  <div
                    className="h-full rounded-full bg-[var(--primary)]"
                    style={{
                      width: `${Math.round((item.count / maxReasonCount) * 100)}%`,
                    }}
                  />
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>

      {/* Activity Feed (latest 8 compact rows) */}
      <Card>
        <CardHeader>
          <CardTitle>{t.dashboard.activity}</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          {data.liveFeed.length === 0 ? (
            <p className="px-5 py-8 text-center text-[13px] text-[var(--text-3)]">
              {t.common.empty}
            </p>
          ) : (
            <ul className="divide-y divide-[var(--border)]">
              {data.liveFeed.slice(0, 8).map((ev) => (
                <li
                  key={ev.id}
                  className="flex flex-wrap items-center justify-between gap-3 px-5 py-2.5 text-[13px] transition-colors hover:bg-[var(--hover)]"
                >
                  <div className="flex min-w-0 items-center gap-2.5">
                    <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--primary)]" />
                    <span className="font-medium text-[var(--text)]">
                      {ev.actor}
                    </span>
                    <span className="font-mono text-[12px] text-[var(--text-2)]">
                      {ev.action}
                    </span>
                    <span className="hidden font-mono text-[11px] text-[var(--text-3)] sm:inline">
                      {ev.entity}
                    </span>
                  </div>
                  <span className="font-mono text-[11px] tabular-nums text-[var(--text-3)]">
                    {formatRelativeTime(ev.at)}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
