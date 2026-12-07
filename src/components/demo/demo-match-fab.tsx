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
import { GlideSelect } from "@/components/react-bits/glide-select";
import { useI18n } from "@/lib/i18n/context";
import { emitStudioRefresh } from "@/hooks/use-realtime-feed";
import {
  recordClientDemoMatch,
  updateOnboardingState,
} from "@/lib/data/demo-persistence";
import { SAMPLE_MATCHES } from "@/lib/demo/sample-matches";
import type { HydratedPackage } from "@/lib/supabase/types";
import type { ExecutionTraceStep } from "@/lib/trace/types";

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
