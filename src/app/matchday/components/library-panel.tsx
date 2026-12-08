"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { AlertTriangle, CheckCircle2, CheckSquare, Download, Library, Search, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { useI18n } from "@/lib/i18n/context";
import { isSupabaseBrowserConfigured } from "@/lib/supabase/client";
import { getMatchScore, getMatchTeams } from "@/lib/football/dossier";
import { emitStudioRefresh, useRealtimeFeed } from "@/hooks/use-realtime-feed";
import { listClientMatchesWithPackages } from "@/lib/data/demo-persistence";
import type { ContentPackageRecord, MatchRecord, PipelineRunRecord } from "@/lib/supabase/types";
import type { LibraryFixtureItem } from "@/app/api/library/list/route";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/studio/empty-state";
import { ErrorState } from "@/components/studio/error-state";
import { PageHeader } from "@/components/studio/page-header";

const LEAGUE_PRESETS = [
  { id: 39, name: "Premier League", country: "England" },
  { id: 233, name: "Egyptian Premier League", country: "Egypt" },
  { id: 2, name: "UEFA Champions League", country: "Europe" },
  { id: 3, name: "UEFA Europa League", country: "Europe" },
] as const;

const SEASONS = [2024, 2023, 2022] as const;
const SESSION_IMPORTS_KEY = "matchday-studio-session-imports";

export default function MatchLibraryPage() {
  const { t, lang } = useI18n();
  const tr = (en: string, ar: string) => (lang === "ar" ? ar : en);

  const [leagueId, setLeagueId] = useState<number>(39);
  const [season, setSeason] = useState<2022 | 2023 | 2024>(2024);
  const [teamId, setTeamId] = useState<string>("");
  const [sponsorInput, setSponsorInput] = useState<string>("");
  const [searchQuery, setSearchQuery] = useState<string>("");

  const [fixtures, setFixtures] = useState<LibraryFixtureItem[]>([]);
  const [importedMatches, setImportedMatches] = useState<
    Array<{ match: MatchRecord; pkg?: ContentPackageRecord | null; packages?: ContentPackageRecord[] }>
  >([]);
  const [loadingFixtures, setLoadingFixtures] = useState(false);
  const [importingId, setImportingId] = useState<string | number | null>(null);
  const [recentRuns, setRecentRuns] = useState<PipelineRunRecord[]>([]);
  const [warnings, setWarnings] = useState<string[]>([]);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [sessionImports, setSessionImports] = useState<number>(0);

  useEffect(() => {
    try {
      const saved = window.sessionStorage.getItem(SESSION_IMPORTS_KEY);
      if (saved) setSessionImports(Number(saved) || 0);
    } catch {
      // ignore
    }
  }, []);

  const loadImportedMatches = useCallback(async () => {
    try {
      if (!isSupabaseBrowserConfigured()) {
        setImportedMatches(listClientMatchesWithPackages());
        return;
      }
      const [mRes, rRes] = await Promise.all([
        fetch("/api/matches", { cache: "no-store" }),
        fetch("/api/pipeline-runs", { cache: "no-store" }),
      ]);
      if (mRes.ok) {
        const json = await mRes.json();
        setImportedMatches(json.items ?? []);
      }
      if (rRes.ok) {
        const rJson = (await rRes.json()) as { runs?: PipelineRunRecord[] };
        setRecentRuns(rJson.runs ?? []);
      }
    } catch {
      // ignore non-fatal load
    }
  }, []);

  useEffect(() => {
    void loadImportedMatches();
  }, [loadImportedMatches]);

  useRealtimeFeed(loadImportedMatches);

  const handleLoadFixtures = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setWarnings([]);
    setLoadingFixtures(true);

    try {
      const numericTeam = teamId.trim() ? Number(teamId.trim()) : undefined;
      if (teamId.trim() && (!Number.isInteger(numericTeam) || (numericTeam ?? 0) <= 0)) {
        throw new Error(tr("Team ID must be a positive integer", "معرّف الفريق يجب أن يكون رقماً صحيحاً موجباً"));
      }

      const res = await fetch("/api/library/list", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          league_id: leagueId,
          season,
          team_id: numericTeam,
        }),
      });
      const json = (await res.json()) as {
        fixtures?: LibraryFixtureItem[];
        warnings?: string[];
        error?: string;
      };
      if (!res.ok) throw new Error(json.error || "Failed to load fixtures");
      setFixtures(json.fixtures ?? []);
      setWarnings(json.warnings ?? []);
      if ((json.fixtures ?? []).length === 0) {
        toast.info(tr("No fixtures returned for this filter.", "لا توجد مباريات لهذا الفلتر."));
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Failed to load fixtures";
      setErrorMsg(msg);
      toast.error(msg);
    } finally {
      setLoadingFixtures(false);
    }
  };

  const handleImport = async (fixture: LibraryFixtureItem) => {
    setImportingId(fixture.fixture_id);
    setWarnings([]);
    try {
      const res = await fetch("/api/library/import", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fixture_id: fixture.fixture_id,
          sponsor: sponsorInput.trim() || undefined,
        }),
      });
      const json = (await res.json()) as {
        ok?: boolean;
        alreadyImported?: boolean;
        external_id?: string;
        summary?: string | null;
        warnings?: string[];
        error?: string;
      };
      if (!res.ok) throw new Error(json.error || "Import failed");

      const nextCount = sessionImports + 1;
      setSessionImports(nextCount);
      try {
        window.sessionStorage.setItem(SESSION_IMPORTS_KEY, String(nextCount));
      } catch {
        // ignore
      }

      if (Array.isArray(json.warnings) && json.warnings.length > 0) {
        setWarnings(json.warnings);
      }

      setFixtures((prev) =>
        prev.map((item) =>
          item.fixture_id === fixture.fixture_id
            ? { ...item, imported: true, external_id: json.external_id ?? item.external_id }
            : item
        )
      );

      toast.success(
        json.alreadyImported
          ? tr("Match dossier refreshed (upserted cleanly)", "تم تحديث ملف المباراة بدون تكرار")
          : json.summary
            ? `${fixture.home_team} vs ${fixture.away_team}: ${json.summary}`
            : tr("Import queued with n8n Match Library", "تم إرسال طلب الاستيراد إلى n8n")
      );
      emitStudioRefresh("match_imported");
      void loadImportedMatches();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to import fixture");
    } finally {
      setImportingId(null);
    }
  };

  const filteredFixtures = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = !q
      ? fixtures
      : fixtures.filter((f) =>
          `${f.external_id} ${f.home_team} ${f.away_team} ${f.round} ${f.league} ${f.venue ?? ""}`
            .toLowerCase()
            .includes(q)
        );
    return [...list].sort((a, b) => Number(Boolean(b.imported)) - Number(Boolean(a.imported)));
  }, [fixtures, searchQuery]);

  return (
    <div className="space-y-6">
      <PageHeader
        title={t.library.title}
        subtitle={t.library.subtitle}
        actions={
          <div className="flex items-center gap-2 rounded-md border border-[var(--border)] bg-[var(--panel)] px-3 py-1.5 text-xs">
            <span className="text-[var(--text-2)]">{t.library.sessionImports}:</span>
            <strong className="font-mono text-[var(--accent)]">{sessionImports}</strong>
          </div>
        }
      />

      <div className="flex items-start gap-2.5 rounded-lg border border-[var(--border)] bg-[var(--panel)] px-4 py-3 text-xs text-[var(--text-2)]">
        <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent)]" />
        <span>{t.library.rateLimitNote}</span>
      </div>

      {/* Competition & Season Query Card */}
      <Card>
        <CardHeader>
          <CardTitle>{tr("Query API-Football via n8n", "الاستعلام عن المباريات عبر n8n")}</CardTitle>
          <CardDescription>
            {tr(
              "Seasons are restricted to 2022, 2023, and 2024 on the free tier.",
              "المواسم المتاحة محددة بـ 2022 و 2023 و 2024."
            )}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleLoadFixtures} className="grid grid-cols-1 gap-3 md:grid-cols-5">
            <div className="md:col-span-2">
              <label className="mb-1 block text-xs font-medium text-[var(--text-2)]">
                {t.library.leagueLabel}
              </label>
              <select
                value={leagueId}
                onChange={(e) => setLeagueId(Number(e.target.value))}
                className="flex h-9 w-full rounded-[6px] border border-[var(--border-strong)] bg-[var(--panel)] px-3 text-[13px] text-[var(--text)]"
              >
                {LEAGUE_PRESETS.map((league) => (
                  <option key={league.id} value={league.id}>
                    {league.name} ({league.id}) — {league.country}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-[var(--text-2)]">
                {t.library.seasonLabel}
              </label>
              <select
                value={season}
                onChange={(e) => setSeason(Number(e.target.value) as 2022 | 2023 | 2024)}
                className="flex h-9 w-full rounded-[6px] border border-[var(--border-strong)] bg-[var(--panel)] px-3 text-[13px] text-[var(--text)]"
              >
                {SEASONS.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-[var(--text-2)]">
                {t.library.teamIdLabel}
              </label>
              <Input
                value={teamId}
                onChange={(e) => setTeamId(e.target.value)}
                placeholder="e.g. 33"
                inputMode="numeric"
              />
            </div>

            <div className="flex items-end">
              <Button type="submit" disabled={loadingFixtures} className="w-full">
                <Search className="h-4 w-4" />
                <span>{loadingFixtures ? t.common.loading : t.library.loadFixtures}</span>
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      {errorMsg && <ErrorState message={errorMsg} />}

      {warnings.length > 0 && (
        <Card className="border-[var(--warning)]/50">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-sm text-[var(--warning-text)]">
              <AlertTriangle className="h-4 w-4" />
              <span>{t.library.warningsTitle}</span>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="list-disc space-y-1 ps-5 text-xs text-[var(--text-2)]">
              {warnings.map((w, idx) => (
                <li key={idx}>{w}</li>
              ))}
            </ul>
          </CardContent>
        </Card>
      )}

      {/* Loaded Fixtures */}
      <Card>
        <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <CardTitle>{tr("API-Football fixtures", "مباريات API-Football")}</CardTitle>
            <CardDescription>
              {tr(
                "Optional sponsor override applied on import; defaults to playbook active sponsor.",
                "راعي اختياري عند الاستيراد."
              )}
            </CardDescription>
          </div>
          <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto">
            <Input
              value={sponsorInput}
              onChange={(e) => setSponsorInput(e.target.value)}
              placeholder={tr("Sponsor override (optional)", "اسم الراعي (اختياري)")}
              className="w-full sm:w-48"
            />
            <Input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={t.library.searchPlaceholder}
              className="w-full sm:w-64"
            />
          </div>
        </CardHeader>
        <CardContent>
          {filteredFixtures.length === 0 ? (
            <EmptyState icon={<Library className="h-4 w-4" />} message={t.library.empty} />
          ) : (
            <div className="divide-y divide-[var(--border)] rounded-lg border border-[var(--border)]">
              {filteredFixtures.map((f) => (
                <div
                  key={String(f.fixture_id)}
                  className="flex flex-wrap items-center justify-between gap-4 px-4 py-3"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs text-[var(--text-3)]">
                        {f.external_id}
                      </span>
                      <Badge variant="outline">{f.round}</Badge>
                      <span className="text-xs text-[var(--text-3)]">
                        {new Date(f.date).toLocaleDateString()}
                      </span>
                      {f.imported && (
                        <Badge variant="success" dotColor="success">
                          {t.library.importedBadge}
                        </Badge>
                      )}
                    </div>
                    <div className="text-sm font-semibold text-[var(--text)]">
                      {f.home_team}{" "}
                      <span className="mx-1 font-mono text-[var(--accent)]">
                        {f.home_score ?? "—"} : {f.away_score ?? "—"}
                      </span>{" "}
                      {f.away_team}
                    </div>
                    {f.venue && (
                      <div className="text-xs text-[var(--text-3)]">{f.venue}</div>
                    )}
                  </div>

                  <div className="flex items-center gap-2">
                    {f.imported ? (
                      <Link href={`/matchday?tab=story&external_id=${encodeURIComponent(f.external_id)}`}>
                        <Button size="sm" variant="secondary">
                          <Sparkles className="h-3.5 w-3.5 text-[var(--accent)]" />
                          <span>{t.library.openStory}</span>
                        </Button>
                      </Link>
                    ) : null}
                    <Button
                      size="sm"
                      variant={f.imported ? "ghost" : "default"}
                      disabled={importingId === f.fixture_id}
                      onClick={() => void handleImport(f)}
                    >
                      <Download className="h-3.5 w-3.5" />
                      <span>
                        {importingId === f.fixture_id
                          ? t.library.importing
                          : t.library.importAction}
                      </span>
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Already Imported Dossiers in Portal */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 text-[var(--success-text)]" />
            <span>{tr("Imported match dossiers in Supabase", "المباريات المستوردة في النظام")}</span>
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {recentRuns.length > 0 && (
            <div className="rounded-lg border border-[var(--border)] bg-[var(--elevated)] p-3 text-xs">
              <div className="mb-1.5 font-semibold text-[var(--text)]">
                {tr("Recent pipeline runs", "آخر عمليات المعالجة")}
              </div>
              <div className="space-y-1">
                {recentRuns.slice(0, 3).map((r) => (
                  <div key={r.id} className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                    <span className="font-mono text-[var(--text-2)]">
                      {r.workflow} · {r.external_id ?? "—"} · {r.current_step.replace(/_/g, " ")}
                    </span>
                    <Badge
                      variant={
                        r.status === "failed"
                          ? "danger"
                          : r.status === "succeeded"
                            ? "success"
                            : "warning"
                      }
                    >
                      {r.status}
                    </Badge>
                  </div>
                ))}
              </div>
            </div>
          )}
          {importedMatches.length === 0 ? (
            <EmptyState
              icon={<Library className="h-4 w-4" />}
              message={tr(
                "No matches imported yet. Query fixtures above and import one to start.",
                "لم يتم استيراد أي مباراة بعد."
              )}
            />
          ) : (
            <div className="divide-y divide-[var(--border)] rounded-lg border border-[var(--border)]">
              {importedMatches.map(({ match, pkg, packages }) => {
                const { home, away } = getMatchTeams(match.payload);
                const score = getMatchScore(match.payload);
                const pkgs = packages ?? (pkg ? [pkg] : []);
                const reviewReady = pkgs.filter((p) =>
                  ["pending_review", "in_review", "changes_requested", "needs_attention"].includes(
                    p.status
                  )
                ).length;
                return (
                  <div
                    key={match.id}
                    className="flex flex-wrap items-center justify-between gap-4 px-4 py-3"
                  >
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-xs text-[var(--text-3)]">
                          {match.external_id}
                        </span>
                        <Badge variant="outline">{match.payload.league}</Badge>
                        {match.payload.season && (
                          <Badge variant="outline">{match.payload.season}</Badge>
                        )}
                        <Badge variant="success" dotColor="success">
                          {t.library.importedBadge}
                        </Badge>
                      </div>
                      <div className="text-sm font-semibold text-[var(--text)]">
                        {home.name} {score.home} - {score.away} {away.name}
                      </div>
                      <div className="text-xs text-[var(--text-2)]">
                        {match.payload.sponsor} · {pkgs.length} {tr("moments", "لحظات")}
                      </div>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      {reviewReady > 0 && (
                        <Link href={`/approvals?match=${encodeURIComponent(match.id)}`}>
                          <Button size="sm" variant="secondary">
                            <CheckSquare className="h-3.5 w-3.5 text-[var(--success-text)]" />
                            <span>
                              {reviewReady}{" "}
                              {tr("moments ready for review", "لحظات جاهزة للمراجعة")}
                            </span>
                          </Button>
                        </Link>
                      )}
                      <Link href={`/matchday?tab=story&external_id=${encodeURIComponent(match.external_id)}`}>
                        <Button size="sm">
                          <Sparkles className="h-3.5 w-3.5" />
                          <span>{t.library.openStory}</span>
                        </Button>
                      </Link>
                      <Link href={`/matches/${match.id}`}>
                        <Button size="sm" variant="secondary">
                          {t.common.viewDetails}
                        </Button>
                      </Link>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
