import React from "react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { StatusBadge } from "@/components/status-badge";
import type { ContentPackageRecord, MatchRecord } from "@/lib/supabase/types";

interface ScoreboardProps {
  match: MatchRecord;
  pkg?: ContentPackageRecord | null;
}

export function Scoreboard({ match, pkg }: ScoreboardProps) {
  const { home, away } = match.payload.teams;
  const totalGames = Math.max(home.score + away.score, 3);

  return (
    <Card className="p-4 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border)] pb-3">
        <div className="flex items-center gap-2">
          <span className="text-[12px] font-medium text-[var(--text-2)]">
            {match.payload.league} · {match.payload.format}
          </span>
          <span className="font-mono text-[11px] text-[var(--text-3)]">
            {match.external_id}
          </span>
        </div>
        {pkg ? <StatusBadge status={pkg.status} /> : null}
      </div>

      <div className="mt-4 grid grid-cols-[1fr_auto_1fr] items-center gap-4">
        <div className="space-y-1.5">
          <div className="flex items-center gap-2">
            <span className="inline-flex h-7 w-9 items-center justify-center rounded-[6px] border border-[var(--border)] bg-[var(--elevated)] font-mono text-xs font-medium">
              {home.tag}
            </span>
            <span className="text-[14px] font-semibold text-[var(--text)]">
              {home.name}
            </span>
          </div>
          <div className="flex items-center gap-1">
            {Array.from({ length: totalGames }).map((_, idx) => (
              <span
                key={idx}
                className={`h-1.5 w-3 rounded-[2px] ${
                  idx < home.score ? "bg-[var(--primary)]" : "bg-[var(--border)]"
                }`}
              />
            ))}
          </div>
        </div>

        <div className="rounded-[8px] border border-[var(--border)] bg-[var(--canvas)] px-3.5 py-1.5 font-mono text-lg font-semibold tabular-nums text-[var(--text)]">
          {home.score} - {away.score}
        </div>

        <div className="space-y-1.5 text-end">
          <div className="flex items-center justify-end gap-2">
            <span className="text-[14px] font-semibold text-[var(--text)]">
              {away.name}
            </span>
            <span className="inline-flex h-7 w-9 items-center justify-center rounded-[6px] border border-[var(--border)] bg-[var(--elevated)] font-mono text-xs font-medium">
              {away.tag}
            </span>
          </div>
          <div className="flex items-center justify-end gap-1">
            {Array.from({ length: totalGames }).map((_, idx) => (
              <span
                key={idx}
                className={`h-1.5 w-3 rounded-[2px] ${
                  idx < away.score ? "bg-[var(--primary)]" : "bg-[var(--border)]"
                }`}
              />
            ))}
          </div>
        </div>
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border)] pt-3 text-[12px]">
        <div className="flex items-center gap-2">
          <Badge variant="outline">MVP</Badge>
          <span className="font-medium text-[var(--text)]">
            {match.payload.mvp.player}
          </span>
          <span className="font-mono text-[var(--text-3)]">
            {match.payload.mvp.role}
          </span>
        </div>
        <div className="font-mono text-[12px] tabular-nums text-[var(--text-2)]">
          KDA {match.payload.mvp.kda} · {match.payload.mvp.damage_share} DMG
        </div>
      </div>
    </Card>
  );
}
