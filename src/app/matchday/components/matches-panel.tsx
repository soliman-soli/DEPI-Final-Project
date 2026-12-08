"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRight, Library, Sparkles, Swords } from "lucide-react";
import { toast } from "sonner";
import { useI18n } from "@/lib/i18n/context";
import { isSupabaseBrowserConfigured } from "@/lib/supabase/client";
import { getMatchScore, getMatchTeams } from "@/lib/football/dossier";
import { useRealtimeFeed } from "@/hooks/use-realtime-feed";
import { listClientMatchesWithPackages } from "@/lib/data/demo-persistence";
import type { ContentPackageRecord, MatchRecord } from "@/lib/supabase/types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/studio/empty-state";
import { ErrorState } from "@/components/studio/error-state";
import { PageHeader } from "@/components/studio/page-header";
import { StatusBadge } from "@/components/status-badge";

interface MatchWithPackages {
  match: MatchRecord;
  pkg?: ContentPackageRecord | null;
  packages?: ContentPackageRecord[];
}

export default function MatchesPage() {
  const { t, lang } = useI18n();
  const tr = (en: string, ar: string) => (lang === "ar" ? ar : en);

  const [items, setItems] = useState<MatchWithPackages[]>([]);
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const loadMatches = useCallback(async () => {
    setErrorMsg(null);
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
      const msg = err instanceof Error ? err.message : "Failed to load matches";
      setErrorMsg(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadMatches();
  }, [loadMatches]);

  useRealtimeFeed(loadMatches);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return items;
    return items.filter(({ match }) => {
      const { home, away } = getMatchTeams(match.payload);
      return `${match.external_id} ${match.payload.league} ${match.payload.country ?? ""} ${home.name} ${away.name} ${match.payload.sponsor}`
        .toLowerCase()
        .includes(q);
    });
  }, [items, query]);

  return (
    <div className="space-y-6">
      <PageHeader
        title={t.matches.title}
        subtitle={t.matches.subtitle}
        actions={
          <Link href="/matchday?tab=library">
            <Button size="sm">
              <Library className="h-3.5 w-3.5" />
              <span>{t.nav.library}</span>
            </Button>
          </Link>
        }
      />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <Input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={t.matches.searchPlaceholder}
          className="max-w-md"
        />
        <span className="font-mono text-xs text-[var(--text-3)]">
          {filtered.length} {tr("matches", "مباراة")}
        </span>
      </div>

      {errorMsg ? (
        <ErrorState message={errorMsg} onRetry={loadMatches} retryLabel={t.common.retry} />
      ) : loading ? (
        <div className="space-y-3">
          <Skeleton className="h-24 w-full" />
          <Skeleton className="h-24 w-full" />
        </div>
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={<Swords className="h-4 w-4" />}
          message={t.story.noImportedMatches}
          action={
            <Link href="/matchday?tab=library">
              <Button>{t.story.goToLibrary}</Button>
            </Link>
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-4">
          {filtered.map(({ match, pkg, packages }) => {
            const { home, away } = getMatchTeams(match.payload);
            const score = getMatchScore(match.payload);
            const pkgs = packages ?? (pkg ? [pkg] : []);
            const primaryPkg = pkgs[0];
            return (
              <Card key={match.id}>
                <CardContent className="flex flex-wrap items-center justify-between gap-4 p-5">
                  <div className="min-w-0 space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs text-[var(--text-3)]">
                        {match.external_id}
                      </span>
                      <Badge variant="outline">{match.payload.league}</Badge>
                      {match.payload.round && (
                        <Badge variant="outline">{match.payload.round}</Badge>
                      )}
                      {match.payload.season && (
                        <Badge variant="outline">{match.payload.season}</Badge>
                      )}
                    </div>

                    <div className="text-base font-semibold text-[var(--text)]">
                      {home.name}{" "}
                      <span className="mx-1.5 font-mono text-[var(--accent)]">
                        {score.home} : {score.away}
                      </span>{" "}
                      {away.name}
                    </div>

                    <div className="flex flex-wrap items-center gap-3 text-xs text-[var(--text-2)]">
                      <span>{match.payload.sponsor}</span>
                      <span>·</span>
                      <span>
                        {pkgs.length} {t.matches.packagesCol}
                      </span>
                      {match.payload.venue && (
                        <>
                          <span>·</span>
                          <span>{match.payload.venue}</span>
                        </>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {primaryPkg && <StatusBadge status={primaryPkg.status} />}
                    <Link href={`/matchday?tab=story&external_id=${encodeURIComponent(match.external_id)}`}>
                      <Button size="sm" variant="secondary">
                        <Sparkles className="h-3.5 w-3.5 text-[var(--accent)]" />
                        <span>{t.library.openStory}</span>
                      </Button>
                    </Link>
                    <Link href={`/matches/${match.id}`}>
                      <Button size="sm">
                        <span>{t.common.viewDetails}</span>
                        <ArrowRight className="h-3.5 w-3.5" />
                      </Button>
                    </Link>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
