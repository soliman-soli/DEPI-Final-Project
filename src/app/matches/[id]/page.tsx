"use client";

import { use, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, CalendarClock, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { useI18n } from "@/lib/i18n/context";
import { isSupabaseBrowserConfigured } from "@/lib/supabase/client";
import { getClientMatchDetail } from "@/lib/data/demo-persistence";
import type { ContentPackageRecord, HydratedPackage, MatchRecord } from "@/lib/supabase/types";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/studio/empty-state";
import { ErrorState } from "@/components/studio/error-state";
import { PageHeader } from "@/components/studio/page-header";
import { Scoreboard } from "@/components/studio/scoreboard";
import { JsonViewer } from "@/components/studio/json-viewer";
import { StatusBadge } from "@/components/status-badge";

interface MatchDetailPayload {
  match: MatchRecord;
  pkg: ContentPackageRecord | null;
  packages?: HydratedPackage[];
}

export default function MatchDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const { t, lang } = useI18n();
  const tr = (en: string, ar: string) => (lang === "ar" ? ar : en);

  const [detail, setDetail] = useState<MatchDetailPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const loadDetail = useCallback(async () => {
    setErrorMsg(null);
    try {
      if (!isSupabaseBrowserConfigured()) {
        const local = getClientMatchDetail(id);
        setDetail(local.match ? { match: local.match, pkg: local.pkg, packages: local.packages } : null);
        setLoading(false);
        return;
      }

      const res = await fetch(`/api/matches/${id}`, { cache: "no-store" });
      if (!res.ok) throw new Error("Match not found");
      const json = await res.json();
      setDetail(json.data ?? null);
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Failed to load match";
      setErrorMsg(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    void loadDetail();
  }, [loadDetail]);

  if (loading) return <Skeleton className="h-96 w-full" />;
  if (errorMsg || !detail) {
    return (
      <div className="space-y-4">
        <Link href="/matchday?tab=matches">
          <Button variant="ghost" size="sm">
            <ArrowLeft className="h-4 w-4" />
            <span>{t.common.back}</span>
          </Button>
        </Link>
        <ErrorState message={errorMsg ?? "Match not found"} onRetry={loadDetail} />
      </div>
    );
  }

  const { match, packages = [] } = detail;
  const events = match.payload.events ?? [];

  return (
    <div className="space-y-6">
      <PageHeader
        title={match.external_id}
        subtitle={match.payload.league}
        actions={
          <div className="flex flex-wrap gap-2">
            <Link href="/matchday?tab=matches">
              <Button variant="ghost" size="sm">
                <ArrowLeft className="h-4 w-4" />
                <span>{t.common.back}</span>
              </Button>
            </Link>
            <Link href={`/matchday?tab=story&external_id=${encodeURIComponent(match.external_id)}`}>
              <Button size="sm">
                <Sparkles className="h-3.5 w-3.5" />
                <span>{t.library.openStory}</span>
              </Button>
            </Link>
          </div>
        }
      />

      <Scoreboard match={match} pkg={detail.pkg} />

      {/* Moment Packages */}
      <Card>
        <CardHeader>
          <CardTitle>{t.matches.generatedPackage}</CardTitle>
        </CardHeader>
        <CardContent>
          {packages.length === 0 ? (
            <EmptyState
              icon={<CalendarClock className="h-4 w-4" />}
              message={tr(
                "No moment packages created for this match yet. Run Match Story to draft moments.",
                "لم يتم إنشاء لحظات لهذه المباراة بعد."
              )}
            />
          ) : (
            <div className="divide-y divide-[var(--border)] rounded-lg border border-[var(--border)]">
              {packages.map((hp) => (
                <div
                  key={hp.pkg.id}
                  className="flex flex-wrap items-center justify-between gap-3 px-4 py-3"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge variant="outline">{hp.moment?.kind ?? "moment"}</Badge>
                      {typeof hp.moment?.minute === "number" && (
                        <span className="font-mono text-xs font-semibold text-[var(--accent)]">
                          {hp.moment.minute}&apos;
                        </span>
                      )}
                      {hp.moment?.scheduled_for && (
                        <span className="font-mono text-[11px] text-[var(--text-3)]">
                          {new Date(hp.moment.scheduled_for).toLocaleString()}
                        </span>
                      )}
                    </div>
                    <div className="text-sm font-medium text-[var(--text)]">
                      {hp.moment?.title ?? hp.pkg.id.slice(0, 8)}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <StatusBadge status={hp.pkg.status} />
                    <Link href={`/packages/${hp.pkg.id}`}>
                      <Button size="sm" variant="secondary">
                        {t.matches.openPackage}
                      </Button>
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Match Events Timeline */}
      {events.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>{tr("Match events dossier", "أحداث المباراة الموثقة")}</CardTitle>
          </CardHeader>
          <CardContent className="divide-y divide-[var(--border)]">
            {events.map((ev, idx) => (
              <div
                key={ev.id ?? idx}
                className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-xs"
              >
                <div className="flex items-center gap-2">
                  <span className="font-mono font-semibold text-[var(--accent)]">
                    {ev.minute}
                    {ev.extra ? `+${ev.extra}` : ""}&apos;
                  </span>
                  <Badge variant="outline">{ev.type}</Badge>
                  <span className="font-medium text-[var(--text)]">{ev.player}</span>
                  {ev.assist && (
                    <span className="text-[var(--text-2)]">({ev.assist})</span>
                  )}
                </div>
                <span className="text-[var(--text-3)]">
                  {ev.team} · {ev.detail}
                </span>
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      {/* Raw Verified Dossier JSON */}
      <Card>
        <CardHeader>
          <CardTitle>{t.matches.payloadTitle}</CardTitle>
        </CardHeader>
        <CardContent>
          <JsonViewer data={match.payload} title={t.matches.payloadTitle} />
        </CardContent>
      </Card>
    </div>
  );
}
