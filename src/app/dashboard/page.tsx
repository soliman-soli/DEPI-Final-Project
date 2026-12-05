"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Activity, Clock, RefreshCw, ShieldAlert, Swords, ThumbsUp } from "lucide-react";
import { toast } from "sonner";
import { useI18n } from "@/lib/i18n/context";
import { useRealtimeFeed } from "@/hooks/use-realtime-feed";
import { MagicBento, MagicBentoCard } from "@/components/react-bits/magic-bento";
import { CountUp } from "@/components/react-bits/count-up";
import { AnimatedList } from "@/components/react-bits/animated-list";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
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

export default function DashboardPage() {
  const { t } = useI18n();
  const [data, setData] = useState<DashboardPayload | null>(null);
  const [loading, setLoading] = useState(true);

  const loadData = useCallback(async () => {
    try {
      const res = await fetch("/api/dashboard", { cache: "no-store" });
      if (!res.ok) throw new Error("Failed to fetch dashboard metrics");
      const json = (await res.json()) as DashboardPayload;
      setData(json);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Dashboard error");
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
        <Skeleton className="h-10 w-64" />
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-5">
          {Array.from({ length: 5 }).map((_, i) => (
            <Skeleton key={i} className="h-28 w-full" />
          ))}
        </div>
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <Skeleton className="h-72 w-full" />
          <Skeleton className="h-72 w-full" />
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[var(--text)]">
            {t.dashboard.title}
          </h1>
          <p className="mt-1 text-sm text-[var(--muted)]">
            {t.dashboard.subtitle}
          </p>
        </div>
        <Badge variant={data.source === "supabase" ? "default" : "accent"}>
          <Activity className="h-3.5 w-3.5" />
          {data.source === "supabase" ? t.common.liveSupabase : t.common.demoModeActive}
        </Badge>
      </div>

      {/* Magic Bento KPIs */}
      <MagicBento>
        <MagicBentoCard>
          <div className="flex items-center justify-between text-xs text-[var(--muted)]">
            <span>{t.dashboard.kpis.matchesProcessed}</span>
            <Swords className="h-4 w-4 text-[var(--primary)]" />
          </div>
          <div className="mt-3 text-3xl font-bold text-[var(--text)]">
            <CountUp to={data.kpis.matchesProcessed} />
          </div>
        </MagicBentoCard>

        <MagicBentoCard>
          <div className="flex items-center justify-between text-xs text-[var(--muted)]">
            <span>{t.dashboard.kpis.avgApprovalTime}</span>
            <Clock className="h-4 w-4 text-[var(--accent)]" />
          </div>
          <div className="mt-3 text-3xl font-bold text-[var(--text)]">
            <CountUp to={data.kpis.avgApprovalMinutes} decimals={1} suffix="m" />
          </div>
        </MagicBentoCard>

        <MagicBentoCard>
          <div className="flex items-center justify-between text-xs text-[var(--muted)]">
            <span>{t.dashboard.kpis.approvalRate}</span>
            <ThumbsUp className="h-4 w-4 text-[var(--primary)]" />
          </div>
          <div className="mt-3 flex items-baseline gap-2 text-3xl font-bold">
            <span className="text-[var(--primary)]">
              <CountUp to={data.kpis.approvedCount} />
            </span>
            <span className="text-base font-normal text-[var(--muted)]">/</span>
            <span className="text-xl text-[var(--warning)]">
              <CountUp to={data.kpis.rejectedCount} />
            </span>
          </div>
        </MagicBentoCard>

        <MagicBentoCard>
          <div className="flex items-center justify-between text-xs text-[var(--muted)]">
            <span>{t.dashboard.kpis.complianceCatches}</span>
            <ShieldAlert className="h-4 w-4 text-[var(--warning)]" />
          </div>
          <div className="mt-3 text-3xl font-bold text-[var(--text)]">
            <CountUp to={data.kpis.complianceCatches} />
          </div>
        </MagicBentoCard>

        <MagicBentoCard>
          <div className="flex items-center justify-between text-xs text-[var(--muted)]">
            <span>{t.dashboard.kpis.rewriteRate}</span>
            <RefreshCw className="h-4 w-4 text-[var(--highlight)]" />
          </div>
          <div className="mt-3 text-3xl font-bold text-[var(--text)]">
            <CountUp to={data.kpis.rewriteRate} suffix="%" />
          </div>
        </MagicBentoCard>
      </MagicBento>

      {/* Recharts */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>{t.dashboard.charts.postsPerWeek}</CardTitle>
          </CardHeader>
          <CardContent className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.postsPerWeek}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                <XAxis dataKey="week" stroke="var(--muted)" fontSize={12} />
                <YAxis stroke="var(--muted)" fontSize={12} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "var(--surface)",
                    borderColor: "var(--border)",
                    borderRadius: "10px",
                    color: "var(--text)",
                  }}
                />
                <Bar dataKey="approved" fill="var(--primary)" radius={[6, 6, 0, 0]} />
                <Bar dataKey="flagged" fill="var(--warning)" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>{t.dashboard.charts.rejectionsByReason}</CardTitle>
          </CardHeader>
          <CardContent className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.rejectionsByReason} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                <XAxis type="number" stroke="var(--muted)" fontSize={12} />
                <YAxis
                  dataKey="reason"
                  type="category"
                  width={120}
                  stroke="var(--muted)"
                  fontSize={12}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "var(--surface)",
                    borderColor: "var(--border)",
                    borderRadius: "10px",
                    color: "var(--text)",
                  }}
                />
                <Bar dataKey="count" radius={[0, 6, 6, 0]}>
                  {data.rejectionsByReason.map((_, idx) => (
                    <Cell
                      key={idx}
                      fill={idx % 2 === 0 ? "var(--accent)" : "var(--warning)"}
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      {/* Live Pipeline Feed (AnimatedList) */}
      <Card>
        <CardHeader>
          <CardTitle>{t.dashboard.liveFeed}</CardTitle>
          <CardDescription>{t.dashboard.liveFeedSub}</CardDescription>
        </CardHeader>
        <CardContent>
          {data.liveFeed.length === 0 ? (
            <p className="py-6 text-center text-sm text-[var(--muted)]">
              {t.common.empty}
            </p>
          ) : (
            <AnimatedList
              items={data.liveFeed.map((ev) => ({
                id: ev.id,
                content: (
                  <div className="flex flex-wrap items-center justify-between gap-3 rounded-[10px] border border-[var(--border)] bg-[var(--bg)] px-4 py-3">
                    <div className="flex items-center gap-3">
                      <span className="h-2 w-2 rounded-full bg-[var(--primary)]" />
                      <div>
                        <div className="text-sm font-medium text-[var(--text)]">
                          {ev.actor} •{" "}
                          <span className="font-mono text-xs text-[var(--primary)]">
                            {ev.action}
                          </span>
                        </div>
                        <div className="font-mono text-xs text-[var(--muted)]">
                          {ev.entity}
                          {ev.entity_id ? ` (${ev.entity_id.slice(0, 8)}...)` : ""}
                        </div>
                      </div>
                    </div>
                    <span className="font-mono text-xs text-[var(--muted)]">
                      {new Date(ev.at).toLocaleString()}
                    </span>
                  </div>
                ),
              }))}
            />
          )}
        </CardContent>
      </Card>
    </div>
  );
}
