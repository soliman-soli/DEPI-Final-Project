"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowRight, Swords } from "lucide-react";
import { toast } from "sonner";
import { useI18n } from "@/lib/i18n/context";
import { isSupabaseBrowserConfigured } from "@/lib/supabase/client";
import { useRealtimeFeed } from "@/hooks/use-realtime-feed";
import { getClientMatchDetail } from "@/lib/data/demo-persistence";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Scoreboard } from "@/components/studio/scoreboard";
import { JsonViewer } from "@/components/studio/json-viewer";
import { Timeline, type TimelineStep } from "@/components/studio/timeline";
import { EmptyState } from "@/components/studio/empty-state";
import { ErrorState } from "@/components/studio/error-state";
import { PageHeader } from "@/components/studio/page-header";
import type { HydratedPackage, MatchRecord } from "@/lib/supabase/types";

export default function MatchDetailPage() {
  const params = useParams<{ id: string }>();
  const { t } = useI18n();
  const [match, setMatch] = useState<MatchRecord | null>(null);
  const [hydratedPkg, setHydratedPkg] = useState<HydratedPackage | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const loadDetail = useCallback(async () => {
    setErrorMsg(null);
    try {
      if (!isSupabaseBrowserConfigured()) {
        const local = getClientMatchDetail(params.id);
        if (local.match) {
          setMatch(local.match);
          setHydratedPkg(local.hydratedPackage);
          setLoading(false);
          return;
        }
      }
      const res = await fetch(`/api/matches/${params.id}`, { cache: "no-store" });
      if (!res.ok) throw new Error("Match not found");
      const json = await res.json();
      setMatch(json.match);
      setHydratedPkg(json.hydratedPackage);
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Failed to load match";
      setErrorMsg(msg);
      toast.error(msg);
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
        <Skeleton className="h-40 w-full" />
        <Skeleton className="h-80 w-full" />
      </div>
    );
  }

  if (errorMsg) {
    return <ErrorState message={errorMsg} onRetry={loadDetail} />;
  }

  if (!match) {
    return (
      <EmptyState
        icon={<Swords className="h-4 w-4" />}
        message={t.common.empty}
        action={
          <Button asChild variant="secondary" size="sm">
            <Link href="/matches">{t.common.back}</Link>
          </Button>
        }
      />
    );
  }

  const pkgStatus = hydratedPkg?.pkg.status ?? "drafting";
  const isApprovedOrPublished =
    pkgStatus === "approved" || pkgStatus === "published";

  const steps: TimelineStep[] = [
    { id: "researcher", label: t.matches.stages.researcher, meta: "Completed", status: "done" },
    { id: "writer", label: t.matches.stages.writer, meta: "EN + ar-eg", status: "done" },
    { id: "compliance", label: t.matches.stages.compliance, meta: "Playbook RAG", status: "done" },
    {
      id: "validator",
      label: t.matches.stages.validator,
      meta: `Round ${hydratedPkg?.pkg.rewrite_rounds ?? 0}/2`,
      status: "done",
    },
    { id: "designer", label: t.matches.stages.designer, meta: "Brief + IP", status: "done" },
    {
      id: "awaiting",
      label: t.matches.stages.awaiting,
      meta: pkgStatus.replace("_", " "),
      status: isApprovedOrPublished ? "done" : "current",
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title={`${match.payload.teams.home.name} vs ${match.payload.teams.away.name}`}
        subtitle={`${match.external_id} · ${match.payload.league} · ${match.payload.sponsor}`}
        backHref="/matches"
        backLabel={t.common.back}
        actions={
          hydratedPkg ? (
            <Button asChild size="sm">
              <Link href={`/packages/${hydratedPkg.pkg.id}`}>
                <span>{t.matches.openPackage}</span>
                <ArrowRight className="h-3.5 w-3.5 rtl:rotate-180" />
              </Link>
            </Button>
          ) : null
        }
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-7">
          <Scoreboard match={match} pkg={hydratedPkg?.pkg ?? null} />
          <JsonViewer data={match.payload} title={t.matches.payloadTitle} />
        </div>

        <div className="space-y-6 lg:col-span-5">
          <Card>
            <CardHeader>
              <CardTitle>{t.matches.timelineTitle}</CardTitle>
            </CardHeader>
            <CardContent>
              <Timeline steps={steps} />
            </CardContent>
          </Card>

          {hydratedPkg ? (
            <Card>
              <CardHeader>
                <CardTitle>{t.matches.generatedPackage}</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3 text-[13px]">
                <div className="flex justify-between">
                  <span className="text-[var(--text-2)]">Package ID</span>
                  <span className="font-mono text-[12px] text-[var(--text)]">
                    {hydratedPkg.pkg.id.slice(0, 13)}...
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[var(--text-2)]">Bilingual variants</span>
                  <span className="font-mono tabular-nums text-[var(--text)]">
                    {hydratedPkg.variants.length}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[var(--text-2)]">Grounded claims</span>
                  <span className="font-mono tabular-nums text-[var(--text)]">
                    {hydratedPkg.claims.filter((c) => c.verified).length}/
                    {hydratedPkg.claims.length}
                  </span>
                </div>
              </CardContent>
            </Card>
          ) : null}
        </div>
      </div>
    </div>
  );
}
