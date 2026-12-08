
"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useState,
} from "react";

import Link from "next/link";

import {
  Activity,
  ArrowUpRight,
  CalendarClock,
  CheckCircle2,
  ChevronRight,
  Clock,
  Copy,
  ExternalLink,
  Image as ImageIcon,
  Instagram,
  Layers,
  Linkedin,
  Maximize2,
  Monitor,
  RefreshCw,
  Search,
  Share2,
  ShieldCheck,
  Smartphone,
  X,
} from "lucide-react";

import { toast } from "sonner";

import { useI18n } from "@/lib/i18n/context";

import {
  isSupabaseBrowserConfigured,
} from "@/lib/supabase/client";

import {
  isAllowedImageUrl,
} from "@/lib/outbox/validation";

import {
  getMatchScore,
  getMatchTeams,
} from "@/lib/football/dossier";

import {
  useRealtimeFeed,
} from "@/hooks/use-realtime-feed";

import {
  listClientOutboxEvents,
  listClientPackagesHydrated,
} from "@/lib/data/demo-persistence";

import type {
  HydratedPackage,
  Platform,
} from "@/lib/supabase/types";

import type {
  OutboxEventRecord,
  SocialPostPayload,
} from "@/lib/outbox/types";

import {
  EmptyState,
} from "@/components/studio/empty-state";

import {
  ErrorState,
} from "@/components/studio/error-state";

import { Skeleton } from "@/components/ui/skeleton";

import "./social-studio.css";


/* ======================================================
   PLATFORM CONFIGURATION
   ====================================================== */

const PLATFORM_LABELS: Record<Platform, string> = {
  x: "X",
  instagram: "Instagram",
  linkedin: "LinkedIn",
};

type SocialState =
  | "simulated"
  | "live"
  | "scheduled";

type StatusFilter =
  | "all"
  | SocialState;

type ContentLanguage =
  | "en"
  | "ar";

type PreviewDevice =
  | "desktop"
  | "mobile";


interface NormalizedSocialCard {
  key: string;
  platform: Platform;
  matchup: string;
  scoreLine: string;
  sponsor: string;
  externalId: string;
  packageId: string;
  approvedBy: string;
  body: string;
  arBody: string | null;
  bodyLanguage: ContentLanguage;
  imageUrl: string | null;
  state: SocialState;
  timestamp: string;
  postId?: string;
}


/* ======================================================
   PLATFORM ICON
   ====================================================== */

function PlatformIcon({
  platform,
  size = 19,
}: {
  platform: Platform;
  size?: number;
}) {

  if (platform === "instagram") {
    return <Instagram size={size} />;
  }

  if (platform === "linkedin") {
    return <Linkedin size={size} />;
  }

  return (
    <span
      className="nsp-x-logo"
      style={{ fontSize: size }}
      aria-hidden="true"
    >
      𝕏
    </span>
  );

}


/* ======================================================
   DATE FORMATTER
   ====================================================== */

function formatDate(
  timestamp: string,
  arabic: boolean
) {

  const date = new Date(timestamp);

  if (Number.isNaN(date.getTime())) {
    return "—";
  }

  return date.toLocaleString(
    arabic ? "ar-EG" : "en-GB",
    {
      day: "numeric",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    }
  );

}


/* ======================================================
   DELIVERY STATUS
   ====================================================== */

function DeliveryBadge({
  state,
  arabic,
}: {
  state: SocialState;
  arabic: boolean;
}) {

  const config = {
    live: {
      icon: CheckCircle2,
      label: arabic
        ? "نشر فعلي مسجل"
        : "Live delivery",
    },

    simulated: {
      icon: Activity,
      label: arabic
        ? "نشر محاكى"
        : "Simulated",
    },

    scheduled: {
      icon: CalendarClock,
      label: arabic
        ? "مجدول"
        : "Scheduled",
    },
  };

  const item = config[state];
  const Icon = item.icon;

  return (
    <span
      className="nsp-delivery-badge"
      data-state={state}
    >
      <Icon size={13} />

      {item.label}
    </span>
  );

}


/* ======================================================
   MAIN SOCIAL STUDIO
   ====================================================== */

export default function SocialPreviewPage() {

  const { t, lang } = useI18n();

  const arabic = lang === "ar";

  const tr = (en: string, ar: string) =>
    arabic ? ar : en;


  /* ORIGINAL DATA STATE */

  const [tab, setTab] =
    useState<"all" | Platform>("all");

  const [events, setEvents] =
    useState<
      OutboxEventRecord<SocialPostPayload>[]
    >([]);

  const [packages, setPackages] =
    useState<HydratedPackage[]>([]);

  const [loading, setLoading] =
    useState(true);

  const [errorMsg, setErrorMsg] =
    useState<string | null>(null);


  /* NEW PRESENTATION STATE */

  const [search, setSearch] =
    useState("");

  const [statusFilter, setStatusFilter] =
    useState<StatusFilter>("all");

  const [selectedKey, setSelectedKey] =
    useState<string | null>(null);

  const [contentLanguage, setContentLanguage] =
    useState<ContentLanguage>("en");

  const [device, setDevice] =
    useState<PreviewDevice>("desktop");

  const [refreshing, setRefreshing] =
    useState(false);

  const [expandedImage, setExpandedImage] =
    useState<{
      url: string;
      alt: string;
    } | null>(null);


  /* ====================================================
     ORIGINAL DATA LOADING
     SUPABASE + LOCAL STORE
     ==================================================== */

  const loadSocial = useCallback(async () => {

    setErrorMsg(null);

    try {

      if (!isSupabaseBrowserConfigured()) {

        const res = listClientOutboxEvents({
          type: "social.post",
        });

        setEvents(
          res as OutboxEventRecord<SocialPostPayload>[]
        );

        setPackages(
          listClientPackagesHydrated()
        );

        setLoading(false);

        return;

      }


      const [oRes, pRes] = await Promise.all([

        fetch("/api/outbox?type=social.post", {
          cache: "no-store",
        }),

        fetch("/api/packages", {
          cache: "no-store",
        }),

      ]);


      if (!oRes.ok) {
        throw new Error(
          "Failed to load social preview feed"
        );
      }


      const oJson = await oRes.json();

      setEvents(oJson.items ?? []);


      if (pRes.ok) {

        const pJson = await pRes.json();

        setPackages(pJson.items ?? []);

      }

    } catch (err) {

      const msg =
        err instanceof Error
          ? err.message
          : "Failed to load social preview";

      setErrorMsg(msg);

      toast.error(msg);

    } finally {

      setLoading(false);

    }

  }, []);


  useEffect(() => {

    void loadSocial();

  }, [loadSocial]);


  /* ORIGINAL REALTIME SUBSCRIPTION */

  useRealtimeFeed(loadSocial);


  /* ORIGINAL 3-SECOND POLLING */

  useEffect(() => {

    const id = window.setInterval(() => {

      void loadSocial();

    }, 3000);

    return () => window.clearInterval(id);

  }, [loadSocial]);


  /* ====================================================
     ORIGINAL NORMALIZATION LOGIC
     ==================================================== */

  const cards = useMemo<NormalizedSocialCard[]>(() => {

    const pkgById = new Map(
      packages.map((p) => [p.pkg.id, p])
    );

    const postedKeys = new Set<string>();

    const list: NormalizedSocialCard[] = [];


    /* ACTUAL OUTBOX EVENTS */

    for (const ev of events) {

      const p = ev.payload;

      const related = pkgById.get(
        p.package_id
      );

      const teams = related
        ? getMatchTeams(
            related.match.payload
          )
        : null;

      const score = related
        ? getMatchScore(
            related.match.payload
          )
        : null;


      postedKeys.add(
        `${p.package_id}:${p.platform}`
      );


      list.push({

        key: ev.id,

        platform: p.platform,

        matchup:
          p.matchup ||
          (
            teams
              ? `${teams.home.name} vs ${teams.away.name}`
              : p.external_id
          ),

        scoreLine:
          p.score_line ||
          (
            score
              ? `${score.home} - ${score.away}`
              : ""
          ),

        sponsor:
          p.sponsor ||
          related?.match.payload.sponsor ||
          "Studio",

        externalId: p.external_id,

        packageId: p.package_id,

        approvedBy: p.approved_by,

        body: p.text,

        arBody: p.ar_text ?? null,

        bodyLanguage:
          !p.ar_text &&
          /[\u0600-\u06ff]/.test(p.text)
            ? "ar"
            : "en",

        imageUrl:
          isAllowedImageUrl(p.image_url)
            ? p.image_url
            : null,

        state:
          p.simulated
            ? "simulated"
            : "live",

        timestamp: ev.created_at,

        postId: p.post_id,

      });

    }


    /* APPROVED CONTENT WAITING FOR PUBLICATION */

    for (const hp of packages) {

      if (hp.pkg.status !== "approved") {
        continue;
      }


      const { home, away } =
        getMatchTeams(
          hp.match.payload
        );

      const score =
        getMatchScore(
          hp.match.payload
        );

      const latestApproval =
        hp.approvals.find(
          (a) => a.decision === "approved"
        );


      const platforms: Platform[] = [
        "x",
        "instagram",
        "linkedin",
      ];


      for (const pf of platforms) {

        if (
          postedKeys.has(
            `${hp.pkg.id}:${pf}`
          )
        ) {
          continue;
        }


        const enVar = hp.variants.find(
          (v) =>
            v.platform === pf &&
            v.language === "en"
        );

        const arVar = hp.variants.find(
          (v) =>
            v.platform === pf &&
            v.language === "ar-eg"
        );


        if (!enVar && !arVar) {
          continue;
        }


        list.push({

          key: `sched:${hp.pkg.id}:${pf}`,

          platform: pf,

          matchup:
            `${home.name} vs ${away.name}`,

          scoreLine:
            `${score.home} - ${score.away}`,

          sponsor:
            hp.match.payload.sponsor,

          externalId:
            hp.match.external_id,

          packageId: hp.pkg.id,

          approvedBy:
            latestApproval?.reviewer_name ??
            "Approved reviewer",

          body:
            enVar?.body ??
            arVar?.body ??
            hp.moment?.title ??
            hp.match.external_id,

          arBody:
            enVar && arVar
              ? arVar.body
              : null,

          bodyLanguage:
            enVar ? "en" : "ar",

          imageUrl:
            isAllowedImageUrl(
              hp.moment?.image_url
            )
              ? hp.moment!.image_url!
              : null,

          state: "scheduled",

          timestamp:
            hp.moment?.scheduled_for ??
            hp.pkg.created_at,

        });

      }

    }


    return list.sort(
      (a, b) =>
        new Date(b.timestamp).getTime() -
        new Date(a.timestamp).getTime()
    );

  }, [events, packages]);


  /* ====================================================
     PLATFORM COUNTS
     ==================================================== */

  const counts = useMemo(() => {

    return {
      all: cards.length,

      x: cards.filter(
        (c) => c.platform === "x"
      ).length,

      instagram: cards.filter(
        (c) => c.platform === "instagram"
      ).length,

      linkedin: cards.filter(
        (c) => c.platform === "linkedin"
      ).length,

      live: cards.filter(
        (c) => c.state === "live"
      ).length,

      simulated: cards.filter(
        (c) => c.state === "simulated"
      ).length,

      scheduled: cards.filter(
        (c) => c.state === "scheduled"
      ).length,
    };

  }, [cards]);


  /* ====================================================
     PLATFORM + STATUS + SEARCH FILTERS
     ==================================================== */

  const filteredCards = useMemo(() => {

    const query =
      search.trim().toLowerCase();

    return cards.filter((card) => {

      const matchesPlatform =
        tab === "all" ||
        card.platform === tab;

      const matchesStatus =
        statusFilter === "all" ||
        card.state === statusFilter;

      const searchable = [

        card.matchup,
        card.sponsor,
        card.externalId,
        card.packageId,
        card.approvedBy,
        card.body,
        card.arBody,
        card.postId,
        PLATFORM_LABELS[card.platform],

      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();


      return (

        matchesPlatform &&

        matchesStatus &&

        (
          !query ||
          searchable.includes(query)
        )

      );

    });

  }, [
    cards,
    tab,
    statusFilter,
    search,
  ]);


  /* ====================================================
     SELECTED POST
     ==================================================== */

  const selected =
    filteredCards.find(
      (card) => card.key === selectedKey
    ) ??
    filteredCards[0] ??
    null;


  const availableLanguage =
    selected?.arBody
      ? contentLanguage
      : selected?.bodyLanguage ?? "en";


  const selectedBody =
    selected
      ? availableLanguage === "ar"
        ? selected.arBody ?? selected.body
        : selected.body
      : "";


  const initials =
    selected?.sponsor
      .split(/\s+/)
      .slice(0, 2)
      .map(
        (word) =>
          word[0]?.toUpperCase() ?? ""
      )
      .join("") || "NS";


  /* ====================================================
     UI ACTIONS
     ==================================================== */

  const handleRefresh = async () => {

    if (refreshing) return;

    setRefreshing(true);

    try {

      await loadSocial();

    } finally {

      setRefreshing(false);

    }

  };


  const handleCopy = async () => {

    if (!selectedBody) return;

    try {

      await navigator.clipboard.writeText(
        selectedBody
      );

      toast.success(
        tr(
          "Content copied",
          "تم نسخ المحتوى"
        )
      );

    } catch {

      toast.error(
        tr(
          "Unable to copy content",
          "تعذر نسخ المحتوى"
        )
      );

    }

  };


  const clearFilters = () => {

    setTab("all");
    setSearch("");
    setStatusFilter("all");

  };


  /* IMAGE PREVIEW ESCAPE KEY */

  useEffect(() => {

    if (!expandedImage) return;

    const handleKeyDown = (
      event: KeyboardEvent
    ) => {

      if (event.key === "Escape") {
        setExpandedImage(null);
      }

    };

    window.addEventListener(
      "keydown",
      handleKeyDown
    );

    return () => {

      window.removeEventListener(
        "keydown",
        handleKeyDown
      );

    };

  }, [expandedImage]);


  /* ====================================================
     MEDIA PREVIEW
     ==================================================== */

  function renderMedia(
    card: NormalizedSocialCard
  ) {

    if (card.imageUrl) {

      const url = card.imageUrl;

      const alt =
        `${card.matchup} illustration`;

      return (

        <div className="nsp-media">

          <button
            type="button"
            className="nsp-media-button"
            onClick={() =>
              setExpandedImage({
                url,
                alt,
              })
            }
            aria-label={tr(
              "Expand image",
              "تكبير الصورة"
            )}
          >

            { }

            {/* eslint-disable-next-line @next/next/no-img-element -- Preserve externally generated social media images. */}
            <img
              src={url}
              alt={alt}
              className="nsp-post-image"
            />

            <span className="nsp-expand-image">
              <Maximize2 size={16} />
            </span>

          </button>


          <span className="nsp-ai-label">

            <ImageIcon size={12} />

            {t.approvals.aiLabel}

          </span>

        </div>

      );

    }


    return (

      <div className="nsp-score-visual">

        <div
          className="nsp-score-pitch"
          aria-hidden="true"
        >

          <span />

        </div>


        <span className="nsp-score-kicker">

          NEXUS MATCHDAY

        </span>


        <h3>{card.matchup}</h3>


        {card.scoreLine && (

          <strong dir="ltr">

            {card.scoreLine}

          </strong>

        )}


        <div className="nsp-score-footer">

          <ShieldCheck size={13} />

          {card.sponsor}

        </div>

      </div>

    );

  }


  /* ====================================================
     PAGE RENDER
     ==================================================== */

  return (

    <div
      className="nsp-page"
      dir={arabic ? "rtl" : "ltr"}
    >

      {/* ==========================================
          COMPACT WORKSPACE HEADER
          ========================================== */}

      <header className="nsp-header">

        <div className="nsp-heading">

          <div className="nsp-header-icon">

            <Share2 size={26} />

          </div>


          <div>

            <span className="nsp-eyebrow">

              NEXUS SOCIAL WORKSPACE

            </span>


            <h1>

              {tr("Social", "استوديو")}

              {" "}

              <span>
                {tr("Studio", "السوشيال")}
              </span>

            </h1>


            <p>{t.social.subtitle}</p>

          </div>

        </div>


        <div className="nsp-header-actions">

          <button
            type="button"
            className="nsp-button"
            disabled={refreshing || loading}
            onClick={() =>
              void handleRefresh()
            }
          >

            <RefreshCw
              size={16}
              className={
                refreshing
                  ? "nsp-spin"
                  : ""
              }
            />

            {tr("Refresh", "تحديث")}

          </button>


          <Link
            href="/approvals"
            className="nsp-button nsp-primary"
          >

            <ShieldCheck size={16} />

            {t.nav.approvals}

            <ArrowUpRight size={15} />

          </Link>

        </div>

      </header>


      {/* ==========================================
          PLATFORM NAVIGATION & DELIVERY COUNTS
          ========================================== */}

      <section className="nsp-control-bar">

        <div className="nsp-platform-tabs">

          {(
            [
              "all",
              "x",
              "instagram",
              "linkedin",
            ] as const
          ).map((platform) => (

            <button
              type="button"
              key={platform}
              className="nsp-platform-tab"
              data-platform={platform}
              aria-pressed={tab === platform}
              onClick={() =>
                setTab(platform)
              }
            >

              {platform === "all" ? (

                <Layers size={17} />

              ) : (

                <PlatformIcon
                  platform={platform}
                  size={17}
                />

              )}


              <span>

                {platform === "all"
                  ? tr(
                      "All platforms",
                      "كل المنصات"
                    )
                  : PLATFORM_LABELS[platform]}

              </span>


              <small>

                {loading
                  ? "—"
                  : counts[platform]}

              </small>

            </button>

          ))}

        </div>


        <div className="nsp-delivery-summary">

          <span data-tone="green">

            <i />

            {loading ? "—" : counts.live}

            {" "}

            {tr("Live", "فعلي")}

          </span>


          <span data-tone="amber">

            <i />

            {loading ? "—" : counts.simulated}

            {" "}

            {tr("Simulated", "محاكى")}

          </span>


          <span data-tone="cyan">

            <i />

            {loading ? "—" : counts.scheduled}

            {" "}

            {tr("Scheduled", "مجدول")}

          </span>

        </div>

      </section>


      {errorMsg ? (

        <ErrorState
          message={errorMsg}
          onRetry={loadSocial}
          retryLabel={t.common.retry}
        />

      ) : (

        <div className="nsp-workspace">


          {/* ======================================
              LEFT PANEL — CONTENT INBOX
              ====================================== */}

          <aside className="nsp-inbox">

            <div className="nsp-panel-heading">

              <div>

                <span className="nsp-eyebrow">

                  CONTENT LIBRARY

                </span>

                <h2>

                  {tr(
                    "Content inbox",
                    "قائمة المحتوى"
                  )}

                </h2>

              </div>

              <span className="nsp-count">

                {loading
                  ? "—"
                  : filteredCards.length}

              </span>

            </div>


            <div className="nsp-inbox-tools">

              <label className="nsp-search">

                <Search size={17} />

                <input
                  type="search"
                  value={search}
                  aria-label={tr(
                    "Search posts",
                    "البحث في المنشورات"
                  )}
                  placeholder={tr(
                    "Search posts...",
                    "ابحث في المنشورات..."
                  )}
                  onChange={(event) =>
                    setSearch(event.target.value)
                  }
                />

              </label>


              <select
                className="nsp-status-filter"
                value={statusFilter}
                aria-label={tr(
                  "Delivery status",
                  "حالة النشر"
                )}
                onChange={(event) =>
                  setStatusFilter(
                    event.target.value as StatusFilter
                  )
                }
              >

                <option value="all">

                  {tr(
                    "All delivery statuses",
                    "كل حالات النشر"
                  )}

                </option>

                <option value="live">

                  {tr(
                    "Live delivery",
                    "نشر فعلي"
                  )}

                </option>

                <option value="simulated">

                  {tr(
                    "Simulated",
                    "محاكاة"
                  )}

                </option>

                <option value="scheduled">

                  {tr(
                    "Scheduled",
                    "مجدول"
                  )}

                </option>

              </select>

            </div>


            <div className="nsp-inbox-list">

              {loading ? (

                Array.from({
                  length: 4,
                }).map((_, index) => (

                  <Skeleton
                    key={index}
                    className="h-24 w-full rounded-xl"
                  />

                ))

              ) : filteredCards.length === 0 ? (

                <div className="nsp-inbox-empty">

                  <Layers size={27} />

                  <strong>

                    {tr(
                      "No posts found",
                      "لا توجد منشورات"
                    )}

                  </strong>

                  <p>

                    {tr(
                      "Approved content will appear here.",
                      "سيظهر المحتوى المعتمد هنا."
                    )}

                  </p>

                  {cards.length > 0 && (

                    <button
                      type="button"
                      className="nsp-button"
                      onClick={clearFilters}
                    >

                      {tr(
                        "Clear filters",
                        "إلغاء الفلاتر"
                      )}

                    </button>

                  )}

                </div>

              ) : (

                filteredCards.map((card) => (

                  <button
                    key={card.key}
                    type="button"
                    className="nsp-inbox-item"
                    aria-pressed={
                      selected?.key === card.key
                    }
                    onClick={() => {

                      setSelectedKey(card.key);

                      setContentLanguage(
                        card.bodyLanguage
                      );

                    }}
                  >

                    <span
                      className="nsp-inbox-platform"
                      data-platform={card.platform}
                    >

                      <PlatformIcon
                        platform={card.platform}
                      />

                    </span>


                    <span className="nsp-inbox-copy">

                      <small>

                        {PLATFORM_LABELS[card.platform]}

                      </small>

                      <strong>

                        {card.matchup}

                      </strong>

                      <span className="nsp-inbox-excerpt">

                        {card.body}

                      </span>


                      <DeliveryBadge
                        state={card.state}
                        arabic={arabic}
                      />

                    </span>


                    <ChevronRight
                      size={15}
                      className="nsp-inbox-arrow"
                    />

                  </button>

                ))

              )}

            </div>


            <div className="nsp-inbox-footer">

              <Clock size={13} />

              {t.social.publisherCadenceNote}

            </div>

          </aside>



          {/* ======================================
              CENTER PANEL — PLATFORM PREVIEW
              ====================================== */}

          <section className="nsp-preview">

            <div className="nsp-preview-toolbar">

              <div>

                <span className="nsp-eyebrow">

                  CONTENT PREVIEW

                </span>

                <h2>

                  {tr(
                    "Post preview",
                    "معاينة المنشور"
                  )}

                </h2>

              </div>


              <div className="nsp-preview-controls">

                <div className="nsp-segment">

                  <button
                    type="button"
                    aria-label="Desktop preview"
                    aria-pressed={
                      device === "desktop"
                    }
                    onClick={() =>
                      setDevice("desktop")
                    }
                  >

                    <Monitor size={17} />

                  </button>


                  <button
                    type="button"
                    aria-label="Mobile preview"
                    aria-pressed={
                      device === "mobile"
                    }
                    onClick={() =>
                      setDevice("mobile")
                    }
                  >

                    <Smartphone size={17} />

                  </button>

                </div>


                {selected?.arBody && (

                  <div className="nsp-segment">

                    <button
                      type="button"
                      aria-pressed={
                        availableLanguage === "en"
                      }
                      onClick={() =>
                        setContentLanguage("en")
                      }
                    >

                      EN

                    </button>


                    <button
                      type="button"
                      aria-pressed={
                        availableLanguage === "ar"
                      }
                      onClick={() =>
                        setContentLanguage("ar")
                      }
                    >

                      AR

                    </button>

                  </div>

                )}

              </div>

            </div>


            <div
              className="nsp-preview-stage"
              data-device={device}
            >

              {loading ? (

                <Skeleton className="h-[420px] w-full rounded-2xl" />

              ) : !selected ? (

                <EmptyState
                  icon={
                    <Share2 className="h-6 w-6" />
                  }
                  message={
                    cards.length === 0
                      ? t.social.empty
                      : tr(
                          "No posts match the current filters.",
                          "لا توجد منشورات مطابقة للفلاتر."
                        )
                  }
                  action={

                    <div className="nsp-empty-actions">

                      {cards.length === 0 ? (

                        <>

                          <Link
                            href="/matchday?tab=library"
                            className="nsp-button"
                          >

                            {t.nav.library}

                          </Link>


                          <Link
                            href="/approvals"
                            className="nsp-button nsp-primary"
                          >

                            {t.nav.approvals}

                          </Link>

                        </>

                      ) : (

                        <button
                          type="button"
                          className="nsp-button"
                          onClick={clearFilters}
                        >

                          {tr(
                            "Clear filters",
                            "إلغاء الفلاتر"
                          )}

                        </button>

                      )}

                    </div>

                  }
                />

              ) : (

                <div
                  className="nsp-device-frame"
                  key={`${selected.key}-${device}`}
                >

                  <div className="nsp-device-bar">

                    <span className="nsp-window-dots">

                      <i />
                      <i />
                      <i />

                    </span>

                    <span>

                      {PLATFORM_LABELS[selected.platform]}

                      {" · "}

                      Preview

                    </span>

                    <ShieldCheck size={13} />

                  </div>


                  <article
                    className="nsp-social-post"
                    data-platform={selected.platform}
                  >

                    <header className="nsp-post-header">

                      <div className="nsp-post-avatar">

                        {initials}

                      </div>


                      <div className="nsp-post-author">

                        <strong>

                          {selected.sponsor}

                          {" · Match-Day"}

                        </strong>

                        <span>

                          {tr(
                            "Account preview",
                            "معاينة الحساب"
                          )}

                          {" · "}

                          {PLATFORM_LABELS[selected.platform]}

                        </span>

                      </div>


                      <PlatformIcon
                        platform={selected.platform}
                        size={25}
                      />

                    </header>


                    {/* INSTAGRAM IMAGE-FIRST DESIGN */}

                    {selected.platform === "instagram" &&
                      renderMedia(selected)}


                    <div
                      className="nsp-post-body"
                      dir={
                        availableLanguage === "ar"
                          ? "rtl"
                          : "ltr"
                      }
                    >

                      {selectedBody}

                    </div>


                    {/* X + LINKEDIN TEXT-FIRST DESIGN */}

                    {selected.platform !== "instagram" &&
                      renderMedia(selected)}


                    <footer className="nsp-post-footer">

                      <DeliveryBadge
                        state={selected.state}
                        arabic={arabic}
                      />

                      <span>

                        {formatDate(
                          selected.timestamp,
                          arabic
                        )}

                      </span>

                    </footer>


                    <div className="nsp-post-actions">

                      <button
                        type="button"
                        onClick={() =>
                          void handleCopy()
                        }
                      >

                        <Copy size={16} />

                        {tr(
                          "Copy content",
                          "نسخ المحتوى"
                        )}

                      </button>


                      <Link
                        href={`/packages/${selected.packageId}`}
                      >

                        <ExternalLink size={16} />

                        {tr(
                          "View package",
                          "عرض الحزمة"
                        )}

                      </Link>

                    </div>

                  </article>


                  <div className="nsp-preview-disclaimer">

                    <Monitor size={13} />

                    {tr(
                      "Local platform preview — not a live social account.",
                      "معاينة محلية للمنصة وليست حساباً فعلياً."
                    )}

                  </div>

                </div>

              )}

            </div>

          </section>



          {/* ======================================
              RIGHT PANEL — POST INSPECTOR
              ====================================== */}

          <aside className="nsp-inspector">

            <div className="nsp-panel-heading">

              <div>

                <span className="nsp-eyebrow">

                  DELIVERY DETAILS

                </span>

                <h2>

                  {tr(
                    "Post inspector",
                    "تفاصيل المنشور"
                  )}

                </h2>

              </div>

              <ShieldCheck size={19} />

            </div>


            {selected ? (

              <div
                className="nsp-inspector-content"
                key={selected.key}
              >

                <div
                  className="nsp-delivery-card"
                  data-state={selected.state}
                >

                  <span>

                    {tr(
                      "Delivery status",
                      "حالة النشر"
                    )}

                  </span>


                  <DeliveryBadge
                    state={selected.state}
                    arabic={arabic}
                  />


                  <p>

                    {selected.state === "scheduled"

                      ? tr(
                          "Approved content awaiting its scheduled release.",
                          "محتوى معتمد ينتظر موعد النشر."
                        )

                      : selected.state === "simulated"

                        ? tr(
                            "Delivery was simulated. No external publication is confirmed.",
                            "تمت محاكاة النشر دون تأكيد نشر خارجي."
                          )

                        : tr(
                            "The outbox records a non-simulated delivery event.",
                            "سجل النظام حدث نشر غير محاكى."
                          )}

                  </p>

                </div>


                <div className="nsp-details">

                  <div className="nsp-detail">

                    <span>

                      {tr("Platform", "المنصة")}

                    </span>

                    <strong className="nsp-detail-platform">

                      <PlatformIcon
                        platform={selected.platform}
                        size={16}
                      />

                      {PLATFORM_LABELS[selected.platform]}

                    </strong>

                  </div>


                  <div className="nsp-detail">

                    <span>

                      {tr("Match", "المباراة")}

                    </span>

                    <strong>

                      {selected.matchup}

                    </strong>

                  </div>


                  <div className="nsp-detail">

                    <span>

                      {tr("Score", "النتيجة")}

                    </span>

                    <strong>

                      {selected.scoreLine || "—"}

                    </strong>

                  </div>


                  <div className="nsp-detail">

                    <span>

                      {tr("Sponsor", "الراعي")}

                    </span>

                    <strong>

                      {selected.sponsor}

                    </strong>

                  </div>


                  <div className="nsp-detail">

                    <span>

                      {t.social.approvedBy}

                    </span>

                    <strong>

                      {selected.approvedBy}

                    </strong>

                  </div>


                  <div className="nsp-detail">

                    <span>

                      {selected.state === "scheduled"
                        ? tr(
                            "Scheduled for",
                            "موعد النشر"
                          )
                        : tr(
                            "Recorded at",
                            "وقت التسجيل"
                          )}

                    </span>

                    <strong>

                      {formatDate(
                        selected.timestamp,
                        arabic
                      )}

                    </strong>

                  </div>


                  <div className="nsp-detail">

                    <span>

                      {tr(
                        "Match reference",
                        "معرف المباراة"
                      )}

                    </span>

                    <strong>

                      {selected.externalId}

                    </strong>

                  </div>


                  {selected.postId && (

                    <div className="nsp-detail">

                      <span>

                        {tr(
                          "Post reference",
                          "معرف المنشور"
                        )}

                      </span>

                      <strong>

                        {selected.postId}

                      </strong>

                    </div>

                  )}

                </div>


                <div className="nsp-verification">

                  <ShieldCheck size={20} />

                  <div>

                    <strong>

                      {tr(
                        "Review record",
                        "سجل المراجعة"
                      )}

                    </strong>

                    <p>

                      {t.social.approvedBy}

                      {" "}

                      {selected.approvedBy}

                    </p>

                  </div>

                </div>


                <div className="nsp-inspector-actions">

                  <button
                    type="button"
                    className="nsp-button"
                    onClick={() =>
                      void handleCopy()
                    }
                  >

                    <Copy size={16} />

                    {tr(
                      "Copy selected text",
                      "نسخ النص المحدد"
                    )}

                  </button>


                  {selected.imageUrl && (

                    <button
                      type="button"
                      className="nsp-button"
                      onClick={() => {

                        if (!selected.imageUrl) {
                          return;
                        }

                        setExpandedImage({

                          url: selected.imageUrl,

                          alt: selected.matchup,

                        });

                      }}
                    >

                      <ImageIcon size={16} />

                      {tr(
                        "Expand media",
                        "عرض الصورة"
                      )}

                    </button>

                  )}


                  <Link
                    href={`/packages/${selected.packageId}`}
                    className="nsp-button nsp-primary"
                  >

                    <ExternalLink size={16} />

                    {t.social.viewApproval}

                    <ArrowUpRight size={14} />

                  </Link>


                  <Link
                    href="/schedule"
                    className="nsp-button"
                  >

                    <CalendarClock size={16} />

                    {tr(
                      "Publishing schedule",
                      "جدول النشر"
                    )}

                  </Link>

                </div>

              </div>

            ) : (

              <div className="nsp-inspector-empty">

                <ShieldCheck size={35} />

                <p>

                  {tr(
                    "Select a post to inspect its delivery and approval details.",
                    "اختر منشوراً لعرض تفاصيل النشر والموافقة."
                  )}

                </p>

              </div>

            )}

          </aside>

        </div>

      )}


      {/* ==========================================
          WORKSPACE FOOTER
          ========================================== */}

      <footer className="nsp-footer">

        <span>

          <Activity size={15} />

          {tr(
            "Outbox activity · Automatic refresh every 3 seconds",
            "نشاط النشر · تحديث تلقائي كل 3 ثوانٍ"
          )}

        </span>


        <Link href="/schedule">

          {tr(
            "Open publishing timeline",
            "فتح جدول النشر"
          )}

          <ArrowUpRight size={14} />

        </Link>

      </footer>


      {/* ==========================================
          MEDIA VIEWER
          ========================================== */}

      {expandedImage && (

        <div
          className="nsp-lightbox"
          role="dialog"
          aria-modal="true"
          aria-label={tr(
            "Image preview",
            "معاينة الصورة"
          )}
          onClick={() =>
            setExpandedImage(null)
          }
        >

          <div
            className="nsp-lightbox-content"
            onClick={(event) =>
              event.stopPropagation()
            }
          >

            <button
              type="button"
              className="nsp-lightbox-close"
              autoFocus
              aria-label={tr(
                "Close preview",
                "إغلاق المعاينة"
              )}
              onClick={() =>
                setExpandedImage(null)
              }
            >

              <X size={23} />

            </button>


            { }

            {/* eslint-disable-next-line @next/next/no-img-element -- Preserve externally generated social media images. */}
            <img
              src={expandedImage.url}
              alt={expandedImage.alt}
            />


            <span>

              {t.approvals.aiLabel}

            </span>

          </div>

        </div>

      )}

    </div>

  );

}
