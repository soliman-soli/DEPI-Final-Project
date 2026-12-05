"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft, ArrowRight, FileCode2, PackageCheck } from "lucide-react";
import { toast } from "sonner";
import { useI18n } from "@/lib/i18n/context";
import { useRealtimeFeed } from "@/hooks/use-realtime-feed";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { StatusBadge } from "@/components/status-badge";
import { StepperFlow, type StepItem } from "@/components/react-bits/stepper-flow";
import type { HydratedPackage, MatchRecord } from "@/lib/supabase/types";

export default function MatchDetailPage() {
  const params = useParams<{ id: string }>();
  const { t } = useI18n();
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
        <Skeleton className="h-10 w-72" />
        <Skeleton className="h-32 w-full" />
        <Skeleton className="h-80 w-full" />
      </div>
    );
  }

  if (!match) {
    return (
      <Card>
        <CardContent className="py-12 text-center text-[var(--muted)]">
          {t.common.empty}
        </CardContent>
      </Card>
    );
  }

  const pkgStatus = hydratedPkg?.pkg.status ?? "drafting";
  const isApprovedOrPublished =
    pkgStatus === "approved" || pkgStatus === "published";

  const steps: StepItem[] = [
    { id: "researcher", title: t.matches.stages.researcher, status: "done", badge: "WF2.1" },
    { id: "writer", title: t.matches.stages.writer, status: "done", badge: "WF2.2" },
    { id: "compliance", title: t.matches.stages.compliance, status: "done", badge: "WF2.3" },
    {
      id: "validator",
      title: t.matches.stages.validator,
      status: "done",
      badge: `R${hydratedPkg?.pkg.rewrite_rounds ?? 0}`,
    },
    { id: "designer", title: t.matches.stages.designer, status: "done", badge: "WF2.5" },
    {
      id: "awaiting",
      title: t.matches.stages.awaiting,
      status: isApprovedOrPublished ? "done" : "active",
      badge: "WF3",
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <Button asChild variant="ghost" size="sm" className="px-0">
            <Link href="/matches">
              <ArrowLeft className="h-4 w-4 rtl:rotate-180" />
              <span>{t.common.back}</span>
            </Link>
          </Button>
          <h1 className="text-2xl font-bold text-[var(--text)]">
            {match.payload.teams.home.name} {match.payload.teams.home.score} —{" "}
            {match.payload.teams.away.score} {match.payload.teams.away.name}
          </h1>
          <div className="flex flex-wrap items-center gap-2 font-mono text-xs text-[var(--muted)]">
            <span>{match.external_id}</span>
            <span>•</span>
            <span>{match.payload.league}</span>
            <span>•</span>
            <span>Sponsor: {match.payload.sponsor}</span>
          </div>
        </div>
        <StatusBadge status={pkgStatus} />
      </div>

      {/* Stage Timeline */}
      <Card>
        <CardHeader>
          <CardTitle>{t.matches.timelineTitle}</CardTitle>
        </CardHeader>
        <CardContent>
          <StepperFlow steps={steps} />
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Verified Payload JSON */}
        <Card>
          <CardHeader className="flex flex-row items-center gap-2">
            <FileCode2 className="h-5 w-5 text-[var(--primary)]" />
            <CardTitle>{t.matches.payloadTitle}</CardTitle>
          </CardHeader>
          <CardContent>
            <pre className="max-h-96 overflow-auto rounded-[10px] border border-[var(--border)] bg-[var(--bg)] p-4 font-mono text-xs leading-relaxed text-[var(--text)]">
              {JSON.stringify(match.payload, null, 2)}
            </pre>
          </CardContent>
        </Card>

        {/* Generated Package Card */}
        <Card>
          <CardHeader className="flex flex-row items-center gap-2">
            <PackageCheck className="h-5 w-5 text-[var(--accent)]" />
            <CardTitle>{t.matches.generatedPackage}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {hydratedPkg ? (
              <>
                <div className="grid grid-cols-2 gap-3 text-sm">
                  <div className="rounded-[10px] border border-[var(--border)] bg-[var(--bg)] p-3">
                    <div className="text-xs text-[var(--muted)]">Package ID</div>
                    <div className="mt-1 truncate font-mono text-xs">
                      {hydratedPkg.pkg.id}
                    </div>
                  </div>
                  <div className="rounded-[10px] border border-[var(--border)] bg-[var(--bg)] p-3">
                    <div className="text-xs text-[var(--muted)]">Rewrite Rounds</div>
                    <div className="mt-1 font-mono text-sm font-semibold">
                      {hydratedPkg.pkg.rewrite_rounds} / 2
                    </div>
                  </div>
                  <div className="rounded-[10px] border border-[var(--border)] bg-[var(--bg)] p-3">
                    <div className="text-xs text-[var(--muted)]">Bilingual Variants</div>
                    <div className="mt-1 font-mono text-sm font-semibold">
                      {hydratedPkg.variants.length}
                    </div>
                  </div>
                  <div className="rounded-[10px] border border-[var(--border)] bg-[var(--bg)] p-3">
                    <div className="text-xs text-[var(--muted)]">Grounded Claims</div>
                    <div className="mt-1 font-mono text-sm font-semibold">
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
