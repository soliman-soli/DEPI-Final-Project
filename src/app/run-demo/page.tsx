"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";

import {
  AlertCircle,
  CheckCircle2,
  Circle,
  Loader2,
  Play,
  RefreshCw,
  Zap,
  Trophy,
  Swords,
  ShieldCheck,
  Database,
  Activity,
  ArrowUpRight,
} from "lucide-react";

import { toast } from "sonner";

import { useI18n } from "@/lib/i18n/context";
import { isSupabaseBrowserConfigured } from "@/lib/supabase/client";
import { emitStudioRefresh, useRealtimeFeed } from "@/hooks/use-realtime-feed";

import {
  listClientOutboxEvents,
  listClientPackagesHydrated,
  recordClientDemoMatch,
  updateOnboardingState,
} from "@/lib/data/demo-persistence";
import type { OutboxEventRecord } from "@/lib/outbox/types";

import { SAMPLE_MATCHES } from "@/lib/demo/sample-matches";

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/studio/page-header";
import { ExecutionTrace } from "@/components/studio/execution-trace";
import { StatusPill } from "@/components/status-badge";
import { GlideSelect } from "@/components/react-bits/glide-select";

import type { HydratedPackage } from "@/lib/supabase/types";
import type { ExecutionTraceStep } from "@/lib/trace/types";


/* ==============================================
   RUN DEMO PAGE
   ============================================== */

export default function RunDemoPage() {
  const { t } = useI18n();

  const [selectedId, setSelectedId] =
    useState<string>(SAMPLE_MATCHES[0].id);

  const [running, setRunning] =
    useState(false);

  const [timedOut, setTimedOut] =
    useState(false);

  const [errorMsg, setErrorMsg] =
    useState<string | null>(null);

  const [steps, setSteps] =
    useState<ExecutionTraceStep[]>([]);

  const [traceMode, setTraceMode] =
    useState<"live" | "fallback">("fallback");

  const [result, setResult] = useState<{
    httpStatus: number;
    jobId: string;
    matchId: string;
    packageId: string;
    externalId: string;
    packageStatus: string;
    mode: string;
  } | null>(null);

  const [journeyFlags, setJourneyFlags] = useState({
    teamChatReady: false,
    approvedReady: false,
    socialReady: false,
  });

  const refreshJourneyFlags = useCallback(async () => {
    const pkgId = result?.packageId;
    if (!pkgId) return;
    try {
      let events: OutboxEventRecord[] = [];
      let pkgStatus = result.packageStatus;
      if (!isSupabaseBrowserConfigured()) {
        events = listClientOutboxEvents();
        const found = listClientPackagesHydrated().find((p) => p.pkg.id === pkgId);
        if (found) pkgStatus = found.pkg.status;
      } else {
        const res = await fetch("/api/outbox", { cache: "no-store" });
        if (res.ok) {
          const j = (await res.json()) as { events?: OutboxEventRecord[] };
          events = j.events ?? [];
        }
      }
      setJourneyFlags({
        teamChatReady: events.some(
          (e) => e.type === "slack.message" && e.package_id === pkgId,
        ),
        approvedReady:
          pkgStatus === "approved" ||
          pkgStatus === "published" ||
          events.some(
            (e) =>
              e.type === "slack.update" &&
              e.package_id === pkgId &&
              (e.payload as { decision?: string }).decision === "approved",
          ),
        socialReady: events.some(
          (e) => e.type === "social.post" && e.package_id === pkgId,
        ),
      });
    } catch {
      // ignore transient errors
    }
  }, [result?.packageId, result?.packageStatus]);

  useEffect(() => {
    void refreshJourneyFlags();
  }, [refreshJourneyFlags]);

  useRealtimeFeed(refreshJourneyFlags);


  const pollRef =
    useRef<number | null>(null);

  const timeoutRef =
    useRef<number | null>(null);

  const runIdRef =
    useRef(0);


  const selectedPreset =
    SAMPLE_MATCHES.find(
      (match) => match.id === selectedId
    ) ?? SAMPLE_MATCHES[0];


  const payload = selectedPreset.payload;

  const { home, away } = payload.teams;


  /* ==============================================
     TIMER MANAGEMENT
     ============================================== */

  const clearAllTimers = () => {
    if (pollRef.current !== null) {
      window.clearInterval(pollRef.current);

      pollRef.current = null;
    }

    if (timeoutRef.current !== null) {
      window.clearTimeout(timeoutRef.current);

      timeoutRef.current = null;
    }
  };


  useEffect(() => {
    return () => {
      runIdRef.current += 1;

      clearAllTimers();
    };
  }, []);


  /* ==============================================
     EXISTING WORKFLOW EXECUTION
     ============================================== */

  const runSimulation = async () => {
    if (running) return;

    clearAllTimers();

    const runId = ++runIdRef.current;

    const isCurrentRun = () =>
      runIdRef.current === runId;

    setRunning(true);
    setTimedOut(false);
    setErrorMsg(null);
    setResult(null);

    setSteps([
      {
        id: "intake-request",
        title: "Sending verified match payload to intake endpoint",
        layer: "Portal",
        status: "running",
        durationMs: 0,
      },
    ]);


    /* EXECUTION TIMEOUT */

    timeoutRef.current = window.setTimeout(() => {
      if (!isCurrentRun()) return;

      runIdRef.current += 1;

      clearAllTimers();

      setRunning(false);
      setTimedOut(true);

      setSteps((prev) =>
        prev.map((step) =>
          step.status === "running"
            ? {
                ...step,
                status: "failed",
                durationMs: 20000,
              }
            : step
        )
      );

      toast.error(t.demo.timedOut);

    }, 20000);


    try {

      /* INTAKE API */

      const res = await fetch("/api/n8n/intake", {
        method: "POST",

        headers: {
          "Content-Type": "application/json",
        },

        body: JSON.stringify({
          payload: selectedPreset.payload,
        }),
      });


      const json = (await res.json()) as {
        job_id?: string;
        match_id?: string;
        package_id?: string;
        external_id?: string;
        status?: string;
        mode?: "live" | "fallback";
        error?: string;
        steps?: ExecutionTraceStep[];
        hydratedPackage?: HydratedPackage;
      };


      if (!isCurrentRun()) return;


      if (!res.ok) {
        throw new Error(
          json.error ||
          "Failed to run demo match"
        );
      }


      if (Array.isArray(json.steps)) {
        setSteps(json.steps);
      }


      setTraceMode(
        json.mode === "live"
          ? "live"
          : "fallback"
      );


      /* FALLBACK DEMO MODE */

      if (
        json.mode === "fallback" &&
        json.hydratedPackage
      ) {
        clearAllTimers();

        recordClientDemoMatch(
          json.hydratedPackage
        );

        updateOnboardingState({
          demoMatch: true,
        });


        setResult({
          httpStatus: res.status,

          jobId: json.job_id ?? "",

          matchId:
            json.match_id ??
            json.hydratedPackage.match.id,

          packageId:
            json.package_id ??
            json.hydratedPackage.pkg.id,

          externalId:
            json.external_id ??
            json.hydratedPackage.match.external_id,

          packageStatus:
            json.status ??
            json.hydratedPackage.pkg.status,

          mode: "fallback",
        });


        setRunning(false);

        emitStudioRefresh(
          "demo_match_created"
        );

        toast.success(t.demo.completed);

        return;
      }


      /* LIVE MODE */

      const matchId = json.match_id;


      if (matchId) {

        let polling = false;

        pollRef.current = window.setInterval(
          async () => {

            if (
              !isCurrentRun() ||
              polling
            ) {
              return;
            }

            polling = true;

            try {
              const mRes = await fetch(
                `/api/matches/${encodeURIComponent(matchId)}`,
                {
                  cache: "no-store",
                }
              );


              if (
                !mRes.ok ||
                !isCurrentRun()
              ) {
                return;
              }


              const mJson =
                (await mRes.json()) as {
                  hydratedPackage?:
                    | HydratedPackage
                    | null;
                };


              if (!isCurrentRun()) return;


              if (mJson.hydratedPackage) {

                clearAllTimers();

                updateOnboardingState({
                  demoMatch: true,
                });


                setResult({
                  httpStatus: res.status,

                  jobId:
                    json.job_id ?? "",

                  matchId,

                  packageId:
                    mJson.hydratedPackage.pkg.id,

                  externalId:
                    json.external_id ??
                    mJson.hydratedPackage.match.external_id,

                  packageStatus:
                    mJson.hydratedPackage.pkg.status,

                  mode: "live",
                });


                setRunning(false);

                emitStudioRefresh(
                  "demo_match_created"
                );

                toast.success(
                  t.demo.completed
                );
              }

            } catch {
              // Continue polling until timeout.

            } finally {
              polling = false;
            }

          },
          1500
        );

      } else {

        clearAllTimers();

        updateOnboardingState({
          demoMatch: true,
        });


        setResult({
          httpStatus: res.status,

          jobId:
            json.job_id ?? "",

          matchId: "",

          packageId:
            json.package_id ?? "",

          externalId:
            json.external_id ?? "",

          packageStatus:
            json.status ?? "queued",

          mode:
            json.mode ?? "live",
        });


        setRunning(false);

        emitStudioRefresh(
          "demo_match_created"
        );
      }


    } catch (err) {

      if (!isCurrentRun()) return;

      clearAllTimers();

      const msg =
        err instanceof Error
          ? err.message
          : "Demo run failed";

      setRunning(false);
      setErrorMsg(msg);


      setSteps((prev) =>
        prev.map((step) =>
          step.status === "running"
            ? {
                ...step,

                status: "failed",

                evidence: {
                  error: msg,
                },
              }
            : step
        )
      );


      toast.error(msg);
    }
  };


  /* ==============================================
     PAGE RENDER
     ============================================== */

  return (
    <div className="mx-auto flex w-full min-w-0 flex-col gap-5">


      {/* ==========================================
          PAGE HEADER
          ========================================== */}

      <PageHeader
        title={t.demo.title}
        subtitle={t.demo.subtitle}

        actions={
          result?.packageId ? (

            <Button asChild size="sm">

              <Link
                href={`/approvals?package=${encodeURIComponent(result.packageId)}`}
              >

                {t.demo.openPkg}

                <ArrowUpRight className="h-4 w-4" />

              </Link>

            </Button>

          ) : undefined
        }
      />


      {/* ==========================================
          FULL WIDTH MATCH INTAKE
          ========================================== */}

      <Card className="stadium-glass-card w-full overflow-visible rounded-2xl">


        <CardHeader className="flex flex-row flex-wrap items-start justify-between gap-4">


          <div className="flex items-center gap-3">

            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-[#65DDA1]/20 bg-[#145C50]/20">

              <Zap className="h-6 w-6 text-[#65DDA1]" />

            </div>


            <div>

              <CardTitle className="text-lg">

                Verified Match Intake

              </CardTitle>


              <CardDescription className="mt-1">

                Select a verified match and launch
                the AI content pipeline.

              </CardDescription>

            </div>

          </div>


          <div className="inline-flex items-center gap-2 rounded-lg border border-[var(--border)] bg-[var(--canvas)] px-3 py-2 text-[11px]">

            <ShieldCheck className="h-4 w-4 text-[#65DDA1]" />

            <span className="text-[var(--text-2)]">

              Pre-verified payload

            </span>

          </div>


        </CardHeader>


        <CardContent className="space-y-5">


          {/* MATCH SELECTOR & RUN BUTTON */}

          <div className="grid grid-cols-1 items-end gap-4 md:grid-cols-[minmax(0,1fr)_auto]">


            <div className="min-w-0 space-y-2">

              <label className="block text-xs font-medium text-[var(--text-2)]">

                Sample match payload

              </label>


              <GlideSelect
                ariaLabel="Sample match payload"

                value={selectedId}

                disabled={running}

                onChange={(value) => {
                  setSelectedId(value);

                  setResult(null);
                  setSteps([]);
                  setErrorMsg(null);
                  setTimedOut(false);
                  setTraceMode("fallback");
                }}

                options={SAMPLE_MATCHES.map(
                  (preset) => ({
                    value: preset.id,

                    label: preset.label,

                    tag: preset.payload.sponsor,
                  })
                )}
              />

            </div>


            <Button
              onClick={() => void runSimulation()}

              disabled={running}

              className="min-h-11 w-full gap-2 rounded-xl px-8 md:w-auto"
            >

              {running ? (

                <>

                  <Loader2 className="h-4 w-4 animate-spin" />

                  {t.demo.triggering}

                </>

              ) : (

                <>

                  <Play className="h-4 w-4" />

                  {t.common.runDemoMatch}

                </>

              )}

            </Button>


          </div>


          {/* ======================================
              HORIZONTAL MATCH SCOREBOARD
              ====================================== */}

          <div className="relative isolate overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--canvas)] px-4 py-5 sm:px-6">


            <div
              className="pointer-events-none absolute inset-0 -z-10 opacity-30"
              aria-hidden="true"

              style={{
                backgroundImage:
                  "linear-gradient(90deg, #03171D, transparent), url('/images/stadium-background.png')",

                backgroundSize: "cover",

                backgroundPosition: "center 55%",
              }}
            />


            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">

              <div className="flex items-center gap-2">

                <Trophy className="h-4 w-4 text-[#65DDA1]" />

                <span className="text-xs font-medium text-[var(--text-2)]">

                  {payload.league}

                  {" · "}

                  {payload.format}

                </span>

              </div>


              <span className="rounded-full border border-[#65DDA1]/25 bg-[#145C50]/20 px-3 py-1 text-[10px] font-semibold tracking-wider text-[var(--text)]">

                VERIFIED RESULT

              </span>

            </div>


            <div
              dir="ltr"
              className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-3 sm:gap-8"
            >


              {/* HOME TEAM */}

              <div className="flex min-w-0 flex-col items-center justify-center gap-3 sm:flex-row">


                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-[#54C6DA]/25 bg-[#54C6DA]/10 font-mono text-sm font-bold text-[#54C6DA] sm:h-14 sm:w-14">

                  {home.tag}

                </div>


                <div className="min-w-0">

                  <p className="break-words text-center text-sm font-bold uppercase text-[var(--text)] sm:text-lg">

                    {home.name}

                  </p>

                </div>


              </div>


              {/* REAL MATCH SCORE */}

              <div className="flex items-center justify-center gap-3 rounded-xl border border-[var(--border)] bg-[var(--panel)] px-4 py-3 sm:px-8">


                <span className="font-mono text-3xl font-bold tabular-nums text-[var(--text)] sm:text-5xl">

                  {home.score}

                </span>


                <span className="text-xl text-[var(--text-3)]">

                  :

                </span>


                <span className="font-mono text-3xl font-bold tabular-nums text-[var(--text)] sm:text-5xl">

                  {away.score}

                </span>


              </div>


              {/* AWAY TEAM */}

              <div className="flex min-w-0 flex-col items-center justify-center gap-3 sm:flex-row">


                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-[#65DDA1]/25 bg-[#145C50]/20 font-mono text-sm font-bold text-[#65DDA1] sm:h-14 sm:w-14">

                  {away.tag}

                </div>


                <div className="min-w-0">

                  <p className="break-words text-center text-sm font-bold uppercase text-[var(--text)] sm:text-lg">

                    {away.name}

                  </p>

                </div>


              </div>


            </div>

          </div>


          {/* ======================================
              HORIZONTAL TELEMETRY CARDS
              ====================================== */}

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">


            {/* LEAGUE */}

            <div className="flex min-w-0 items-center gap-3 rounded-xl border border-[var(--border)] bg-[var(--canvas)] p-4">


              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#54C6DA]/10 text-[#54C6DA]">

                <Swords className="h-5 w-5" />

              </div>


              <div className="min-w-0">

                <p className="text-[11px] text-[var(--text-3)]">

                  League & Format

                </p>

                <p className="mt-1 break-words text-sm font-semibold text-[var(--text)]">

                  {payload.league} · {payload.format}

                </p>

              </div>


            </div>


            {/* MVP */}

            <div className="flex min-w-0 items-center gap-3 rounded-xl border border-[var(--border)] bg-[var(--canvas)] p-4">


              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#145C50]/25 text-[#65DDA1]">

                <Trophy className="h-5 w-5" />

              </div>


              <div className="min-w-0">

                <p className="text-[11px] text-[var(--text-3)]">

                  MVP Telemetry

                </p>

                <p className="mt-1 break-words text-sm font-semibold text-[var(--text)]">

                  {payload.mvp.player}

                </p>

                <p className="mt-0.5 font-mono text-[10px] text-[var(--text-2)]">

                  KDA {payload.mvp.kda}

                </p>

              </div>


            </div>


            {/* SPONSOR */}

            <div className="flex min-w-0 items-center gap-3 rounded-xl border border-[var(--border)] bg-[var(--canvas)] p-4">


              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#145C50]/25 text-[#C5F5D0]">

                <ShieldCheck className="h-5 w-5" />

              </div>


              <div className="min-w-0">

                <p className="text-[11px] text-[var(--text-3)]">

                  Sponsor

                </p>

                <p className="mt-1 break-words text-sm font-semibold text-[var(--text)]">

                  {payload.sponsor}

                </p>

              </div>


            </div>


            {/* VERIFIED SOURCE */}

            <div className="flex min-w-0 items-center gap-3 rounded-xl border border-[var(--border)] bg-[var(--canvas)] p-4">


              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#54C6DA]/10 text-[#54C6DA]">

                <Database className="h-5 w-5" />

              </div>


              <div className="min-w-0">

                <p className="text-[11px] text-[var(--text-3)]">

                  Verified Source

                </p>

                <p className="mt-1 break-words text-xs font-medium text-[var(--text)]">

                  {payload.verified_source}

                </p>

              </div>


            </div>


          </div>


        </CardContent>


      </Card>


      {/* ==========================================
          FULL WIDTH TACTICAL WORKFLOW
          ========================================== */}

      <section className="w-full min-w-0 space-y-3">


        <div className="flex flex-wrap items-center justify-between gap-3">


          <div className="flex items-center gap-3">

            <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#54C6DA]/20 bg-[#54C6DA]/10">

              <Activity className="h-5 w-5 text-[#54C6DA]" />

            </div>


            <div>

              <h2 className="text-lg font-semibold text-[var(--text)]">

                Workflow Command Center

              </h2>

              <p className="mt-0.5 text-xs text-[var(--text-2)]">

                Monitor recorded AI execution
                and sponsor compliance.

              </p>

            </div>

          </div>


          {result ? (

            <StatusPill
              status={result.packageStatus}
            />

          ) : running ? (

            <span className="inline-flex items-center gap-2 text-xs text-[#54C6DA]">

              <Loader2 className="h-3.5 w-3.5 animate-spin" />

              Processing

            </span>

          ) : null}


        </div>


        {/* ALWAYS SHOW TACTICAL NETWORK */}

        <ExecutionTrace
          title={t.trace.title}

          steps={steps}

          mode={traceMode}

          defaultOpen={false}

          emptyText={t.trace.empty}

          onRetry={() => void runSimulation()}

          retryLabel={t.common.retry}

          labels={{
            liveBadge: t.trace.liveBadge,

            demoBadge: t.trace.demoBadge,

            evidence: t.trace.evidence,

            statusMap: t.trace.statuses,
          }}
        />


      </section>


      {/* ==========================================
          EXECUTION ERROR
          ========================================== */}

      {(timedOut || errorMsg) && (

        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-[var(--danger)]/30 bg-[var(--panel)] p-5"
        >


          <div className="flex items-center gap-3">


            <AlertCircle className="h-5 w-5 shrink-0 text-[var(--danger-text)]" />


            <span className="text-sm text-[var(--danger-text)]">

              {timedOut
                ? t.demo.timedOut
                : errorMsg}

            </span>


          </div>


          <Button
            size="sm"

            variant="secondary"

            disabled={running}

            onClick={() => void runSimulation()}
          >

            <RefreshCw className="h-4 w-4" />

            {t.common.retry}

          </Button>


        </div>

      )}


      {/* ==========================================
          EXECUTION RESULT
          ========================================== */}

      {result && (

        <Card className="stadium-glass-card w-full rounded-2xl">


          <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-3">


            <div className="flex items-center gap-3">


              <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-[#65DDA1]/25 bg-[#145C50]/20">

                {result.packageId ? (

                  <ShieldCheck className="h-5 w-5 text-[#65DDA1]" />

                ) : (

                  <Activity className="h-5 w-5 text-[#54C6DA]" />

                )}

              </div>


              <div>

                <CardTitle className="text-base">

                  {result.packageId
                    ? t.demo.completed
                    : "Intake request accepted"}

                </CardTitle>

                <CardDescription className="mt-1">

                  {result.packageId
                    ? "Content package available for review."
                    : "Awaiting content package confirmation."}

                </CardDescription>

              </div>


            </div>


            <span className="rounded-lg border border-[var(--border)] bg-[var(--canvas)] px-3 py-2 font-mono text-[11px] text-[var(--text-2)]">

              HTTP {result.httpStatus}

              {" · "}

              {result.mode}

            </span>


          </CardHeader>


          <CardContent className="space-y-5">

            {/* Compact Demo Journey Stepper */}
            <div className="space-y-2 rounded-xl border border-[var(--border)] bg-[var(--canvas)] p-4">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-3)]">
                {t.demoJourney.title}
              </div>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
                {[
                  {
                    key: "intake",
                    label: t.demoJourney.intake,
                    href: "/run-demo",
                    done: Boolean(result.jobId),
                  },
                  {
                    key: "agents",
                    label: t.demoJourney.agents,
                    href: "/run-demo",
                    done: Boolean(result.packageId) || steps.length > 1,
                  },
                  {
                    key: "chat",
                    label: t.demoJourney.teamChat,
                    href: "/chat",
                    done: journeyFlags.teamChatReady,
                  },
                  {
                    key: "approve",
                    label: t.demoJourney.approve,
                    href: result.packageId
                      ? `/approvals?package=${encodeURIComponent(result.packageId)}`
                      : "/approvals",
                    done: journeyFlags.approvedReady,
                  },
                  {
                    key: "social",
                    label: t.demoJourney.socialPreview,
                    href: "/social",
                    done: journeyFlags.socialReady,
                  },
                ].map((step) => (
                  <Link
                    key={step.key}
                    href={step.href}
                    className="flex items-center gap-2 rounded-[6px] border border-[var(--border)] bg-[var(--panel)] px-2.5 py-2 text-[12px] font-medium transition-colors hover:border-[var(--border-strong)]"
                  >
                    {step.done ? (
                      <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[var(--success)]" />
                    ) : (
                      <Circle className="h-3.5 w-3.5 shrink-0 text-[var(--text-3)]" />
                    )}
                    <span className="truncate text-[var(--text)]">{step.label}</span>
                  </Link>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 md:grid-cols-3">


              <div className="rounded-xl border border-[var(--border)] bg-[var(--canvas)] p-4">

                <p className="text-xs text-[var(--text-3)]">

                  Match ID

                </p>

                <p className="mt-2 break-all font-mono text-xs text-[var(--text)]">

                  {result.externalId || "—"}

                </p>

              </div>


              <div className="rounded-xl border border-[var(--border)] bg-[var(--canvas)] p-4">

                <p className="text-xs text-[var(--text-3)]">

                  Job ID

                </p>

                <p className="mt-2 break-all font-mono text-xs text-[var(--text)]">

                  {result.jobId || "—"}

                </p>

              </div>


              <div className="rounded-xl border border-[var(--border)] bg-[var(--canvas)] p-4">

                <p className="mb-2 text-xs text-[var(--text-3)]">

                  Package Status

                </p>

                <StatusPill
                  status={result.packageStatus}
                />

              </div>


            </div>


            <div className="flex flex-wrap items-center gap-3">


              <Button asChild>

                <Link
                  href={
                    result.packageId
                      ? `/approvals?package=${encodeURIComponent(result.packageId)}`
                      : "/approvals"
                  }
                >

                  {t.demo.openPkg}

                  <ArrowUpRight className="h-4 w-4" />

                </Link>

              </Button>


              {result.matchId && (

                <Button
                  asChild
                  variant="secondary"
                >

                  <Link
                    href={`/matches/${encodeURIComponent(result.matchId)}`}
                  >

                    {t.demo.openMatch}

                  </Link>

                </Button>

              )}


            </div>


          </CardContent>


        </Card>

      )}


    </div>
  );
}