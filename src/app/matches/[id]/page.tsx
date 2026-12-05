"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { motion, useReducedMotion } from "framer-motion";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  FileCode2,
  PackageCheck,
  Zap,
} from "lucide-react";
import { toast } from "sonner";
import { useI18n } from "@/lib/i18n/context";
import { useRealtimeFeed } from "@/hooks/use-realtime-feed";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { ScoreboardCard } from "@/components/sport/scoreboard-card";
import { StudioMascot } from "@/components/sport/studio-mascot";
import type { HydratedPackage, MatchRecord } from "@/lib/supabase/types";

export default function MatchDetailPage() {
  const params = useParams<{ id: string }>();
  const { t } = useI18n();
  const prefersReduced = useReducedMotion();
  const [match, setMatch] = useState<MatchRecord | null>(null);
  const [hydratedPkg, setHydratedPkg] = useState<HydratedPackage | null>(null);
  const [loading, setLoading] = useState(true);

  const loadDetail = useCallback(async () => {
    try {
      const res = await fetch(`/api/matches/${params.id}`, { cache: "no-store" });
      if (!res.ok) throw new Error("Match not found");
      const json = await res.json();
      setMatch(json.match);
      setHydratedPkg(json.hydratedPackage);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to load match");
    } finally {
      setLoading(false);
    }
  }, [params.id]);

  useEffect(() => {
    void loadDetail();
  }, [loadDetail]);

  useRealtimeFeed(loadDetail);

  if (loading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-44 w-full rounded-[20px]" />
        <Skeleton className="h-32 w-full rounded-[18px]" />
        <Skeleton className="h-80 w-full rounded-[18px]" />
      </div>
    );
  }

  if (!match) {
    return (
      <Card>
        <CardContent className="flex flex-col items-center py-12 text-center">
          <StudioMascot size={110} mood="alert" />
          <p className="mt-3 text-sm text-[var(--muted)]">{t.common.empty}</p>
        </CardContent>
      </Card>
    );
  }

  const pkgStatus = hydratedPkg?.pkg.status ?? "drafting";
  const isApprovedOrPublished =
    pkgStatus === "approved" || pkgStatus === "published";
  const activeIndex = isApprovedOrPublished ? 5 : 5;
  const progressPct = isApprovedOrPublished ? 100 : 88;

  const stages = [
    { id: "researcher", title: t.matches.stages.researcher, code: "WF2.1", done: true },
    { id: "writer", title: t.matches.stages.writer, code: "WF2.2", done: true },
    { id: "compliance", title: t.matches.stages.compliance, code: "WF2.3", done: true },
    {
      id: "validator",
      title: t.matches.stages.validator,
      code: `R${hydratedPkg?.pkg.rewrite_rounds ?? 0}`,
      done: true,
    },
    { id: "designer", title: t.matches.stages.designer, code: "WF2.5", done: true },
    {
      id: "awaiting",
      title: t.matches.stages.awaiting,
      code: "VAR",
      done: isApprovedOrPublished,
    },
  ];

  return (
    <div className="space-y-6">
      <Button asChild variant="ghost" size="sm" className="px-0">
        <Link href="/matches">
          <ArrowLeft className="h-4 w-4 rtl:rotate-180" />
          <span>{t.common.back}</span>
        </Link>
      </Button>

      <ScoreboardCard
        match={match}
        pkg={hydratedPkg?.pkg ?? null}
        compact
      />

      {/* Horizontal Play-by-Play Timeline with Animated Progress Runner */}
      <Card>
        <CardHeader>
          <CardTitle className="font-display text-xl uppercase tracking-wide">
            {t.matches.timelineTitle}
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-5">
          <div className="relative h-2.5 w-full overflow-hidden rounded-full bg-[var(--border)]">
            <motion.div
              initial={prefersReduced ? false : { width: "10%" }}
              animate={{ width: `${progressPct}%` }}
              transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
              className="relative h-full rounded-full bg-gradient-to-r from-[var(--primary)] via-[var(--accent)] to-[var(--highlight)]"
            >
              <span className="absolute end-0 top-1/2 h-4 w-4 -translate-y-1/2 rounded-full bg-white shadow ring-2 ring-[var(--primary)]" />
            </motion.div>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
            {stages.map((st, idx) => (
              <div
                key={st.id}
                className={`rounded-[14px] border p-3.5 transition-colors ${
                  st.done
                    ? "border-[var(--primary)]/40 bg-[color-mix(in_srgb,var(--primary)_8%,var(--bg))]"
                    : idx === activeIndex
                      ? "border-[var(--warning)]/60 bg-[color-mix(in_srgb,var(--warning)_10%,var(--bg))]"
                      : "border-[var(--border)] bg-[var(--bg)]"
                }`}
              >
                <div className="flex items-center justify-between">
                  <span
                    className={`inline-flex h-6 w-6 items-center justify-center rounded-full text-xs font-bold ${
                      st.done
                        ? "bg-[var(--primary)] text-white"
                        : "bg-[var(--warning)] text-[#0B1F1B]"
                    }`}
                  >
                    {st.done ? <Check className="h-3.5 w-3.5" /> : <Zap className="h-3.5 w-3.5" />}
                  </span>
                  <span className="font-mono text-[10px] text-[var(--muted)]">
                    {st.code}
                  </span>
                </div>
                <div className="mt-2 text-xs font-semibold text-[var(--text)]">
                  {st.title}
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader className="flex flex-row items-center gap-2">
            <FileCode2 className="h-5 w-5 text-[var(--primary)]" />
            <CardTitle className="font-display text-xl uppercase tracking-wide">
              {t.matches.payloadTitle}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <pre className="max-h-96 overflow-auto rounded-[14px] border border-[var(--border)] bg-[var(--bg)] p-4 font-mono text-xs leading-relaxed text-[var(--text)]">
              {JSON.stringify(match.payload, null, 2)}
            </pre>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center gap-2">
            <PackageCheck className="h-5 w-5 text-[var(--accent)]" />
            <CardTitle className="font-display text-xl uppercase tracking-wide">
              {t.matches.generatedPackage}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {hydratedPkg ? (
              <>
                <div className="grid grid-cols-2 gap-3 text-sm">
                  <div className="rounded-[12px] border border-[var(--border)] bg-[var(--bg)] p-3">
                    <div className="text-xs text-[var(--muted)]">Package ID</div>
                    <div className="mt-1 truncate font-mono text-xs">
                      {hydratedPkg.pkg.id}
                    </div>
                  </div>
                  <div className="rounded-[12px] border border-[var(--border)] bg-[var(--bg)] p-3">
                    <div className="text-xs text-[var(--muted)]">Fair Play Rewrites</div>
                    <div className="mt-1 font-mono text-sm font-semibold tabular-nums">
                      {hydratedPkg.pkg.rewrite_rounds} / 2
                    </div>
                  </div>
                  <div className="rounded-[12px] border border-[var(--border)] bg-[var(--bg)] p-3">
                    <div className="text-xs text-[var(--muted)]">Bilingual Variants</div>
                    <div className="mt-1 font-mono text-sm font-semibold tabular-nums">
                      {hydratedPkg.variants.length}
                    </div>
                  </div>
                  <div className="rounded-[12px] border border-[var(--border)] bg-[var(--bg)] p-3">
                    <div className="text-xs text-[var(--muted)]">Grounded Claims</div>
                    <div className="mt-1 font-mono text-sm font-semibold tabular-nums">
                      {hydratedPkg.claims.filter((c) => c.verified).length} /{" "}
                      {hydratedPkg.claims.length}
                    </div>
                  </div>
                </div>

                <Button asChild className="w-full">
                  <Link href={`/packages/${hydratedPkg.pkg.id}`}>
                    <span>{t.matches.openPackage}</span>
                    <ArrowRight className="h-4 w-4 rtl:rotate-180" />
                  </Link>
                </Button>
              </>
            ) : (
              <p className="text-sm text-[var(--muted)]">{t.common.empty}</p>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
