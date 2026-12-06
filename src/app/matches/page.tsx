"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRight, ArrowUpDown, Swords } from "lucide-react";
import { toast } from "sonner";
import { useI18n } from "@/lib/i18n/context";
import { isSupabaseBrowserConfigured } from "@/lib/supabase/client";
import { useRealtimeFeed } from "@/hooks/use-realtime-feed";
import { listClientMatchesWithPackages } from "@/lib/data/demo-persistence";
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
import { Skeleton } from "@/components/ui/skeleton";
import { StatusBadge } from "@/components/status-badge";
import { EmptyState } from "@/components/studio/empty-state";
import type { ContentPackageRecord, MatchRecord } from "@/lib/supabase/types";

export default function MatchesPage() {
  const { t } = useI18n();
  const [items, setItems] = useState<
    Array<{ match: MatchRecord; pkg: ContentPackageRecord | null }>
  >([]);
  const [loading, setLoading] = useState(true);
  const [sortAsc, setSortAsc] = useState(false);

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

  const sortedItems = useMemo(() => {
    const copy = [...items];
    copy.sort((a, b) =>
      sortAsc
        ? a.match.created_at.localeCompare(b.match.created_at)
        : b.match.created_at.localeCompare(a.match.created_at)
    );
    return copy;
  }, [items, sortAsc]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-[var(--text)]">
          {t.matches.title}
        </h1>
        <p className="mt-1 text-[13px] text-[var(--text-2)]">
          {t.matches.subtitle}
        </p>
      </div>

      {loading ? (
        <Skeleton className="h-64 w-full" />
      ) : sortedItems.length === 0 ? (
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
                    className="inline-flex items-center gap-1 hover:text-[var(--text)] cursor-pointer"
                  >
                    <span>{t.matches.updatedCol}</span>
                    <ArrowUpDown className="h-3 w-3" />
                  </button>
                </TableHead>
                <TableHead className="text-end">{t.common.actions}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {sortedItems.map(({ match, pkg }) => (
                <TableRow key={match.id}>
                  <TableCell>
                    <div className="font-mono text-[12px] font-medium text-[var(--text)]">
                      {match.external_id}
                    </div>
                    <div className="text-[11px] text-[var(--text-3)]">
                      {match.payload.league}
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
