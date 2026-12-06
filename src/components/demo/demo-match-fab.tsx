"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { AlertCircle, Loader2, Play, RefreshCw } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { ExecutionTrace } from "@/components/studio/execution-trace";
import { useI18n } from "@/lib/i18n/context";
import { emitStudioRefresh } from "@/hooks/use-realtime-feed";
import {
  recordClientDemoMatch,
  updateOnboardingState,
} from "@/lib/data/demo-persistence";
import type { HydratedPackage, MatchPayload } from "@/lib/supabase/types";
import type { ExecutionTraceStep } from "@/lib/trace/types";

interface SampleMatchPreset {
  id: string;
  label: string;
  summary: string;
  payload: MatchPayload;
}

const SAMPLE_MATCHES: SampleMatchPreset[] = [
  {
    id: "t1-hle",
    label: "T1 vs Hanwha Life (LCK Bo3)",
    summary: "T1 2-1 HLE · MVP Gumayusi (15/2/12) · Vortex Energy",
    payload: {
      league: "LCK Spring",
      format: "Bo3",
      teams: {
        home: { name: "T1", tag: "T1", score: 2 },
        away: { name: "Hanwha Life", tag: "HLE", score: 1 },
      },
      winner: "T1",
      mvp: {
        player: "Gumayusi",
        role: "ADC",
        kda: "15/2/12",
        damage_share: "35.8%",
      },
      key_stats: {
        game3_duration: "29:54",
        gold_diff_at_25: "+6.1k",
        barons_secured: 3,
      },
      sponsor: "Vortex Energy",
      verified_source: "LCK Official Feed v2.4 (Demo)",
    },
  },
  {
    id: "gen-dk",
    label: "Gen.G vs Dplus KIA (LCK Bo3)",
    summary: "GEN 2-0 DK · MVP Chovy (11/1/14) · HyperPulse Gear",
    payload: {
      league: "LCK Spring",
      format: "Bo3",
      teams: {
        home: { name: "Gen.G", tag: "GEN", score: 2 },
        away: { name: "Dplus KIA", tag: "DK", score: 0 },
      },
      winner: "Gen.G",
      mvp: {
        player: "Chovy",
        role: "Mid",
        kda: "11/1/14",
        damage_share: "33.2%",
      },
      key_stats: {
        game2_duration: "27:40",
        gold_diff_at_25: "+7.4k",
        barons_secured: 2,
      },
      sponsor: "HyperPulse Gear",
      verified_source: "LCK Official Feed v2.4 (Demo)",
    },
  },
  {
    id: "g2-kc",
    label: "G2 vs Karmine Corp (LEC Bo3)",
    summary: "G2 2-1 KC · MVP Caps (13/3/9) · Aegis Peripherals",
    payload: {
      league: "LEC Spring",
      format: "Bo3",
      teams: {
        home: { name: "G2 Esports", tag: "G2", score: 2 },
        away: { name: "Karmine Corp", tag: "KC", score: 1 },
      },
      winner: "G2 Esports",
      mvp: {
        player: "Caps",
        role: "Mid",
        kda: "13/3/9",
        damage_share: "32.1%",
      },
      key_stats: {
        game3_duration: "32:18",
        gold_diff_at_25: "+4.3k",
        barons_secured: 2,
      },
      sponsor: "Aegis Peripherals",
      verified_source: "LEC Official Telemetry v3.1 (Demo)",
    },
  },
];

export function DemoMatchRunner({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const { t } = useI18n();
  const [selectedId, setSelectedId] = useState<string>(SAMPLE_MATCHES[0].id);
  const [running, setRunning] = useState(false);
  const [timedOut, setTimedOut] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [steps, setSteps] = useState<ExecutionTraceStep[]>([]);
  const [traceMode, setTraceMode] = useState<"live" | "fallback">("fallback");
  const [result, setResult] = useState<{
    jobId: string;
    matchId: string;
    packageId: string;
    externalId: string;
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
        body: JSON.stringify({
          payload: selectedPreset.payload,
        }),
      });
      const json = (await res.json()) as {
        job_id?: string;
        match_id?: string;
        package_id?: string;
        external_id?: string;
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
          jobId: json.job_id ?? "",
          matchId: json.match_id ?? json.hydratedPackage.match.id,
          packageId: json.package_id ?? json.hydratedPackage.pkg.id,
          externalId: json.external_id ?? json.hydratedPackage.match.external_id,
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
                jobId: json.job_id ?? "",
                matchId,
                packageId: mJson.hydratedPackage.pkg.id,
                externalId:
                  json.external_id ?? mJson.hydratedPackage.match.external_id,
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
          jobId: json.job_id ?? "",
          matchId: "",
          packageId: json.package_id ?? "",
          externalId: json.external_id ?? "",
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
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{t.demo.title}</DialogTitle>
          <DialogDescription>{t.demo.subtitle}</DialogDescription>
        </DialogHeader>

        <div className="mt-4 space-y-3">
          <div className="space-y-1.5">
            <label
              htmlFor="demo-match-preset"
              className="block text-[12px] font-medium text-[var(--text-2)]"
            >
              Sample match payload
            </label>
            <select
              id="demo-match-preset"
              value={selectedId}
              disabled={running}
              onChange={(e) => setSelectedId(e.target.value)}
              className="flex h-9 w-full rounded-[6px] border border-[var(--border-strong)] bg-[var(--panel)] px-3 text-[13px] text-[var(--text)] focus:outline-none focus:ring-2 focus:ring-[var(--primary)]"
            >
              {SAMPLE_MATCHES.map((preset) => (
                <option key={preset.id} value={preset.id}>
                  {preset.label}
                </option>
              ))}
            </select>
            <div className="rounded-[6px] border border-[var(--border)] bg-[var(--canvas)] px-3 py-2 font-mono text-xs text-[var(--text-2)]">
              {selectedPreset.summary}
            </div>
          </div>

          {steps.length > 0 ? (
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
          ) : null}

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
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-[6px] border border-[var(--border-strong)] bg-[var(--elevated)] p-3.5 text-[13px]">
              <div>
                <div className="font-medium text-[var(--success-text)]">
                  {t.demo.completed}
                </div>
                <div className="mt-0.5 font-mono text-xs text-[var(--text-3)]">
                  {result.externalId} · {result.mode}
                </div>
              </div>
              <Button asChild size="sm">
                <Link
                  href={
                    result.packageId
                      ? `/approvals?package=${encodeURIComponent(result.packageId)}`
                      : "/approvals"
                  }
                  onClick={() => onOpenChange(false)}
                >
                  {t.demo.openPkg}
                </Link>
              </Button>
            </div>
          ) : null}

          <div className="flex justify-end gap-2 pt-2">
            <Button
              variant="ghost"
              onClick={() => onOpenChange(false)}
              disabled={running}
            >
              {t.common.close}
            </Button>
            <Button onClick={() => void runSimulation()} disabled={running}>
              {running ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  {t.demo.triggering}
                </>
              ) : (
                <>
                  <Play className="h-3.5 w-3.5" />
                  {t.common.runDemoMatch}
                </>
              )}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
