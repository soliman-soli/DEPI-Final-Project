"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { CalendarClock, Clock, ExternalLink } from "lucide-react";
import { toast } from "sonner";
import { useI18n } from "@/lib/i18n/context";
import { isSupabaseBrowserConfigured } from "@/lib/supabase/client";
import { getMatchTeams } from "@/lib/football/dossier";
import { useRealtimeFeed } from "@/hooks/use-realtime-feed";
import {
  listClientOutboxEvents,
  listClientPackagesHydrated,
} from "@/lib/data/demo-persistence";
import type { HydratedPackage } from "@/lib/supabase/types";
import type { OutboxEventRecord, SocialPostPayload } from "@/lib/outbox/types";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/studio/empty-state";
import { ErrorState } from "@/components/studio/error-state";
import { PageHeader } from "@/components/studio/page-header";
import { StatusPill } from "@/components/status-badge";

export default function SchedulePage() {
  const { t, lang } = useI18n();
  const tr = (en: string, ar: string) => (lang === "ar" ? ar : en);

  const [packages, setPackages] = useState<HydratedPackage[]>([]);
  const [socialEvents, setSocialEvents] = useState<OutboxEventRecord<SocialPostPayload>[]>([]);
  const [matchFilter, setMatchFilter] = useState<string>("all");
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const loadSchedule = useCallback(async () => {
    setErrorMsg(null);
    try {
      if (!isSupabaseBrowserConfigured()) {
        setPackages(listClientPackagesHydrated());
        const outbox = listClientOutboxEvents({ type: "social.post" }) as OutboxEventRecord<SocialPostPayload>[];
        setSocialEvents(outbox);
        setLoading(false);
        return;
      }

      const [pRes, oRes] = await Promise.all([
        fetch("/api/packages", { cache: "no-store" }),
        fetch("/api/outbox?type=social.post", { cache: "no-store" }),
      ]);
      if (!pRes.ok) throw new Error("Failed to load scheduled moments");
      const pJson = await pRes.json();
      setPackages(pJson.items ?? []);
      if (oRes.ok) {
        const oJson = await oRes.json();
        setSocialEvents(oJson.items ?? []);
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Failed to load schedule";
      setErrorMsg(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadSchedule();
  }, [loadSchedule]);

  useRealtimeFeed(loadSchedule);

  const outboxByPkg = useMemo(() => {
    const map = new Map<string, OutboxEventRecord<SocialPostPayload>>();
    for (const ev of socialEvents) {
      if (ev.package_id && !map.has(ev.package_id)) {
        map.set(ev.package_id, ev);
      }
    }
    return map;
  }, [socialEvents]);

  const matchOptions = useMemo(() => {
    const map = new Map<string, string>();
    for (const item of packages) {
      const { home, away } = getMatchTeams(item.match.payload);
      map.set(item.match.external_id, `${home.name} vs ${away.name} (${item.match.external_id})`);
    }
    return Array.from(map.entries());
  }, [packages]);

  const timelineItems = useMemo(() => {
    return packages
      .filter((item) => matchFilter === "all" || item.match.external_id === matchFilter)
      .sort((a, b) =>
        (a.moment?.scheduled_for ?? a.pkg.created_at).localeCompare(
          b.moment?.scheduled_for ?? b.pkg.created_at
        )
      );
  }, [packages, matchFilter]);

  return (
    <div className="space-y-6">
      <PageHeader
        title={t.schedule.title}
        subtitle={t.schedule.subtitle}
        actions={
          <div className="flex items-center gap-2 rounded-md border border-[var(--border)] bg-[var(--panel)] px-3 py-1.5 text-xs text-[var(--text-2)]">
            <Clock className="h-3.5 w-3.5 text-[var(--accent)]" />
            <span>{t.schedule.cadenceNote}</span>
          </div>
        }
      />

      {errorMsg ? (
        <ErrorState message={errorMsg} onRetry={loadSchedule} retryLabel={t.common.retry} />
      ) : (
        <Card>
          <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <CardTitle>{tr("Moment release queue", "جدول نشر اللحظات")}</CardTitle>
            <select
              aria-label={t.schedule.matchFilter}
              value={matchFilter}
              onChange={(e) => setMatchFilter(e.target.value)}
              className="flex h-9 w-full max-w-xs rounded-[6px] border border-[var(--border-strong)] bg-[var(--panel)] px-3 text-[13px] text-[var(--text)]"
            >
              <option value="all">{t.common.all}</option>
              {matchOptions.map(([extId, label]) => (
                <option key={extId} value={extId}>
                  {label}
                </option>
              ))}
            </select>
          </CardHeader>
          <CardContent>
            {loading ? (
              <Skeleton className="h-64 w-full" />
            ) : timelineItems.length === 0 ? (
              <EmptyState
                icon={<CalendarClock className="h-4 w-4" />}
                message={t.schedule.empty}
                action={
                  <Link href="/story">
                    <Button>{t.library.openStory}</Button>
                  </Link>
                }
              />
            ) : (
              <div className="divide-y divide-[var(--border)] rounded-lg border border-[var(--border)]">
                {timelineItems.map((item) => {
                  const { home, away } = getMatchTeams(item.match.payload);
                  const outbox = outboxByPkg.get(item.pkg.id);
                  const scheduledTime = item.moment?.scheduled_for ?? item.pkg.created_at;

                  let scheduleStateLabel: string = t.schedule.waitingApproval;
                  let scheduleStatusKey: string = item.pkg.status;

                  if (outbox) {
                    scheduleStateLabel = outbox.simulated
                      ? t.schedule.simulatedStatus
                      : t.schedule.publishedStatus;
                    scheduleStatusKey = "published";
                  } else if (item.pkg.status === "published") {
                    scheduleStateLabel = t.schedule.publishedStatus;
                    scheduleStatusKey = "published";
                  } else if (item.pkg.status === "approved") {
                    scheduleStateLabel = `${t.schedule.approvedScheduled} · ${new Date(scheduledTime).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}`;
                    scheduleStatusKey = "approved";
                  } else if (item.pkg.status === "rejected") {
                    scheduleStatusKey = item.pkg.status;
                    scheduleStateLabel = item.pkg.status;
                  }

                  return (
                    <div
                      key={item.pkg.id}
                      className="flex flex-wrap items-center justify-between gap-4 px-4 py-3.5"
                    >
                      <div className="min-w-0 space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-mono text-xs font-semibold text-[var(--accent)]">
                            {new Date(scheduledTime).toLocaleString()}
                          </span>
                          <Badge variant="outline">{item.moment?.kind ?? "moment"}</Badge>
                          {typeof item.moment?.minute === "number" && (
                            <span className="font-mono text-xs text-[var(--text-2)]">
                              {item.moment.minute}&apos;
                            </span>
                          )}
                          <span className="font-mono text-[11px] text-[var(--text-3)]">
                            {item.match.external_id}
                          </span>
                        </div>
                        <div className="text-sm font-semibold text-[var(--text)]">
                          {item.moment?.title ?? item.match.external_id}
                        </div>
                        <div className="text-xs text-[var(--text-2)]">
                          {home.name} vs {away.name} · {item.match.payload.sponsor}
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <StatusPill status={scheduleStatusKey} label={scheduleStateLabel} />
                        <Link href={outbox ? "/social" : "/approvals"}>
                          <Button size="sm" variant="secondary">
                            <ExternalLink className="h-3.5 w-3.5" />
                            <span>{outbox ? t.nav.social : t.nav.approvals}</span>
                          </Button>
                        </Link>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
