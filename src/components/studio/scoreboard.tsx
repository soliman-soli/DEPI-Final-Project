"use client";

import React from "react";
import { Calendar, MapPin, ShieldCheck, Trophy } from "lucide-react";
import { StatusBadge } from "@/components/status-badge";
import { Card } from "@/components/ui/card";
import { getMatchScore, getMatchTeams } from "@/lib/football/dossier";
import type { ContentPackageRecord, MatchRecord } from "@/lib/supabase/types";

interface ScoreboardProps {
  match: MatchRecord;
  pkg?: ContentPackageRecord | null;
}

export function Scoreboard({ match, pkg }: ScoreboardProps) {
  const p = match.payload;
  const { home, away } = getMatchTeams(p);
  const score = getMatchScore(p);

  return (
    <Card className="p-5">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border)] pb-3">
        <div>
          <div className="text-[13px] font-semibold text-[var(--text)]">
            {p.league}
            {p.round ? ` · ${p.round}` : ""}
            {p.season ? ` · ${p.season}` : ""}
          </div>
          <div className="mt-0.5 font-mono text-[11px] text-[var(--text-3)]">
            {match.external_id}
            {p.verified_source ? ` · ${p.verified_source}` : ""}
          </div>
        </div>
        {pkg ? <StatusBadge status={pkg.status} /> : null}
      </div>

      <div className="my-5 grid grid-cols-3 items-center gap-3">
        <div className="space-y-1 text-center">
          <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-[6px] border border-[var(--border-strong)] bg-[var(--canvas)] font-mono text-[13px] font-semibold text-[var(--text)]">
            {home.tag}
          </div>
          <div className="text-[13px] font-semibold text-[var(--text)]">{home.name}</div>
          <div className="text-[11px] text-[var(--text-3)]">Home</div>
        </div>

        <div className="space-y-1 text-center">
          <div className="font-mono text-3xl font-semibold tabular-nums tracking-tight text-[var(--text)]">
            {score.home} : {score.away}
          </div>
          {p.score?.ht ? (
            <div className="font-mono text-[11px] text-[var(--text-3)]">
              HT {p.score.ht.home}-{p.score.ht.away}
            </div>
          ) : null}
          {p.winner && p.winner !== "Draw" ? (
            <div className="inline-flex items-center gap-1 text-[11px] font-medium text-[var(--accent)]">
              <Trophy className="h-3 w-3" />
              <span>{p.winner}</span>
            </div>
          ) : null}
        </div>

        <div className="space-y-1 text-center">
          <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-[6px] border border-[var(--border-strong)] bg-[var(--canvas)] font-mono text-[13px] font-semibold text-[var(--text)]">
            {away.tag}
          </div>
          <div className="text-[13px] font-semibold text-[var(--text)]">{away.name}</div>
          <div className="text-[11px] text-[var(--text-3)]">Away</div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-2 border-t border-[var(--border)] pt-3 text-[12px] text-[var(--text-2)] sm:grid-cols-3">
        <div className="flex items-center gap-1.5">
          <Calendar className="h-3.5 w-3.5 text-[var(--text-3)]" />
          <span className="truncate">
            {p.date ? new Date(p.date).toLocaleDateString() : new Date(match.created_at).toLocaleDateString()}
          </span>
        </div>
        <div className="flex items-center gap-1.5">
          <MapPin className="h-3.5 w-3.5 text-[var(--text-3)]" />
          <span className="truncate">{p.venue || p.country || "Stadium"}</span>
        </div>
        <div className="flex items-center gap-1.5">
          <ShieldCheck className="h-3.5 w-3.5 text-[var(--accent)]" />
          <span className="truncate">{p.sponsor}</span>
        </div>
      </div>
    </Card>
  );
}
