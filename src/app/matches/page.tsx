"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useState,
} from "react";

import Link from "next/link";

import {
  motion,
  AnimatePresence,
  useReducedMotion,
} from "framer-motion";

import {
  ArrowUpRight,
  ArrowUpDown,
  Play,
  Search,
  Swords,
  Trophy,
  Clock,
  CheckCircle2,
  LayoutGrid,
  List,
  ShieldCheck,
  CalendarDays,
  Layers,
  X,
} from "lucide-react";

import { toast } from "sonner";

import { useI18n } from "@/lib/i18n/context";
import { isSupabaseBrowserConfigured } from "@/lib/supabase/client";
import { useRealtimeFeed } from "@/hooks/use-realtime-feed";

import {
  listClientMatchesWithPackages,
} from "@/lib/data/demo-persistence";

import { Skeleton } from "@/components/ui/skeleton";
import { StatusPill } from "@/components/status-badge";
import { ErrorState } from "@/components/studio/error-state";

import type {
  ContentPackageRecord,
  MatchRecord,
} from "@/lib/supabase/types";


type MatchItem = {
  match: MatchRecord;
  pkg: ContentPackageRecord | null;
};

type ViewMode = "grid" | "list";

const STATUS_FILTERS = [
  "all",
  "drafting",
  "in_review",
  "changes_requested",
  "approved",
  "rejected",
  "published",
] as const;

type StatusFilter = (typeof STATUS_FILTERS)[number];


const STATUS_LABELS: Record<
  StatusFilter,
  { en: string; ar: string }
> = {
  all: {
    en: "All statuses",
    ar: "كل الحالات",
  },

  drafting: {
    en: "Drafting",
    ar: "مسودة",
  },

  in_review: {
    en: "In review",
    ar: "قيد المراجعة",
  },

  changes_requested: {
    en: "Changes requested",
    ar: "مطلوب تعديل",
  },

  approved: {
    en: "Approved",
    ar: "تمت الموافقة",
  },

  rejected: {
    en: "Rejected",
    ar: "مرفوض",
  },

  published: {
    en: "Published",
    ar: "تم النشر",
  },
};


/* ==========================================
   MATCH CARD
   ========================================== */

function MatchCard({
  item,
  index,
  arabic,
  view,
}: {
  item: MatchItem;
  index: number;
  arabic: boolean;
  view: ViewMode;
}) {
  const reducedMotion = useReducedMotion();

  const { match, pkg } = item;

  const payload = match.payload;

  const { home, away } = payload.teams;

  const status = pkg?.status ?? match.status;

  const tr = (en: string, ar: string) =>
    arabic ? ar : en;

  return (
    <motion.article
      layout={reducedMotion ? false : "position"}
      initial={
        reducedMotion
          ? false
          : { opacity: 0, y: 14 }
      }
      animate={{ opacity: 1, y: 0 }}
      exit={
        reducedMotion
          ? undefined
          : { opacity: 0, y: 5 }
      }
      transition={{
        duration: reducedMotion ? 0 : 0.4,
        delay: reducedMotion
          ? 0
          : Math.min(index, 6) * 0.045,
        ease: [0.22, 1, 0.36, 1],
      }}
      className={`nexus-match-card ${
        view === "list"
          ? "nexus-match-card-list"
          : ""
      }`}
    >

      {/* CARD HEADER */}

      <div className="nexus-match-card-header">

        <div className="min-w-0">

          <div className="nexus-match-league">

            <Swords size={13} />

            <span>
              {payload.league} · {payload.format}
            </span>

          </div>

          <p className="nexus-match-reference">
            {match.external_id}
          </p>

        </div>

        <StatusPill status={status} />

      </div>


      {/* SCOREBOARD */}

      <div
        className="nexus-match-card-scoreboard"
        dir="ltr"
      >

        <div className="nexus-card-team">

          <div
            className={`nexus-card-crest nexus-card-crest-home ${
              home.score > away.score
                ? "nexus-card-winner"
                : ""
            }`}
          >
            {home.tag}
          </div>

          <span>{home.name}</span>

        </div>

        <div className="nexus-card-result">

          <div className="nexus-card-digits">

            <span>{home.score}</span>
            <span>:</span>
            <span>{away.score}</span>

          </div>

          <span className="nexus-card-result-label">
            {tr("MATCH RESULT", "نتيجة المباراة")}
          </span>

        </div>

        <div className="nexus-card-team">

          <div
            className={`nexus-card-crest nexus-card-crest-away ${
              away.score > home.score
                ? "nexus-card-winner"
                : ""
            }`}
          >
            {away.tag}
          </div>

          <span>{away.name}</span>

        </div>

      </div>


      {/* MATCH INFORMATION */}

      <div className="nexus-card-match-info">

        <div className="nexus-card-info-item">

          <Trophy
            size={16}
            className="shrink-0 text-[#EAC574]"
          />

          <div>
            <small>MVP</small>
            <strong>{payload.mvp.player}</strong>
          </div>

        </div>

        <div className="nexus-card-info-item">

          <ShieldCheck
            size={16}
            className="shrink-0 text-[#37E6B0]"
          />

          <div>
            <small>
              {tr("Sponsor", "الراعي")}
            </small>

            <strong>{payload.sponsor}</strong>
          </div>

        </div>

      </div>


      {/* CARD FOOTER */}

      <div className="nexus-match-card-footer">

        <div className="flex flex-wrap items-center gap-3">

          <span className="inline-flex items-center gap-1.5">

            <CalendarDays size={13} />

            {new Date(
              match.created_at
            ).toLocaleDateString(
              arabic ? "ar-EG" : "en-GB"
            )}

          </span>

          <span className="inline-flex items-center gap-1.5">

            <Layers size={13} />

            {pkg ? 1 : 0}

            {tr("Package", "حزمة")}

          </span>

        </div>

        <Link
          href={`/matches/${encodeURIComponent(match.id)}`}
          className="nexus-match-open"
        >
          {tr("View Match", "عرض المباراة")}

          <ArrowUpRight size={15} />
        </Link>

      </div>

    </motion.article>
  );
}


/* ==========================================
   SUMMARY CARD
   ========================================== */

function MatchStat({
  label,
  value,
  icon: Icon,
  color,
}: {
  label: string;
  value: number;
  icon: typeof Swords;
  color: string;
}) {
  return (
    <div className="nexus-match-stat">

      <div
        className="nexus-match-stat-icon"
        style={{ color }}
      >
        <Icon size={23} />
      </div>

      <div>
        <strong>{value}</strong>
        <span>{label}</span>
      </div>

    </div>
  );
}


/* ==========================================
   MATCH CENTER
   ========================================== */

export default function MatchesPage() {
  const { t, lang } = useI18n();

  const arabic = lang === "ar";

  const tr = (en: string, ar: string) =>
    arabic ? ar : en;

  const [items, setItems] =
    useState<MatchItem[]>([]);

  const [loading, setLoading] =
    useState(true);

  const [errorMsg, setErrorMsg] =
    useState<string | null>(null);

  const [sortAsc, setSortAsc] =
    useState(false);

  const [searchQuery, setSearchQuery] =
    useState("");

  const [statusFilter, setStatusFilter] =
    useState<StatusFilter>("all");

  const [view, setView] =
    useState<ViewMode>("grid");


  /* DATA LOADING */

  const loadMatches = useCallback(async () => {
    setErrorMsg(null);

    try {
      if (!isSupabaseBrowserConfigured()) {
        setItems(
          listClientMatchesWithPackages()
        );

        return;
      }

      const res = await fetch(
        "/api/matches",
        { cache: "no-store" }
      );

      if (!res.ok) {
        throw new Error(
          "Failed to load matches"
        );
      }

      const json = await res.json();

      setItems(json.items ?? []);

    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : "Failed to load matches";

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


  /* DERIVED STATISTICS */

  const stats = useMemo(() => {
    return {
      total: items.length,

      review: items.filter(({ match, pkg }) => {
        const status =
          pkg?.status ?? match.status;

        return (
          status === "in_review" ||
          status === "changes_requested"
        );
      }).length,

      published: items.filter(({ match, pkg }) =>
        (pkg?.status ?? match.status) === "published"
      ).length,
    };
  }, [items]);


  /* SEARCH AND FILTER */

  const filteredAndSorted = useMemo(() => {
    const query =
      searchQuery.trim().toLowerCase();

    return items
      .filter(({ match, pkg }) => {

        const status =
          pkg?.status ?? match.status;

        if (
          statusFilter !== "all" &&
          status !== statusFilter
        ) {
          return false;
        }

        if (!query) return true;

        const { payload } = match;

        return [
          match.external_id,
          payload.league,
          payload.format,
          payload.sponsor,
          payload.mvp.player,
          payload.teams.home.name,
          payload.teams.home.tag,
          payload.teams.away.name,
          payload.teams.away.tag,
        ].some((value) =>
          value.toLowerCase().includes(query)
        );
      })
      .sort((a, b) =>
        sortAsc
          ? a.match.created_at.localeCompare(
              b.match.created_at
            )
          : b.match.created_at.localeCompare(
              a.match.created_at
            )
      );

  }, [
    items,
    searchQuery,
    statusFilter,
    sortAsc,
  ]);

  function clearFilters() {
    setSearchQuery("");
    setStatusFilter("all");
  }


  return (
    <div className="nexus-match-center">

      {/* PAGE HEADER */}

      <section className="nexus-match-page-header">

        <div>

          <div className="nexus-match-eyebrow">
            <Swords size={14} />

            NEXUS / MATCH CENTER
          </div>

          <h1>
            {tr("Match Center", "مركز المباريات")}
          </h1>

          <p>
            {tr(
              "Explore matches, results and generated content.",
              "استعرض المباريات والنتائج والمحتوى الناتج."
            )}
          </p>

        </div>

        <Link
          href="/run-demo"
          className="stadium-primary-button"
        >
          <Play size={17} />

          {t.common.runDemoMatch}

          <ArrowUpRight size={16} />
        </Link>

      </section>


      {/* OVERVIEW */}

      {!loading && !errorMsg && (

        <div className="nexus-match-stats">

          <MatchStat
            label={tr("Total Matches", "إجمالي المباريات")}
            value={stats.total}
            icon={Swords}
            color="#38D9F5"
          />

          <MatchStat
            label={tr("Awaiting Review", "بانتظار المراجعة")}
            value={stats.review}
            icon={Clock}
            color="#EAC574"
          />

          <MatchStat
            label={tr("Published", "تم النشر")}
            value={stats.published}
            icon={CheckCircle2}
            color="#37E6B0"
          />

        </div>

      )}


      {/* SEARCH AND VIEW CONTROLS */}

      <section className="nexus-match-toolbar">

        <div className="nexus-match-search">

          <Search size={18} />

          <input
            value={searchQuery}
            onChange={(event) =>
              setSearchQuery(event.target.value)
            }
            placeholder={tr(
              "Search teams, matches or sponsors...",
              "ابحث عن الفرق أو المباريات أو الرعاة..."
            )}
            aria-label={tr(
              "Search matches",
              "البحث عن المباريات"
            )}
          />

          {searchQuery && (

            <button
              type="button"
              onClick={() => setSearchQuery("")}
              aria-label={tr(
                "Clear search",
                "مسح البحث"
              )}
            >
              <X size={16} />
            </button>

          )}

        </div>


        <div className="nexus-match-toolbar-actions">

          <select
            className="nexus-match-select"
            value={statusFilter}
            aria-label={tr(
              "Filter by status",
              "التصفية حسب الحالة"
            )}
            onChange={(event) =>
              setStatusFilter(
                event.target.value as StatusFilter
              )
            }
          >

            {STATUS_FILTERS.map((status) => (

              <option
                key={status}
                value={status}
              >
                {STATUS_LABELS[status][
                  arabic ? "ar" : "en"
                ]}
              </option>

            ))}

          </select>

          <button
            type="button"
            className="nexus-match-sort"
            onClick={() =>
              setSortAsc((previous) => !previous)
            }
            aria-label={tr(
              "Change sort order",
              "تغيير ترتيب المباريات"
            )}
          >

            <ArrowUpDown size={16} />

            {sortAsc
              ? tr("Oldest", "الأقدم")
              : tr("Newest", "الأحدث")}

          </button>


          <div
            className="nexus-match-view-toggle"
            role="group"
            aria-label={tr(
              "View mode",
              "طريقة العرض"
            )}
          >

            <button
              type="button"
              aria-label="Grid view"
              aria-pressed={view === "grid"}
              className={
                view === "grid" ? "active" : ""
              }
              onClick={() => setView("grid")}
            >
              <LayoutGrid size={17} />
            </button>

            <button
              type="button"
              aria-label="List view"
              aria-pressed={view === "list"}
              className={
                view === "list" ? "active" : ""
              }
              onClick={() => setView("list")}
            >
              <List size={18} />
            </button>

          </div>

        </div>

      </section>


      {/* CONTENT */}

      {loading ? (

        <div className="nexus-matches-grid">

          {Array.from({ length: 4 }).map(
            (_, index) => (

              <Skeleton
                key={index}
                className="h-[280px] w-full rounded-2xl"
              />

            )
          )}

        </div>

      ) : errorMsg ? (

        <ErrorState
          message={errorMsg}
          onRetry={loadMatches}
        />

      ) : filteredAndSorted.length === 0 ? (

        <section className="nexus-match-empty-state">

          <div className="nexus-match-empty-icon">
            <Swords size={30} />
          </div>

          <h2>
            {tr(
              "No matches found",
              "لا توجد مباريات"
            )}
          </h2>

          <p>
            {items.length > 0
              ? tr(
                  "Try another search or clear your filters.",
                  "جرب البحث بكلمات أخرى أو امسح الفلاتر."
                )
              : tr(
                  "Run a demo match to create your first content package.",
                  "شغل مباراة تجريبية لإنشاء أول حزمة محتوى."
                )}
          </p>

          {items.length > 0 ? (

            <button
              type="button"
              className="stadium-primary-button"
              onClick={clearFilters}
            >
              {tr(
                "Clear filters",
                "مسح الفلاتر"
              )}
            </button>

          ) : (

            <Link
              href="/run-demo"
              className="stadium-primary-button"
            >
              <Play size={16} />

              {t.common.runDemoMatch}

            </Link>

          )}

        </section>

      ) : (

        <>

          <div className="nexus-match-results-label">

            <span>
              {tr("Matches", "المباريات")}
            </span>

            <small>
              {filteredAndSorted.length} / {items.length}
            </small>

          </div>

          <div
            className={
              view === "grid"
                ? "nexus-matches-grid"
                : "nexus-matches-list"
            }
          >

            <AnimatePresence initial={false}>

              {filteredAndSorted.map(
                (item, index) => (

                  <MatchCard
                    key={item.match.id}
                    item={item}
                    index={index}
                    arabic={arabic}
                    view={view}
                  />

                )
              )}

            </AnimatePresence>

          </div>

        </>

      )}

    </div>
  );
}