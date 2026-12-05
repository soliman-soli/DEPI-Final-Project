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
import {
  Activity,
  Award,
  Clock,
  RefreshCw,
  ShieldAlert,
  Swords,
  ThumbsUp,
} from "lucide-react";
import { motion, useReducedMotion } from "framer-motion";
import { toast } from "sonner";
import { useI18n } from "@/lib/i18n/context";
import { useRealtimeFeed } from "@/hooks/use-realtime-feed";
import { MagicBento, MagicBentoCard } from "@/components/react-bits/magic-bento";
import { CountUp } from "@/components/react-bits/count-up";
import { AnimatedList } from "@/components/react-bits/animated-list";
import { ScoreboardCard } from "@/components/sport/scoreboard-card";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import type {
  AuditLogRecord,
  ContentPackageRecord,
  MatchRecord,
} from "@/lib/supabase/types";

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

interface SponsorSummaryRow {
  sponsor: string;
  publishedPosts: number;
  complianceRate: number;
}

export default function DashboardPage() {
  const { t } = useI18n();
  const prefersReduced = useReducedMotion();
  const [data, setData] = useState<DashboardPayload | null>(null);
  const [matches, setMatches] = useState<
    Array<{ match: MatchRecord; pkg: ContentPackageRecord | null }>
  >([]);
  const [sponsors, setSponsors] = useState<SponsorSummaryRow[]>([]);
  const [loading, setLoading] = useState(true);

  const loadData = useCallback(async () => {
    try {
      const [dRes, mRes, rRes] = await Promise.all([
        fetch("/api/dashboard", { cache: "no-store" }),
        fetch("/api/matches", { cache: "no-store" }),
        fetch("/api/reports", { cache: "no-store" }),
      ]);
      if (!dRes.ok) throw new Error("Failed to fetch dashboard metrics");
      const json = (await dRes.json()) as DashboardPayload;
      setData(json);

      if (mRes.ok) {
        const mJson = await mRes.json();
        setMatches(mJson.items ?? []);
      }
      if (rRes.ok) {
        const rJson = await rRes.json();
        setSponsors(rJson.sponsorSummary ?? []);
      }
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
        <Skeleton className="h-44 w-full rounded-[20px]" />
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-5">
          {Array.from({ length: 5 }).map((_, i) => (
            <Skeleton key={i} className="h-28 w-full rounded-[20px]" />
          ))}
        </div>
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <Skeleton className="h-72 w-full rounded-[18px]" />
          <Skeleton className="h-72 w-full rounded-[18px]" />
        </div>
      </div>
    );
  }

  const featured = matches[0] ?? null;

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl uppercase tracking-tight text-[var(--text)] sm:text-4xl">
            {t.dashboard.title}
          </h1>
          <p className="mt-1 text-sm text-[var(--muted)]">
            {t.dashboard.subtitle}
          </p>
        </div>

        {/* Form Guide W/L Pills + Source Badge */}
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-1.5 rounded-full border border-[var(--border)] bg-[var(--surface)] px-3 py-1.5">
            <span className="text-[11px] font-semibold text-[var(--muted)] me-1">
              {t.dashboard.formGuide}
            </span>
            {matches.slice(0, 5).map(({ match, pkg }) => {
              const cleared =
                pkg?.status === "approved" || pkg?.status === "published";
              return (
                <span
                  key={match.id}
                  title={`${match.external_id} (${pkg?.status ?? match.status})`}
                  className={`inline-flex h-6 w-6 items-center justify-center rounded-full font-mono text-[11px] font-bold ${
                    cleared
                      ? "bg-[var(--primary)] text-white"
                      : "bg-[color-mix(in_srgb,var(--warning)_22%,transparent)] text-[var(--warning)]"
                  }`}
                >
                  {cleared ? "W" : "R"}
                </span>
              );
            })}
          </div>

          <Badge variant={data.source === "supabase" ? "danger" : "default"}>
            <Activity className="h-3.5 w-3.5" />
            {data.source === "supabase"
              ? t.common.liveSupabase
              : t.common.demoModeActive}
          </Badge>
        </div>
      </div>

      {/* Featured Match Center Scoreboard */}
      {featured ? (
        <ScoreboardCard
          match={featured.match}
          pkg={featured.pkg}
          label={`${t.dashboard.latestMatchLabel} • ${featured.match.payload.league}`}
        />
      ) : null}

      {/* Magic Bento KPIs */}
      <MagicBento>
        <MagicBentoCard>
          <div className="flex items-center justify-between text-xs text-[var(--muted)]">
            <span>{t.dashboard.kpis.matchesProcessed}</span>
            <Swords className="h-4 w-4 text-[var(--primary)]" />
          </div>
          <div className="font-display mt-3 text-4xl tabular-nums text-[var(--text)]">
            <CountUp to={data.kpis.matchesProcessed} />
          </div>
        </MagicBentoCard>

        <MagicBentoCard>
          <div className="flex items-center justify-between text-xs text-[var(--muted)]">
            <span>{t.dashboard.kpis.avgApprovalTime}</span>
            <Clock className="h-4 w-4 text-[var(--accent)]" />
          </div>
          <div className="font-display mt-3 text-4xl tabular-nums text-[var(--text)]">
            <CountUp to={data.kpis.avgApprovalMinutes} decimals={1} suffix="m" />
          </div>
        </MagicBentoCard>

        <MagicBentoCard>
          <div className="flex items-center justify-between text-xs text-[var(--muted)]">
            <span>{t.dashboard.kpis.approvalRate}</span>
            <ThumbsUp className="h-4 w-4 text-[var(--primary)]" />
          </div>
          <div className="font-display mt-3 flex items-baseline gap-2 text-4xl tabular-nums">
            <span className="text-[var(--primary)]">
              <CountUp to={data.kpis.approvedCount} />
            </span>
            <span className="text-base font-normal text-[var(--muted)]">/</span>
            <span className="text-2xl text-[var(--warning)]">
              <CountUp to={data.kpis.rejectedCount} />
            </span>
          </div>
        </MagicBentoCard>

        <MagicBentoCard>
          <div className="flex items-center justify-between text-xs text-[var(--muted)]">
            <span>{t.dashboard.kpis.complianceCatches}</span>
            <ShieldAlert className="h-4 w-4 text-[var(--warning)]" />
          </div>
          <div className="font-display mt-3 text-4xl tabular-nums text-[var(--text)]">
            <CountUp to={data.kpis.complianceCatches} />
          </div>
        </MagicBentoCard>

        <MagicBentoCard>
          <div className="flex items-center justify-between text-xs text-[var(--muted)]">
            <span>{t.dashboard.kpis.rewriteRate}</span>
            <RefreshCw className="h-4 w-4 text-[var(--highlight)]" />
          </div>
          <div className="font-display mt-3 text-4xl tabular-nums text-[var(--text)]">
            <CountUp to={data.kpis.rewriteRate} suffix="%" />
          </div>
        </MagicBentoCard>
      </MagicBento>

      {/* Sponsor Leaderboard */}
      <Card>
        <CardHeader className="flex flex-row items-center gap-2">
          <Award className="h-5 w-5 text-[var(--warning)]" />
          <CardTitle className="font-display text-xl uppercase tracking-wide">
            {t.dashboard.sponsorLeaderboard}
          </CardTitle>
        </CardHeader>
        <CardContent className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {sponsors.map((sp) => (
            <div
              key={sp.sponsor}
              className="rounded-[14px] border border-[var(--border)] bg-[var(--bg)] p-4 space-y-2.5"
            >
              <div className="flex items-center justify-between">
                <span className="font-semibold text-[var(--text)]">
                  {sp.sponsor}
                </span>
                <span className="font-mono text-xs tabular-nums text-[var(--primary)]">
                  {sp.complianceRate}% • {sp.publishedPosts} posts
                </span>
              </div>
              <div className="h-2.5 w-full overflow-hidden rounded-full bg-[var(--border)]">
                <motion.div
                  initial={prefersReduced ? false : { width: 0 }}
                  whileInView={{ width: `${sp.complianceRate}%` }}
                  viewport={{ once: true }}
                  transition={{ duration: 0.7, ease: "easeOut" }}
                  className="h-full rounded-full bg-gradient-to-r from-[var(--primary)] to-[var(--highlight)]"
                />
              </div>
            </div>
          ))}
        </CardContent>
      </Card>

      {/* Recharts */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="font-display text-xl uppercase tracking-wide">
              {t.dashboard.charts.postsPerWeek}
            </CardTitle>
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
                    borderRadius: "12px",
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
            <CardTitle className="font-display text-xl uppercase tracking-wide">
              {t.dashboard.charts.rejectionsByReason}
            </CardTitle>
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
                    borderRadius: "12px",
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

      {/* Live Play-by-Play Feed */}
      <Card>
        <CardHeader>
          <CardTitle className="font-display text-xl uppercase tracking-wide">
            {t.dashboard.liveFeed}
          </CardTitle>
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
                  <div className="flex flex-wrap items-center justify-between gap-3 rounded-[14px] border border-[var(--border)] bg-[var(--bg)] px-4 py-3">
                    <div className="flex items-center gap-3">
                      <span className="h-2.5 w-2.5 rounded-full bg-[var(--primary)]" />
                      <div>
                        <div className="text-sm font-medium text-[var(--text)]">
                          {ev.actor} •{" "}
                          <span className="font-mono text-xs font-semibold text-[var(--primary)]">
                            {ev.action}
                          </span>
                        </div>
                        <div className="font-mono text-xs text-[var(--muted)]">
                          {ev.entity}
                          {ev.entity_id ? ` (${ev.entity_id.slice(0, 8)}...)` : ""}
                        </div>
                      </div>
                    </div>
                    <span className="font-mono text-xs tabular-nums text-[var(--muted)]">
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
