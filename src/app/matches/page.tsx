"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRight, ArrowUpDown, Play, Search, Swords } from "lucide-react";
import { toast } from "sonner";
import { useI18n } from "@/lib/i18n/context";
import { isSupabaseBrowserConfigured } from "@/lib/supabase/client";
import { useRealtimeFeed } from "@/hooks/use-realtime-feed";
import { listClientMatchesWithPackages } from "@/lib/data/demo-persistence";
import { triggerDemoModal } from "@/components/layout/portal-shell";
import { cn } from "@/lib/utils";
import { Card } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { StatusBadge } from "@/components/status-badge";
import { EmptyState } from "@/components/studio/empty-state";
import type { ContentPackageRecord, MatchRecord } from "@/lib/supabase/types";

const STATUS_FILTERS = [
  "all",
  "in_review",
  "changes_requested",
  "approved",
  "published",
] as const;

export default function MatchesPage() {
  const { t } = useI18n();
  const [items, setItems] = useState<
    Array<{ match: MatchRecord; pkg: ContentPackageRecord | null }>
  >([]);
  const [loading, setLoading] = useState(true);
  const [sortAsc, setSortAsc] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] =
    useState<(typeof STATUS_FILTERS)[number]>("all");

  const loadMatches = useCallback(async () => {
    try {
      if (!isSupabaseBrowserConfigured()) {
        setItems(listClientMatchesWithPackages());
        setLoading(false);
        return;
      }
      const res = await fetch("/api/matches", { cache: "no-store" });
      if (!res.ok) throw new Error("Failed to load matches");
      const json = await res.json();
      setItems(json.items ?? []);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to load matches");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadMatches();
  }, [loadMatches]);

  useRealtimeFeed(loadMatches);

  const filteredAndSorted = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const filtered = items.filter(({ match, pkg }) => {
      const effectiveStatus = pkg?.status ?? match.status;
      if (statusFilter !== "all" && effectiveStatus !== statusFilter) {
        return false;
      }
      if (!q) return true;
      return (
        match.external_id.toLowerCase().includes(q) ||
        match.payload.league.toLowerCase().includes(q) ||
        match.payload.sponsor.toLowerCase().includes(q) ||
        match.payload.teams.home.name.toLowerCase().includes(q) ||
        match.payload.teams.away.name.toLowerCase().includes(q)
      );
    });

    filtered.sort((a, b) =>
      sortAsc
        ? a.match.created_at.localeCompare(b.match.created_at)
        : b.match.created_at.localeCompare(a.match.created_at),
    );
    return filtered;
  }, [items, searchQuery, statusFilter, sortAsc]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-[var(--text)]">
            {t.matches.title}
          </h1>
          <p className="mt-1 text-[13px] text-[var(--text-2)]">
            {t.matches.subtitle}
          </p>
        </div>

        <Button onClick={() => triggerDemoModal()}>
          <Play className="h-3.5 w-3.5" />
          <span>{t.common.runDemoMatch}</span>
        </Button>
      </div>

      {/* Search & Status Filters */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="relative w-full max-w-sm">
          <Search className="pointer-events-none absolute start-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--text-3)]" />
          <Input
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={t.matches.searchPlaceholder}
            className="ps-8"
          />
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {STATUS_FILTERS.map((status) => {
            const active = statusFilter === status;
            return (
              <button
                key={status}
                type="button"
                onClick={() => setStatusFilter(status)}
                className={cn(
                  "cursor-pointer rounded-[6px] border px-2.5 py-1 text-xs font-medium transition-colors",
                  active
                    ? "border-[var(--border-strong)] bg-[var(--hover)] text-[var(--text)]"
                    : "border-[var(--border)] bg-[var(--panel)] text-[var(--text-2)] hover:bg-[var(--hover)] hover:text-[var(--text)]",
                )}
              >
                {status === "all" ? t.common.all : status.replace("_", " ")}
              </button>
            );
          })}
        </div>
      </div>

      {loading ? (
        <Skeleton className="h-64 w-full" />
      ) : filteredAndSorted.length === 0 ? (
        <EmptyState
          icon={<Swords className="h-4 w-4" />}
          message={t.common.empty}
        />
      ) : (
        <Card className="overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>{t.matches.matchCol}</TableHead>
                <TableHead>{t.matches.teamsCol}</TableHead>
                <TableHead>{t.matches.statusCol}</TableHead>
                <TableHead className="text-end">{t.matches.packagesCol}</TableHead>
                <TableHead>
                  <button
                    type="button"
                    onClick={() => setSortAsc((prev) => !prev)}
                    className="inline-flex cursor-pointer items-center gap-1 hover:text-[var(--text)]"
                  >
                    <span>{t.matches.updatedCol}</span>
                    <ArrowUpDown className="h-3 w-3" />
                  </button>
                </TableHead>
                <TableHead className="text-end">{t.common.actions}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredAndSorted.map(({ match, pkg }) => (
                <TableRow key={match.id}>
                  <TableCell>
                    <div className="font-mono text-[12px] font-medium text-[var(--text)]">
                      {match.external_id}
                    </div>
                    <div className="text-[11px] text-[var(--text-3)]">
                      {match.payload.league} · {match.payload.sponsor}
                    </div>
                  </TableCell>
                  <TableCell>
                    <span className="font-medium text-[var(--text)]">
                      {match.payload.teams.home.name}
                    </span>{" "}
                    <span className="mx-1 font-mono tabular-nums text-[var(--text-2)]">
                      {match.payload.teams.home.score} -{" "}
                      {match.payload.teams.away.score}
                    </span>{" "}
                    <span className="font-medium text-[var(--text)]">
                      {match.payload.teams.away.name}
                    </span>
                  </TableCell>
                  <TableCell>
                    <StatusBadge status={pkg?.status ?? match.status} />
                  </TableCell>
                  <TableCell className="text-end font-mono tabular-nums text-[var(--text-2)]">
                    {pkg ? "1" : "0"}
                  </TableCell>
                  <TableCell className="font-mono text-[12px] tabular-nums text-[var(--text-3)]">
                    {new Date(match.created_at).toLocaleDateString()}
                  </TableCell>
                  <TableCell className="text-end">
                    <Button
                      asChild
                      variant="ghost"
                      size="sm"
                      className="opacity-85 group-hover:opacity-100"
                    >
                      <Link href={`/matches/${match.id}`}>
                        <span>{t.common.viewDetails}</span>
                        <ArrowRight className="h-3.5 w-3.5 rtl:rotate-180" />
                      </Link>
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Card>
      )}
    </div>
  );
}
