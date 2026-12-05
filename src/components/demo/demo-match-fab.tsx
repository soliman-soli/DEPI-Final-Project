"use client";

import React, { useState } from "react";
import Link from "next/link";
import { CheckCircle2, Loader2, Play, Sparkles } from "lucide-react";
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
  "WF1: Verified Match Telemetry Intake",
  "WF2.1: Match Stats Researcher",
  "WF2.2: Bilingual Social Writer (EN + AR-EG)",
  "WF2.3: Sponsor Compliance RAG Editor",
  "WF2.4: Code Validator & Designer Brief",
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
  const [stageIdx, setStageIdx] = useState(-1);
  const [result, setResult] = useState<{
    matchId: string;
    packageId: string;
    externalId: string;
    mode: string;
  } | null>(null);

  const runSimulation = async () => {
    setRunning(true);
    setResult(null);
    setStageIdx(0);

    const stepTimers: number[] = [];
    for (let i = 1; i < PIPELINE_STEPS.length; i++) {
      stepTimers.push(
        window.setTimeout(() => setStageIdx(i), i * 320)
      );
    }

    try {
      const res = await fetch("/api/n8n/intake", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          payload: DEMO_PAYLOAD,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.error || "Failed to run demo match");
      }

      window.setTimeout(() => {
        setStageIdx(PIPELINE_STEPS.length);
        setResult({
          matchId: json.match_id,
          packageId: json.package_id,
          externalId: json.external_id,
          mode: json.mode,
        });
        setRunning(false);
        emitStudioRefresh("demo_match_created");
        toast.success(t.demo.completed);
      }, 1500);
    } catch (err) {
      stepTimers.forEach((id) => window.clearTimeout(id));
      setRunning(false);
      toast.error(err instanceof Error ? err.message : "Demo run failed");
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-[var(--primary)]" />
            {t.demo.title}
          </DialogTitle>
          <DialogDescription>{t.demo.subtitle}</DialogDescription>
        </DialogHeader>

        <div className="mt-4 space-y-3">
          <div className="rounded-[10px] border border-[var(--border)] bg-[var(--bg)] p-3 font-mono text-xs text-[var(--muted)]">
            T1 (2) vs Hanwha Life (1) • LCK Spring Bo3 • Sponsor: Vortex Energy
          </div>

          <div className="space-y-2">
            {PIPELINE_STEPS.map((label, idx) => {
              const done = stageIdx > idx;
              const active = stageIdx === idx && running;
              return (
                <div
                  key={label}
                  className="flex items-center justify-between rounded-[10px] border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-sm"
                >
                  <span>{label}</span>
                  {done ? (
                    <CheckCircle2 className="h-4 w-4 text-[var(--primary)]" />
                  ) : active ? (
                    <Loader2 className="h-4 w-4 animate-spin text-[var(--accent)]" />
                  ) : (
                    <span className="h-2 w-2 rounded-full bg-[var(--border)]" />
                  )}
                </div>
              );
            })}
          </div>

          {result ? (
            <div className="rounded-[10px] border border-[var(--primary)]/40 bg-[color-mix(in_srgb,var(--primary)_10%,transparent)] p-3.5 text-sm">
              <div className="font-semibold text-[var(--primary)]">
                {t.demo.completed}
              </div>
              <div className="mt-1 font-mono text-xs text-[var(--muted)]">
                {result.externalId} • mode: {result.mode}
              </div>
              <div className="mt-3 flex flex-wrap gap-2">
                <Button asChild size="sm">
                  <Link
                    href={`/matches/${result.matchId}`}
                    onClick={() => onOpenChange(false)}
                  >
                    {t.demo.openMatch}
                  </Link>
                </Button>
                <Button asChild variant="outline" size="sm">
                  <Link
                    href={`/packages/${result.packageId}`}
                    onClick={() => onOpenChange(false)}
                  >
                    {t.demo.openPkg}
                  </Link>
                </Button>
              </div>
            </div>
          ) : null}

          <div className="flex justify-end gap-2 pt-2">
            <Button
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={running}
            >
              {t.common.close}
            </Button>
            <Button onClick={runSimulation} disabled={running}>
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
        </div>
      </DialogContent>
    </Dialog>
  );
}

export function DemoMatchFloatingButton({
  onOpen,
}: {
  onOpen: () => void;
}) {
  const { t } = useI18n();
  return (
    <Button
      onClick={onOpen}
      size="lg"
      className="fixed bottom-20 end-4 z-40 rounded-full shadow-xl emerald-glow lg:bottom-6 lg:end-6"
    >
      <Play className="h-4 w-4" />
      <span>{t.common.runDemoMatch}</span>
    </Button>
  );
}
