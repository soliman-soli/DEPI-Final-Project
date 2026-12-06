"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { AlertCircle, Check, Loader2, Play, RefreshCw } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useI18n } from "@/lib/i18n/context";
import { emitStudioRefresh } from "@/hooks/use-realtime-feed";
import {
  recordClientDemoMatch,
  updateOnboardingState,
} from "@/lib/data/demo-persistence";
import type { HydratedPackage } from "@/lib/supabase/types";

const DEMO_PAYLOAD = {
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
};

const PIPELINE_STEPS = [
  "Match payload upsert & validation",
  "Match Stats Researcher",
  "Bilingual Social Writer (EN + ar-eg)",
  "Sponsor Compliance Editor (RAG)",
  "Visual Brief & Validator",
];

export function DemoMatchRunner({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const { t } = useI18n();
  const [running, setRunning] = useState(false);
  const [timedOut, setTimedOut] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [stageIdx, setStageIdx] = useState(-1);
  const [result, setResult] = useState<{
    jobId: string;
    matchId: string;
    packageId: string;
    externalId: string;
    mode: string;
  } | null>(null);

  const timersRef = useRef<number[]>([]);
  const pollRef = useRef<number | null>(null);
  const timeoutRef = useRef<number | null>(null);

  const clearAllTimers = () => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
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
    setStageIdx(0);

    // 20-second hard timeout guard so spinner never hangs
    timeoutRef.current = window.setTimeout(() => {
      clearAllTimers();
      setRunning(false);
      setTimedOut(true);
      toast.error(t.demo.timedOut);
    }, 20000);

    for (let i = 1; i < PIPELINE_STEPS.length; i++) {
      timersRef.current.push(window.setTimeout(() => setStageIdx(i), i * 240));
    }

    try {
      const res = await fetch("/api/n8n/intake", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          payload: DEMO_PAYLOAD,
        }),
      });
      const json = (await res.json()) as {
        job_id?: string;
        match_id?: string;
        package_id?: string;
        external_id?: string;
        mode?: string;
        error?: string;
        hydratedPackage?: HydratedPackage;
      };
      if (!res.ok) {
        throw new Error(json.error || "Failed to run demo match");
      }

      if (json.mode === "fallback" && json.hydratedPackage) {
        recordClientDemoMatch(json.hydratedPackage);
        updateOnboardingState({ demoMatch: true });

        timersRef.current.push(
          window.setTimeout(() => {
            clearAllTimers();
            setStageIdx(PIPELINE_STEPS.length);
            setResult({
              jobId: json.job_id ?? "",
              matchId: json.match_id ?? json.hydratedPackage!.match.id,
              packageId: json.package_id ?? json.hydratedPackage!.pkg.id,
              externalId: json.external_id ?? json.hydratedPackage!.match.external_id,
              mode: "fallback",
            });
            setRunning(false);
            emitStudioRefresh("demo_match_created");
            toast.success(t.demo.completed);
          }, 1250)
        );
        return;
      }

      // Live mode: poll GET /api/matches/[id] until package is ready or 20s timeout fires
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
              setStageIdx(PIPELINE_STEPS.length);
              setResult({
                jobId: json.job_id ?? "",
                matchId,
                packageId: mJson.hydratedPackage.pkg.id,
                externalId: json.external_id ?? mJson.hydratedPackage.match.external_id,
                mode: "live",
              });
              setRunning(false);
              emitStudioRefresh("demo_match_created");
              toast.success(t.demo.completed);
            }
          } catch {
            // Keep polling until timeout
          }
        }, 1500);
      } else {
        clearAllTimers();
        updateOnboardingState({ demoMatch: true });
        setStageIdx(PIPELINE_STEPS.length);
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
          <div className="rounded-[8px] border border-[var(--border)] bg-[var(--elevated)] px-3 py-2 font-mono text-xs text-[var(--text-2)]">
            T1 (2) vs Hanwha Life (1) · LCK Spring Bo3 · Sponsor: Vortex Energy
          </div>

          <div className="divide-y divide-[var(--border)] rounded-[10px] border border-[var(--border)] bg-[var(--panel)]">
            {PIPELINE_STEPS.map((label, idx) => {
              const done = stageIdx > idx;
              const active = stageIdx === idx && running;
              return (
                <div
                  key={label}
                  className="flex items-center justify-between px-3 py-2.5 text-[13px]"
                >
                  <span className={done ? "text-[var(--text)]" : "text-[var(--text-2)]"}>
                    {label}
                  </span>
                  {done ? (
                    <Check className="h-4 w-4 text-[var(--success)]" />
                  ) : active ? (
                    <Loader2 className="h-4 w-4 animate-spin text-[var(--primary)]" />
                  ) : (
                    <span className="h-1.5 w-1.5 rounded-full bg-[var(--border-strong)]" />
                  )}
                </div>
              );
            })}
          </div>

          {timedOut || errorMsg ? (
            <div className="flex items-start justify-between gap-3 rounded-[10px] border border-[var(--danger)]/40 bg-[color-mix(in_srgb,var(--danger)_10%,var(--panel))] p-3.5 text-[13px]">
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
            <div className="rounded-[10px] border border-[var(--border-strong)] bg-[var(--elevated)] p-3.5 text-[13px]">
              <div className="font-medium text-[var(--success-text)]">
                {t.demo.completed}
              </div>
              <div className="mt-0.5 font-mono text-xs text-[var(--text-3)]">
                {result.externalId} · {result.mode}
              </div>
              <div className="mt-3 flex flex-wrap gap-2">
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
                {result.matchId ? (
                  <Button asChild variant="secondary" size="sm">
                    <Link
                      href={`/matches/${result.matchId}`}
                      onClick={() => onOpenChange(false)}
                    >
                      {t.demo.openMatch}
                    </Link>
                  </Button>
                ) : null}
              </div>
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
