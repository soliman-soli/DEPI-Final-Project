"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, Swords } from "lucide-react";
import { toast } from "sonner";
import { useI18n } from "@/lib/i18n/context";
import { useRealtimeFeed } from "@/hooks/use-realtime-feed";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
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
import type { ContentPackageRecord, MatchRecord } from "@/lib/supabase/types";

export default function MatchesPage() {
  const { t } = useI18n();
  const [items, setItems] = useState<
    Array<{ match: MatchRecord; pkg: ContentPackageRecord | null }>
  >([]);
  const [loading, setLoading] = useState(true);

  const loadMatches = useCallback(async () => {
    try {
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

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-[var(--text)]">
          {t.matches.title}
        </h1>
        <p className="mt-1 text-sm text-[var(--muted)]">{t.matches.subtitle}</p>
      </div>

      <Card>
        <CardHeader className="flex flex-row items-center gap-2">
          <Swords className="h-5 w-5 text-[var(--primary)]" />
          <CardTitle>{t.nav.matches}</CardTitle>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="space-y-3">
              <Skeleton className="h-12 w-full" />
              <Skeleton className="h-12 w-full" />
              <Skeleton className="h-12 w-full" />
            </div>
          ) : items.length === 0 ? (
            <p className="py-8 text-center text-sm text-[var(--muted)]">
              {t.common.empty}
            </p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>{t.matches.externalId}</TableHead>
                  <TableHead>{t.matches.league}</TableHead>
                  <TableHead>{t.matches.matchup}</TableHead>
                  <TableHead>{t.matches.score}</TableHead>
                  <TableHead>{t.matches.packageStatus}</TableHead>
                  <TableHead>{t.matches.createdAt}</TableHead>
                  <TableHead className="text-end">{t.common.actions}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {items.map(({ match, pkg }) => (
                  <TableRow key={match.id}>
                    <TableCell className="font-mono text-xs">
                      {match.external_id}
                    </TableCell>
                    <TableCell>{match.payload.league}</TableCell>
                    <TableCell className="font-medium">
                      {match.payload.teams.home.name} vs{" "}
                      {match.payload.teams.away.name}
                    </TableCell>
                    <TableCell className="font-mono">
                      {match.payload.teams.home.score} -{" "}
                      {match.payload.teams.away.score}
                    </TableCell>
                    <TableCell>
                      <StatusBadge status={pkg?.status ?? match.status} />
                    </TableCell>
                    <TableCell className="font-mono text-xs text-[var(--muted)]">
                      {new Date(match.created_at).toLocaleDateString()}
                    </TableCell>
                    <TableCell className="text-end">
                      <Button asChild variant="outline" size="sm">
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
          )}
        </CardContent>
      </Card>
    </div>
  );
}
