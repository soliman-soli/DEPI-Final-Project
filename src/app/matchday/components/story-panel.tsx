"use client";

import { Suspense, useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { CalendarClock, CheckSquare, Library, Play } from "lucide-react";
import { toast } from "sonner";
import { useI18n } from "@/lib/i18n/context";
import { isSupabaseBrowserConfigured } from "@/lib/supabase/client";
import { getMatchScore, getMatchTeams } from "@/lib/football/dossier";
import { emitStudioRefresh, useRealtimeFeed } from "@/hooks/use-realtime-feed";
import {
  listClientMatchesWithPackages,
  listClientPackagesHydrated,
} from "@/lib/data/demo-persistence";
import type { HydratedPackage, MatchRecord, PipelineRunRecord } from "@/lib/supabase/types";
import type { PlannedMomentItem } from "@/app/api/story/start/route";
import type { ExecutionTraceStep } from "@/lib/trace/types";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/studio/empty-state";
import { ErrorState } from "@/components/studio/error-state";
import { PageHeader } from "@/components/studio/page-header";
import { ExecutionTrace } from "@/components/studio/execution-trace";
import { TacticalNetwork } from "@/components/studio/tactical-network/tactical-network";
import { StatusPill } from "@/components/status-badge";

function StoryPlannerInner() {
  const searchParams = useSearchParams();
  const initialExternalId = searchParams.get("external_id") ?? "";

  const { t, lang } = useI18n();
  const tr = (en: string, ar: string) => (lang === "ar" ? ar : en);

  const [matches, setMatches] = useState<MatchRecord[]>([]);
  const [packages, setPackages] = useState<HydratedPackage[]>([]);
  const [selectedExternalId, setSelectedExternalId] = useState<string>(initialExternalId);
  const [intervalMinutes, setIntervalMinutes] = useState<number>(10);
  const [startInMinutes, setStartInMinutes] = useState<number>(1);
  const [maxMoments, setMaxMoments] = useState<number>(8);

  const [submitting, setSubmitting] = useState(false);
  const [plannedMoments, setPlannedMoments] = useState<PlannedMomentItem[]>([]);
  const [pipelineRuns, setPipelineRuns] = useState<PipelineRunRecord[]>([]);
  const [momentsReadyCount, setMomentsReadyCount] = useState<number>(0);
  const [needsAttentionCount, setNeedsAttentionCount] = useState<number>(0);
  const [trace, setTrace] = useState<{ mode: "live" | "fallback"; steps: ExecutionTraceStep[] } | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (initialExternalId) {
      setSelectedExternalId(initialExternalId);
      setTrace(null);
      setPlannedMoments([]);
    }
  }, [initialExternalId]);

  const loadData = useCallback(async () => {
    try {
      if (!isSupabaseBrowserConfigured()) {
        const ms = listClientMatchesWithPackages().map((i) => i.match);
        setMatches(ms);
        setPackages(listClientPackagesHydrated());
        if (!selectedExternalId && ms[0]) {
          setSelectedExternalId(ms[0].external_id);
        }
        return;
      }

      const targetExt = selectedExternalId || initialExternalId;
      const [mRes, pRes, runRes] = await Promise.all([
        fetch("/api/matches", { cache: "no-store" }),
        fetch("/api/packages", { cache: "no-store" }),
        targetExt
          ? fetch(`/api/pipeline-runs?external_id=${encodeURIComponent(targetExt)}`, {
              cache: "no-store",
            })
          : Promise.resolve(null),
      ]);
      if (mRes.ok) {
        const mJson = await mRes.json();
        const ms: MatchRecord[] = (mJson.items ?? []).map((i: { match: MatchRecord }) => i.match);
        setMatches(ms);
        setSelectedExternalId((prev) => prev || initialExternalId || ms[0]?.external_id || "");
      }
      if (pRes.ok) {
        const pJson = await pRes.json();
        setPackages(pJson.items ?? []);
      }
      if (runRes && runRes.ok) {
        const rJson = (await runRes.json()) as {
          runs?: PipelineRunRecord[];
          momentsReadyCount?: number;
          needsAttentionCount?: number;
        };
        setPipelineRuns(rJson.runs ?? []);
        setMomentsReadyCount(rJson.momentsReadyCount ?? 0);
        setNeedsAttentionCount(rJson.needsAttentionCount ?? 0);
      }
    } catch {
      // ignore background polling error
    }
  }, [initialExternalId, selectedExternalId]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  useRealtimeFeed(loadData);

  // Poll every 4s while story moments are generating
  useEffect(() => {
    if (!selectedExternalId) return;
    const timer = window.setInterval(() => {
      void loadData();
    }, 4000);
    return () => window.clearInterval(timer);
  }, [loadData, selectedExternalId]);

  const matchPackages = useMemo(() => {
    return packages
      .filter((p) => p.match.external_id === selectedExternalId)
      .sort((a, b) =>
        (a.moment?.scheduled_for ?? a.pkg.created_at).localeCompare(
          b.moment?.scheduled_for ?? b.pkg.created_at
        )
      );
  }, [packages, selectedExternalId]);

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedExternalId) return;
    setSubmitting(true);
    setTrace(null);
    setPlannedMoments([]);
    setErrorMsg(null);
    try {
      const res = await fetch("/api/story/start", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          external_id: selectedExternalId,
          interval_minutes: intervalMinutes,
          start_in_minutes: startInMinutes,
          max_moments: maxMoments,
        }),
      });
      const json = (await res.json()) as {
        moments?: PlannedMomentItem[];
        steps?: ExecutionTraceStep[];
        error?: string;
      };
      if (!res.ok) throw new Error(json.error || "Failed to generate story");
      setPlannedMoments(json.moments ?? []);
      if (Array.isArray(json.steps)) {
        setTrace({ mode: "live", steps: json.steps });
      }
      toast.success(t.demo.completed);
      emitStudioRefresh("story_started");
      void loadData();
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Failed to generate story";
      setErrorMsg(msg);
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  };

  const readyReviewCount =
    momentsReadyCount > 0
      ? momentsReadyCount
      : matchPackages.filter((p) =>
          ["pending_review", "in_review", "changes_requested", "needs_attention"].includes(
            p.pkg.status
          )
        ).length;

  const latestRun = pipelineRuns[0] ?? null;

  return (
    <div className="space-y-6">
      <PageHeader
        title={t.story.title}
        subtitle={t.story.subtitle}
        actions={
          <div className="flex flex-wrap gap-2">
            <Link
              href={
                selectedExternalId
                  ? `/approvals?match=${encodeURIComponent(selectedExternalId)}`
                  : "/approvals"
              }
            >
              <Button variant="secondary" size="sm">
                <CheckSquare className="h-3.5 w-3.5" />
                <span>{t.story.openApprovals}</span>
              </Button>
            </Link>
            <Link href="/schedule">
              <Button variant="secondary" size="sm">
                <CalendarClock className="h-3.5 w-3.5" />
                <span>{t.story.openSchedule}</span>
              </Button>
            </Link>
          </div>
        }
      />

      {latestRun && (
        <div
          className={`flex flex-wrap items-center justify-between gap-3 rounded-lg border px-4 py-3 text-xs ${
            latestRun.status === "failed"
              ? "border-[var(--danger)]/50 bg-[var(--danger)]/10 text-[var(--danger-text)]"
              : latestRun.status === "needs_attention" || needsAttentionCount > 0
                ? "border-[var(--warning)]/50 bg-[var(--warning)]/10 text-[var(--warning)]"
                : "border-[var(--border)] bg-[var(--panel)] text-[var(--text-2)]"
          }`}
        >
          <div className="space-y-0.5">
            <div className="font-semibold text-[var(--text)]">
              {tr("Pipeline run", "حالة المسار")}:{" "}
              <span className="font-mono uppercase text-[var(--accent)]">
                {latestRun.status}
              </span>{" "}
              · {latestRun.current_step.replace(/_/g, " ")}
            </div>
            {latestRun.error && (
              <div className="text-[var(--danger-text)]">{latestRun.error}</div>
            )}
          </div>
          {readyReviewCount > 0 && (
            <Link
              href={`/approvals?match=${encodeURIComponent(selectedExternalId)}`}
            >
              <Button size="sm">
                <CheckSquare className="h-3.5 w-3.5" />
                <span>
                  {readyReviewCount}{" "}
                  {tr("moments ready for review", "لحظات جاهزة للمراجعة")}
                </span>
              </Button>
            </Link>
          )}
        </div>
      )}

      {!latestRun && readyReviewCount > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[var(--success)]/40 bg-[var(--panel)] px-4 py-3 text-xs">
          <span className="font-medium text-[var(--success-text)]">
            {readyReviewCount}{" "}
            {tr("moments ready for review", "لحظات جاهزة للمراجعة")}
          </span>
          <Link href={`/approvals?match=${encodeURIComponent(selectedExternalId)}`}>
            <Button size="sm">
              <CheckSquare className="h-3.5 w-3.5" />
              <span>{t.story.openApprovals}</span>
            </Button>
          </Link>
        </div>
      )}

      {matches.length === 0 ? (
        <EmptyState
          icon={<Library className="h-4 w-4" />}
          message={t.story.noImportedMatches}
          action={
            <Link href="/matchday?tab=library">
              <Button>{t.story.goToLibrary}</Button>
            </Link>
          }
        />
      ) : (
        <>
          <Card>
            <CardHeader>
              <CardTitle>{t.story.generateBtn}</CardTitle>
              <CardDescription>
                {tr(
                  "Dispatches event_type: match_story to N8N_INTAKE_WEBHOOK_URL (202 ack) and streams newly written package_moments via Realtime.",
                  "يرسل خطة القصة إلى n8n ويعرض اللحظات المولدة مباشرة."
                )}
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleGenerate} className="grid grid-cols-1 gap-4 md:grid-cols-5">
                <div className="md:col-span-2">
                  <label className="mb-1 block text-xs font-medium text-[var(--text-2)]">
                    {t.story.selectMatch}
                  </label>
                  <select
                    value={selectedExternalId}
                    disabled={submitting}
                    onChange={(e) => {
                      setSelectedExternalId(e.target.value);
                      setTrace(null);
                      setPlannedMoments([]);
                    }}
                    className="flex h-9 w-full rounded-[6px] border border-[var(--border-strong)] bg-[var(--panel)] px-3 text-[13px] text-[var(--text)]"
                  >
                    {matches.map((m) => {
                      const { home, away } = getMatchTeams(m.payload);
                      const score = getMatchScore(m.payload);
                      return (
                        <option key={m.id} value={m.external_id}>
                          {home.name} {score.home}-{score.away} {away.name} ({m.external_id})
                        </option>
                      );
                    })}
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-medium text-[var(--text-2)]">
                    {t.story.intervalMinutes}
                  </label>
                  <Input
                    type="number"
                    min={1}
                    max={1440}
                    value={intervalMinutes}
                    onChange={(e) => setIntervalMinutes(Number(e.target.value) || 10)}
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-medium text-[var(--text-2)]">
                    {t.story.startInMinutes}
                  </label>
                  <Input
                    type="number"
                    min={0}
                    max={1440}
                    value={startInMinutes}
                    onChange={(e) => setStartInMinutes(Number(e.target.value) || 0)}
                  />
                </div>

                <div className="flex flex-col justify-between gap-2">
                  <div>
                    <label className="mb-1 block text-xs font-medium text-[var(--text-2)]">
                      {t.story.maxMoments}
                    </label>
                    <Input
                      type="number"
                      min={1}
                      max={12}
                      value={maxMoments}
                      onChange={(e) => setMaxMoments(Number(e.target.value) || 8)}
                    />
                  </div>
                </div>

                <div className="md:col-span-5 flex justify-end">
                  <Button type="submit" disabled={submitting || !selectedExternalId}>
                    <Play className="h-4 w-4" />
                    <span>{submitting ? t.story.generating : t.story.generateBtn}</span>
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>

          {errorMsg && <ErrorState message={errorMsg} />}

          {/* Chronological Planned + Live Moments Timeline */}
          <Card>
            <CardHeader>
              <CardTitle>{t.story.timelineTitle}</CardTitle>
              <CardDescription>
                {tr(
                  "Shows live database package_moments as n8n completes drafting and illustration.",
                  "يعرض اللحظات المخططة والمنشورة في قاعدة البيانات فور جاهزيتها."
                )}
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              {matchPackages.length === 0 && plannedMoments.length === 0 ? (
                <EmptyState
                  icon={<CalendarClock className="h-4 w-4" />}
                  message={tr(
                    "No moments recorded yet for this match. Submit the form above to generate a story plan.",
                    "لا توجد لحظات مسجلة لهذه المباراة بعد."
                  )}
                />
              ) : (
                <div className="divide-y divide-[var(--border)] rounded-lg border border-[var(--border)]">
                  {(matchPackages.length > 0
                    ? matchPackages.map((hp) => ({
                        id: hp.pkg.id,
                        kind: hp.moment?.kind ?? "moment",
                        minute: hp.moment?.minute ?? null,
                        title: hp.moment?.title ?? hp.match.external_id,
                        scheduled_for: hp.moment?.scheduled_for ?? null,
                        status: hp.pkg.status,
                        package_id: hp.pkg.id,
                      }))
                    : plannedMoments
                  ).map((item) => (
                    <div
                      key={item.id}
                      className="flex flex-wrap items-center justify-between gap-3 px-4 py-3"
                    >
                      <div className="min-w-0 space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <Badge variant="outline">{item.kind}</Badge>
                          {item.minute !== null && (
                            <span className="rounded bg-[var(--elevated)] px-1.5 py-0.5 font-mono text-[11px] font-semibold text-[var(--accent)]">
                              {item.minute}&apos;
                            </span>
                          )}
                          {item.scheduled_for && (
                            <span className="font-mono text-[11px] text-[var(--text-3)]">
                              {new Date(item.scheduled_for).toLocaleString()}
                            </span>
                          )}
                        </div>
                        <div className="text-sm font-medium text-[var(--text)]">
                          {item.title || item.kind}
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        {item.status && <StatusPill status={item.status} />}
                        {item.package_id && (
                          <Link href={`/packages/${item.package_id}`}>
                            <Button size="sm" variant="secondary">
                              {t.common.viewDetails}
                            </Button>
                          </Link>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          <section className="nms-tactical-section">

            <div className="nms-tactical-heading">
              <span>AI TACTICAL NETWORK</span>

              <h2>
                {tr(
                  "Workflow Intelligence",
                  "متابعة تنفيذ الوكلاء"
                )}
              </h2>

              <p>
                {submitting
                  ? tr(
                      "Sending story request...",
                      "جاري إرسال طلب إنشاء القصة..."
                    )
                  : trace
                    ? tr(
                        "Recorded workflow execution",
                        "سجل التنفيذ الفعلي"
                      )
                    : tr(
                        "Waiting for recorded execution steps",
                        "في انتظار خطوات التنفيذ المسجلة"
                      )}
              </p>
            </div>

            <TacticalNetwork
              steps={trace?.steps ?? []}
              mode={trace?.mode ?? "live"}
            />

          </section>

          {trace && (
            <ExecutionTrace
              title={t.trace.title}
              steps={trace.steps}
              mode={trace.mode}
              labels={{
                liveBadge: t.trace.liveBadge,
                demoBadge: t.trace.demoBadge,
                evidence: t.trace.evidence,
                statusMap: t.trace.statuses,
              }}
            />
          )}
        </>
      )}
    </div>
  );
}

export default function StoryPage() {
  return (
    <Suspense fallback={<div className="p-6 text-xs text-[var(--text-3)]">Loading story planner...</div>}>
      <StoryPlannerInner />
    </Suspense>
  );
}
