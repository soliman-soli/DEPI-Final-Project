"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { AlertCircle, Loader2, Play, RefreshCw, Zap } from "lucide-react";
import { toast } from "sonner";
import { useI18n } from "@/lib/i18n/context";
import { emitStudioRefresh } from "@/hooks/use-realtime-feed";
import {
  recordClientDemoMatch,
  updateOnboardingState,
} from "@/lib/data/demo-persistence";
import { SAMPLE_MATCHES } from "@/lib/demo/sample-matches";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/studio/page-header";
import { ExecutionTrace } from "@/components/studio/execution-trace";
import { StatusPill } from "@/components/status-badge";
import { GlideSelect } from "@/components/react-bits/glide-select";
import type { HydratedPackage } from "@/lib/supabase/types";
import type { ExecutionTraceStep } from "@/lib/trace/types";

export default function RunDemoPage() {
  const { t } = useI18n();
  const [selectedId, setSelectedId] = useState<string>(SAMPLE_MATCHES[0].id);
  const [running, setRunning] = useState(false);
  const [timedOut, setTimedOut] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [steps, setSteps] = useState<ExecutionTraceStep[]>([]);
  const [traceMode, setTraceMode] = useState<"live" | "fallback">("fallback");
  const [result, setResult] = useState<{
    httpStatus: number;
    jobId: string;
    matchId: string;
    packageId: string;
    externalId: string;
    packageStatus: string;
    mode: string;
  } | null>(null);

  const pollRef = useRef<number | null>(null);
  const timeoutRef = useRef<number | null>(null);

  const selectedPreset =
    SAMPLE_MATCHES.find((m) => m.id === selectedId) ?? SAMPLE_MATCHES[0];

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
    return () => clearAllTimers();
  }, []);

  const runSimulation = async () => {
    clearAllTimers();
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

    timeoutRef.current = window.setTimeout(() => {
      clearAllTimers();
      setRunning(false);
      setTimedOut(true);
      setSteps((prev) =>
        prev.map((s) =>
          s.status === "running"
            ? { ...s, status: "failed", durationMs: 20000 }
            : s,
        ),
      );
      toast.error(t.demo.timedOut);
    }, 20000);

    try {
      const res = await fetch("/api/n8n/intake", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ payload: selectedPreset.payload }),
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
      if (!res.ok) {
        throw new Error(json.error || "Failed to run demo match");
      }

      if (Array.isArray(json.steps)) {
        setSteps(json.steps);
      }
      setTraceMode(json.mode === "live" ? "live" : "fallback");

      if (json.mode === "fallback" && json.hydratedPackage) {
        clearAllTimers();
        recordClientDemoMatch(json.hydratedPackage);
        updateOnboardingState({ demoMatch: true });
        setResult({
          httpStatus: res.status,
          jobId: json.job_id ?? "",
          matchId: json.match_id ?? json.hydratedPackage.match.id,
          packageId: json.package_id ?? json.hydratedPackage.pkg.id,
          externalId: json.external_id ?? json.hydratedPackage.match.external_id,
          packageStatus: json.status ?? json.hydratedPackage.pkg.status,
          mode: "fallback",
        });
        setRunning(false);
        emitStudioRefresh("demo_match_created");
        toast.success(t.demo.completed);
        return;
      }

      const matchId = json.match_id;
      if (matchId) {
        pollRef.current = window.setInterval(async () => {
          try {
            const mRes = await fetch(`/api/matches/${matchId}`, {
              cache: "no-store",
            });
            if (!mRes.ok) return;
            const mJson = (await mRes.json()) as {
              hydratedPackage?: HydratedPackage | null;
            };
            if (mJson.hydratedPackage) {
              clearAllTimers();
              updateOnboardingState({ demoMatch: true });
              setResult({
                httpStatus: res.status,
                jobId: json.job_id ?? "",
                matchId,
                packageId: mJson.hydratedPackage.pkg.id,
                externalId:
                  json.external_id ?? mJson.hydratedPackage.match.external_id,
                packageStatus: mJson.hydratedPackage.pkg.status,
                mode: "live",
              });
              setRunning(false);
              emitStudioRefresh("demo_match_created");
              toast.success(t.demo.completed);
            }
          } catch {
            // Keep polling until 20s timeout
          }
        }, 1500);
      } else {
        clearAllTimers();
        updateOnboardingState({ demoMatch: true });
        setResult({
          httpStatus: res.status,
          jobId: json.job_id ?? "",
          matchId: "",
          packageId: json.package_id ?? "",
          externalId: json.external_id ?? "",
          packageStatus: json.status ?? "queued",
          mode: json.mode ?? "live",
        });
        setRunning(false);
        emitStudioRefresh("demo_match_created");
      }
    } catch (err) {
      clearAllTimers();
      const msg = err instanceof Error ? err.message : "Demo run failed";
      setRunning(false);
      setErrorMsg(msg);
      setSteps((prev) =>
        prev.map((s) =>
          s.status === "running"
            ? { ...s, status: "failed", evidence: { error: msg } }
            : s,
        ),
      );
      toast.error(msg);
    }
  };

  return (
    <div className="space-y-6">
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
              </Link>
            </Button>
          ) : undefined
        }
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left Card: Payload Picker & Run Trigger */}
        <Card className="lg:col-span-5">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Zap className="h-4 w-4 text-[var(--accent)]" />
              <span>Verified match intake</span>
            </CardTitle>
            <CardDescription>
              Pick a pre-verified telemetry payload to dispatch via{" "}
              <span className="font-mono">POST /api/n8n/intake</span>.
            </CardDescription>
          </CardHeader>

          <CardContent className="space-y-4">
            <div className="space-y-1.5">
              <label className="block text-[12px] font-medium text-[var(--text-2)]">
                Sample match payload
              </label>
              <GlideSelect
                ariaLabel="Sample match payload"
                value={selectedId}
                disabled={running}
                onChange={(val) => setSelectedId(val)}
                options={SAMPLE_MATCHES.map((preset) => ({
                  value: preset.id,
                  label: preset.label,
                  tag: preset.payload.sponsor,
                }))}
              />
            </div>

            <div className="divide-y divide-[var(--border)] rounded-[6px] border border-[var(--border)] bg-[var(--canvas)] text-[12px]">
              <div className="flex justify-between gap-2 px-3 py-2">
                <span className="text-[var(--text-3)]">League & format</span>
                <span className="font-mono text-[var(--text)]">
                  {selectedPreset.payload.league} · {selectedPreset.payload.format}
                </span>
              </div>
              <div className="flex justify-between gap-2 px-3 py-2">
                <span className="text-[var(--text-3)]">Series result</span>
                <span className="font-medium text-[var(--text)]">
                  {selectedPreset.payload.teams.home.name}{" "}
                  {selectedPreset.payload.teams.home.score} -{" "}
                  {selectedPreset.payload.teams.away.score}{" "}
                  {selectedPreset.payload.teams.away.name}
                </span>
              </div>
              <div className="flex justify-between gap-2 px-3 py-2">
                <span className="text-[var(--text-3)]">MVP telemetry</span>
                <span className="font-mono text-[var(--text)]">
                  {selectedPreset.payload.mvp.player} ({selectedPreset.payload.mvp.kda})
                </span>
              </div>
              <div className="flex justify-between gap-2 px-3 py-2">
                <span className="text-[var(--text-3)]">Sponsor</span>
                <span className="text-[var(--text)]">
                  {selectedPreset.payload.sponsor}
                </span>
              </div>
              <div className="flex justify-between gap-2 px-3 py-2">
                <span className="text-[var(--text-3)]">Verified source</span>
                <span className="font-mono text-[11px] text-[var(--text-2)]">
                  {selectedPreset.payload.verified_source}
                </span>
              </div>
            </div>

            <Button
              onClick={() => void runSimulation()}
              disabled={running}
              className="w-full"
            >
              {running ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  <span>{t.demo.triggering}</span>
                </>
              ) : (
                <>
                  <Play className="h-3.5 w-3.5" />
                  <span>{t.common.runDemoMatch}</span>
                </>
              )}
            </Button>
          </CardContent>
        </Card>

        {/* Right Card: Live ExecutionTrace & Landed Package Status */}
        <Card className="lg:col-span-7">
          <CardHeader className="flex flex-row flex-wrap items-start justify-between gap-3">
            <div>
              <CardTitle>{t.trace.title}</CardTitle>
              <CardDescription>
                Real step timings and returned intake status (HTTP 202 async handshake).
              </CardDescription>
            </div>
            {result ? <StatusPill status={result.packageStatus} /> : null}
          </CardHeader>

          <CardContent className="space-y-4">
            {steps.length === 0 ? (
              <div className="rounded-[6px] border border-[var(--border)] bg-[var(--canvas)] px-4 py-8 text-center text-[13px] text-[var(--text-3)]">
                {t.trace.empty}
              </div>
            ) : (
              <ExecutionTrace
                title={t.trace.title}
                steps={steps}
                mode={traceMode}
                defaultOpen
                onRetry={() => void runSimulation()}
                retryLabel={t.common.retry}
                labels={{
                  liveBadge: t.trace.liveBadge,
                  demoBadge: t.trace.demoBadge,
                  evidence: t.trace.evidence,
                  statusMap: t.trace.statuses,
                }}
              />
            )}

            {timedOut || errorMsg ? (
              <div className="flex items-start justify-between gap-3 rounded-[6px] border border-[var(--border)] bg-[var(--canvas)] p-3.5 text-[13px]">
                <div className="flex items-start gap-2 text-[var(--danger-text)]">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>{timedOut ? t.demo.timedOut : errorMsg}</span>
                </div>
                <Button size="sm" variant="secondary" onClick={() => void runSimulation()}>
                  <RefreshCw className="h-3.5 w-3.5" />
                  <span>{t.common.retry}</span>
                </Button>
              </div>
            ) : null}

            {result ? (
              <div className="space-y-3 rounded-[6px] border border-[var(--border-strong)] bg-[var(--elevated)] p-4 text-[13px]">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-medium text-[var(--success-text)]">
                    {t.demo.completed}
                  </span>
                  <span className="rounded-[4px] border border-[var(--border)] bg-[var(--panel)] px-2 py-0.5 font-mono text-[11px] text-[var(--text-2)]">
                    HTTP {result.httpStatus} Accepted · {result.mode}
                  </span>
                </div>

                <div className="grid grid-cols-1 gap-2 font-mono text-[11px] text-[var(--text-2)] sm:grid-cols-2">
                  <div>Match: {result.externalId}</div>
                  <div>Job: {result.jobId ? `${result.jobId.slice(0, 14)}...` : "—"}</div>
                </div>

                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <Button asChild size="sm">
                    <Link
                      href={
                        result.packageId
                          ? `/approvals?package=${encodeURIComponent(result.packageId)}`
                          : "/approvals"
                      }
                    >
                      {t.demo.openPkg}
                    </Link>
                  </Button>
                  {result.matchId ? (
                    <Button asChild variant="secondary" size="sm">
                      <Link href={`/matches/${result.matchId}`}>
                        {t.demo.openMatch}
                      </Link>
                    </Button>
                  ) : null}
                </div>
              </div>
            ) : null}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
