"use client";

import React, { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import { useI18n } from "@/lib/i18n/context";
import { useRealtimeFeed } from "@/hooks/use-realtime-feed";
import { ScoreboardCard } from "@/components/sport/scoreboard-card";
import { StudioMascot } from "@/components/sport/studio-mascot";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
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
        <h1 className="font-display text-3xl uppercase tracking-tight text-[var(--text)] sm:text-4xl">
          {t.matches.title}
        </h1>
        <p className="mt-1 text-sm text-[var(--muted)]">{t.matches.subtitle}</p>
      </div>

      {loading ? (
        <div className="space-y-4">
          <Skeleton className="h-44 w-full rounded-[20px]" />
          <Skeleton className="h-44 w-full rounded-[20px]" />
        </div>
      ) : items.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center py-12 text-center">
            <StudioMascot size={110} mood="calm" />
            <p className="mt-3 text-sm text-[var(--muted)]">{t.common.empty}</p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-5">
          {items.map(({ match, pkg }) => (
            <ScoreboardCard key={match.id} match={match} pkg={pkg} />
          ))}
        </div>
      )}
    </div>
  );
}
