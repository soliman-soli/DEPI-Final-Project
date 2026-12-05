"use client";

import React from "react";
import Link from "next/link";
import { ArrowRight, Crown, Radio } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { CountUp } from "@/components/react-bits/count-up";
import { StatusBadge } from "@/components/status-badge";
import type { ContentPackageRecord, MatchRecord } from "@/lib/supabase/types";

interface ScoreboardCardProps {
  match: MatchRecord;
  pkg: ContentPackageRecord | null;
  label?: string;
  compact?: boolean;
}

export function ScoreboardCard({
  match,
  pkg,
  label,
  compact = false,
}: ScoreboardCardProps) {
  const { home, away } = match.payload.teams;
  const totalGames = Math.max(home.score + away.score, 3);
  const isLiveReview =
    pkg?.status === "in_review" ||
    pkg?.status === "drafting" ||
    pkg?.status === "changes_requested";

  const parseKda = match.payload.mvp.kda.split("/").map((n) => Number(n) || 0);

  return (
    <div className="relative overflow-hidden rounded-[20px] border border-[var(--border)] bg-[var(--surface)] p-5 shadow-[0_14px_34px_-18px_color-mix(in_srgb,var(--primary)_32%,transparent)] sm:p-6">
      <div
        aria-hidden="true"
        className="pitch-grid-bg pointer-events-none absolute inset-0 opacity-40"
      />

      <div className="relative z-10 space-y-5">
        {/* Top Broadcast Bar */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            {isLiveReview ? (
              <Badge variant="danger" className="font-mono uppercase">
                <Radio className="h-3 w-3 animate-pulse" />
                LIVE REVIEW
              </Badge>
            ) : (
              <Badge variant="default" className="font-mono uppercase">
                FINAL
              </Badge>
            )}
            <span className="font-display text-sm uppercase tracking-wider text-[var(--muted)]">
              {label ?? `${match.payload.league} • ${match.payload.format}`}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <Badge variant="outline" className="font-mono text-[11px]">
              {match.external_id}
            </Badge>
            {pkg ? <StatusBadge status={pkg.status} /> : null}
          </div>
        </div>

        {/* Scoreboard Row */}
        <div className="grid grid-cols-1 items-center gap-4 rounded-[16px] border border-[var(--border)] bg-[var(--bg)]/85 p-4 sm:grid-cols-[1fr_auto_1fr]">
          {/* Home Team */}
          <div className="flex items-center justify-between gap-3 sm:justify-start">
            <div className="flex items-center gap-3">
              <div className="flex h-12 w-12 items-center justify-center rounded-[14px] border border-[var(--primary)]/40 bg-[color-mix(in_srgb,var(--primary)_14%,var(--surface))] font-display text-lg text-[var(--primary)]">
                {home.tag}
              </div>
              <div>
                <div className="font-display text-xl uppercase tracking-wide text-[var(--text)]">
                  {home.name}
                </div>
                <div className="mt-1 flex items-center gap-1.5">
                  {Array.from({ length: totalGames }).map((_, idx) => (
                    <span
                      key={idx}
                      aria-label={idx < home.score ? "Game won" : "Game not won"}
                      className={`h-2.5 w-2.5 rounded-full ${
                        idx < home.score
                          ? "bg-[var(--primary)]"
                          : "bg-[var(--border)]"
                      }`}
                    />
                  ))}
                </div>
              </div>
            </div>
            <span className="font-display text-4xl tabular-nums text-[var(--text)] sm:hidden">
              {home.score}
            </span>
          </div>

          {/* Series Score */}
          <div className="hidden items-center justify-center gap-4 rounded-[14px] border border-[var(--border)] bg-[var(--surface)] px-5 py-2.5 sm:flex">
            <span
              className={`font-display text-4xl tabular-nums ${
                home.score >= away.score
                  ? "text-[var(--primary)]"
                  : "text-[var(--muted)]"
              }`}
            >
              {home.score}
            </span>
            <span className="font-mono text-lg text-[var(--muted)]">-</span>
            <span
              className={`font-display text-4xl tabular-nums ${
                away.score > home.score
                  ? "text-[var(--primary)]"
                  : "text-[var(--muted)]"
              }`}
            >
              {away.score}
            </span>
          </div>

          {/* Away Team */}
          <div className="flex items-center justify-between gap-3 sm:justify-end">
            <span className="font-display text-4xl tabular-nums text-[var(--text)] sm:hidden">
              {away.score}
            </span>
            <div className="flex items-center gap-3 sm:flex-row-reverse">
              <div className="flex h-12 w-12 items-center justify-center rounded-[14px] border border-[var(--border)] bg-[var(--surface)] font-display text-lg text-[var(--text)]">
                {away.tag}
              </div>
              <div className="sm:text-end">
                <div className="font-display text-xl uppercase tracking-wide text-[var(--text)]">
                  {away.name}
                </div>
                <div className="mt-1 flex items-center gap-1.5 sm:justify-end">
                  {Array.from({ length: totalGames }).map((_, idx) => (
                    <span
                      key={idx}
                      aria-label={idx < away.score ? "Game won" : "Game not won"}
                      className={`h-2.5 w-2.5 rounded-full ${
                        idx < away.score
                          ? "bg-[var(--primary)]"
                          : "bg-[var(--border)]"
                      }`}
                    />
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* MVP Spotlight + Actions */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="amber-glow flex flex-wrap items-center gap-3 rounded-[14px] border border-[var(--warning)]/40 bg-[color-mix(in_srgb,var(--warning)_10%,var(--bg))] px-4 py-2.5">
            <Crown className="h-4 w-4 text-[var(--warning)]" />
            <span className="font-display text-xs uppercase tracking-widest text-[var(--warning)]">
              MVP SPOTLIGHT
            </span>
            <span className="text-sm font-bold text-[var(--text)]">
              {match.payload.mvp.player}
            </span>
            <Badge variant="outline" className="font-mono text-[11px]">
              {match.payload.mvp.role}
            </Badge>
            <span className="font-mono text-xs font-semibold tabular-nums text-[var(--text)]">
              KDA <CountUp to={parseKda[0] ?? 0} />/
              <CountUp to={parseKda[1] ?? 0} />/
              <CountUp to={parseKda[2] ?? 0} /> •{" "}
              {match.payload.mvp.damage_share} DMG
            </span>
          </div>

          {!compact ? (
            <div className="flex flex-wrap items-center gap-2">
              <Button asChild variant="outline" size="sm">
                <Link href={`/matches/${match.id}`}>
                  <span>Match Telemetry</span>
                  <ArrowRight className="h-3.5 w-3.5 rtl:rotate-180" />
                </Link>
              </Button>
              {pkg ? (
                <Button asChild size="sm">
                  <Link href={`/packages/${pkg.id}`}>
                    <span>Broadcast Package</span>
                    <ArrowRight className="h-3.5 w-3.5 rtl:rotate-180" />
                  </Link>
                </Button>
              ) : null}
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}
