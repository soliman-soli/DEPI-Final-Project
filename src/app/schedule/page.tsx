
"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type PointerEvent,
} from "react";

import Link from "next/link";

import {
  motion,
  useReducedMotion,
} from "framer-motion";

import {
  Activity,
  ArrowUpRight,
  CalendarClock,
  CalendarDays,
  CheckCircle2,
  Clock,
  ExternalLink,
  Layers,
  RefreshCw,
  Send,
  ShieldCheck,
  Sparkles,
  XCircle,
} from "lucide-react";

import { toast } from "sonner";

import { useI18n } from "@/lib/i18n/context";
import { useAuth } from "@/lib/auth/context";

import {
  isSupabaseBrowserConfigured,
} from "@/lib/supabase/client";

import {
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
} from "@/lib/supabase/types";

import type {
  OutboxEventRecord,
  SocialPostPayload,
} from "@/lib/outbox/types";

import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";

import {
  EmptyState,
} from "@/components/studio/empty-state";

import {
  ErrorState,
} from "@/components/studio/error-state";

import {
  StatusPill,
} from "@/components/status-badge";

import "./schedule-studio.css";


/* ======================================================
   SCHEDULE STUDIO
   ====================================================== */

export default function SchedulePage() {

  const { t, lang } = useI18n();
  const { user, isAuthorizedReviewer } = useAuth();

  const arabic = lang === "ar";

  const tr = (en: string, ar: string) =>
    arabic ? ar : en;

  const reducedMotion = useReducedMotion();

  const [packages, setPackages] =
    useState<HydratedPackage[]>([]);

  const [socialEvents, setSocialEvents] =
    useState<
      OutboxEventRecord<SocialPostPayload>[]
    >([]);

  const [matchFilter, setMatchFilter] =
    useState<string>("all");

  const [loading, setLoading] =
    useState(true);

  const [refreshing, setRefreshing] =
    useState(false);

  const [errorMsg, setErrorMsg] =
    useState<string | null>(null);


  /* ====================================================
     ORIGINAL FUNCTIONALITY
     DATA LOADING — SUPABASE + LOCAL STORE
     ==================================================== */

  const loadSchedule = useCallback(async () => {

    setErrorMsg(null);

    try {

      if (!isSupabaseBrowserConfigured()) {

        setPackages(
          listClientPackagesHydrated()
        );

        const outbox = listClientOutboxEvents({
          type: "social.post",
        }) as OutboxEventRecord<SocialPostPayload>[];

        setSocialEvents(outbox);

        setLoading(false);

        return;

      }


      const [pRes, oRes] = await Promise.all([

        fetch("/api/packages", {
          cache: "no-store",
        }),

        fetch("/api/outbox?type=social.post", {
          cache: "no-store",
        }),

      ]);


      if (!pRes.ok) {
        throw new Error(
          "Failed to load scheduled moments"
        );
      }


      if (!oRes.ok) {

        throw new Error(
          "Failed to load publishing events"
        );

      }

      const [pJson, oJson] =
        await Promise.all([
          pRes.json(),
          oRes.json(),
        ]);

      setPackages(
        Array.isArray(pJson.items)
          ? pJson.items
          : []
      );

      setSocialEvents(
        Array.isArray(oJson.items)
          ? oJson.items
          : []
      );

    } catch (err) {

      const msg =
        err instanceof Error
          ? err.message
          : "Failed to load schedule";

      setErrorMsg(msg);

      toast.error(msg);

    } finally {

      setLoading(false);

    }

  }, []);


  useEffect(() => {

    void loadSchedule();

  }, [loadSchedule]);


  /* ORIGINAL REALTIME UPDATES */

  useRealtimeFeed(loadSchedule);


  /* MANUAL REFRESH */

  const handleRefresh = async () => {

    if (refreshing) return;

    setRefreshing(true);

    try {

      await loadSchedule();

    } finally {

      setRefreshing(false);

    }

  };


  /* ====================================================
     ORIGINAL OUTBOX MAPPING
     ==================================================== */

  const outboxByPkg = useMemo(() => {

    const map = new Map<
      string,
      OutboxEventRecord<SocialPostPayload>
    >();

    for (const ev of socialEvents) {

      if (!ev.package_id) continue;

      const current = map.get(ev.package_id);

      if (
        !current ||
        ev.created_at.localeCompare(
          current.created_at
        ) > 0
      ) {
        map.set(ev.package_id, ev);
      }

    }

    return map;

  }, [socialEvents]);


  /* ====================================================
     ORIGINAL MATCH FILTER
     ==================================================== */

  const matchOptions = useMemo(() => {

    const map = new Map<string, string>();

    for (const item of packages) {

      const { home, away } =
        getMatchTeams(item.match.payload);

      map.set(
        item.match.external_id,

        `${home.name} vs ${away.name} (${item.match.external_id})`
      );

    }

    return Array.from(map.entries());

  }, [packages]);


  /* ====================================================
     ORIGINAL CHRONOLOGICAL ORDER
     ==================================================== */

  const timelineItems = useMemo(() => {

    return packages

      .filter(
        (item) =>
          matchFilter === "all" ||
          item.match.external_id === matchFilter
      )

      .sort((a, b) =>

        (
          a.moment?.scheduled_for ??
          a.pkg.created_at
        ).localeCompare(

          b.moment?.scheduled_for ??
          b.pkg.created_at

        )

      );

  }, [packages, matchFilter]);


  /* ====================================================
     DERIVED STATISTICS
     Uses actual package and outbox data.
     ==================================================== */

  const stats = useMemo(() => {

    let awaiting = 0;
    let scheduled = 0;
    let delivered = 0;
    let simulated = 0;
    let rejected = 0;

    for (const item of timelineItems) {

      const outbox =
        outboxByPkg.get(item.pkg.id);

      if (outbox) {

        if (outbox.simulated) {

          simulated += 1;

        } else {

          delivered += 1;

        }

      } else if (
        item.pkg.status === "published"
      ) {

        delivered += 1;

      } else if (
        item.pkg.status === "approved"
      ) {

        scheduled += 1;

      } else if (
        item.pkg.status === "rejected"
      ) {

        rejected += 1;

      } else {

        awaiting += 1;

      }

    }

    return {
      total: timelineItems.length,
      awaiting,
      scheduled,
      delivered,
      simulated,
      rejected,
    };

  }, [timelineItems, outboxByPkg]);


  const metrics = [

    {
      label: tr(
        "Total moments",
        "إجمالي اللحظات"
      ),

      value: stats.total,
      icon: Layers,
      tone: "cyan",
    },

    {
      label: tr(
        "Awaiting approval",
        "بانتظار الموافقة"
      ),

      value: stats.awaiting,
      icon: Clock,
      tone: "amber",
    },

    {
      label: tr(
        "Approved / scheduled",
        "معتمد / مجدول"
      ),

      value: stats.scheduled,
      icon: CalendarClock,
      tone: "violet",
    },

    {
      label: tr(
        "Published",
        "تم النشر"
      ),

      value: stats.delivered,
      icon: Send,
      tone: "green",
    },

    {
      label: tr(
        "Simulated",
        "نشر محاكى"
      ),

      value: stats.simulated,
      icon: Activity,
      tone: "blue",
    },

  ];


  /* ====================================================
     GROUP MOMENTS BY LOCAL DATE
     ==================================================== */

  const timelineGroups = useMemo(() => {

    const groups = new Map<
      string,
      HydratedPackage[]
    >();

    for (const item of timelineItems) {

      const scheduledTime =
        item.moment?.scheduled_for ??
        item.pkg.created_at;

      const date = new Date(scheduledTime);

      const label = Number.isNaN(date.getTime())
        ? "Unknown date"
        : date.toLocaleDateString(
            arabic ? "ar-EG" : "en-GB",
            {
              weekday: "long",
              day: "numeric",
              month: "long",
              year: "numeric",
            }
          );

      if (!groups.has(label)) {

        groups.set(label, []);

      }

      groups.get(label)!.push(item);

    }

    return Array.from(groups.entries());

  }, [timelineItems, arabic]);


  /* ====================================================
     HERO MOUSE PARALLAX
     No React state update on pointer movement.
     ==================================================== */

  const handleHeroMove = (
    event: PointerEvent<HTMLElement>
  ) => {

    if (
      reducedMotion ||
      event.pointerType === "touch"
    ) return;

    const hero = event.currentTarget;

    const rect = hero.getBoundingClientRect();

    if (!rect.width || !rect.height) return;

    const x =
      (event.clientX - rect.left) / rect.width;

    const y =
      (event.clientY - rect.top) / rect.height;


    hero.style.setProperty(
      "--nss-mouse-x",
      `${(x - 0.5) * -32}px`
    );

    hero.style.setProperty(
      "--nss-mouse-y",
      `${(y - 0.5) * -22}px`
    );

    hero.style.setProperty(
      "--nss-light-x",
      `${x * 100}%`
    );

    hero.style.setProperty(
      "--nss-light-y",
      `${y * 100}%`
    );

    hero.style.setProperty(
      "--nss-image-scale",
      "1.06"
    );

    hero.style.setProperty(
      "--nss-light-opacity",
      "1"
    );

  };


  const handleHeroLeave = (
    event: PointerEvent<HTMLElement>
  ) => {

    const hero = event.currentTarget;

    hero.style.setProperty(
      "--nss-mouse-x",
      "0px"
    );

    hero.style.setProperty(
      "--nss-mouse-y",
      "0px"
    );

    hero.style.setProperty(
      "--nss-image-scale",
      "1"
    );

    hero.style.setProperty(
      "--nss-light-opacity",
      "0.3"
    );

  };


  /* ====================================================
     RENDER
     ==================================================== */

  return (

    <div
      className="nss-page"
      dir={arabic ? "rtl" : "ltr"}
    >

      {/* ==========================================
          CINEMATIC HERO
          ========================================== */}

      <motion.section
        className="nss-hero"
        onPointerMove={handleHeroMove}
        onPointerLeave={handleHeroLeave}
        onPointerCancel={handleHeroLeave}

        initial={
          reducedMotion
            ? false
            : { opacity: 0, y: 12 }
        }

        animate={{
          opacity: 1,
          y: 0,
        }}

        transition={{
          duration: reducedMotion ? 0 : 0.55,
        }}
      >

        <div
          className="nss-hero-image"
          aria-hidden="true"
        />

        <div
          className="nss-hero-overlay"
          aria-hidden="true"
        />

        <div
          className="nss-hero-spotlight"
          aria-hidden="true"
        />

        <div
          className="nss-hero-sweep"
          aria-hidden="true"
        />


        <div className="nss-hero-content">

          <span className="nss-eyebrow">

            <CalendarClock size={14} />

            NEXUS PUBLISHING INTELLIGENCE

          </span>


          <motion.h1

            initial={
              reducedMotion
                ? false
                : { opacity: 0, y: 10 }
            }

            animate={{
              opacity: 1,
              y: 0,
            }}

            transition={{
              delay: reducedMotion ? 0 : 0.15,
            }}
          >

            {tr("Content", "جدول")}

            {" "}

            <span>
              {tr("Schedule", "المحتوى")}
            </span>

          </motion.h1>


          <p>{t.schedule.subtitle}</p>


          <div className="nss-hero-actions">
            {user && !isAuthorizedReviewer && (
              <div className="w-full rounded-md border border-[var(--warning)]/50 bg-[var(--warning)]/10 px-3 py-2 text-xs text-[var(--warning)]">
                {tr(
                  `Signed in as '${user.role}' (read-only view).`,
                  `تم تسجيل الدخول بصلاحية '${user.role}' (عرض فقط).`
                )}
              </div>
            )}

            <Link
              href="/matchday?tab=story"
              className="nss-button nss-button-primary"
            >

              <Sparkles size={16} />

              {t.library.openStory}

              <ArrowUpRight size={15} />

            </Link>


            <Link
              href="/approvals"
              className="nss-button nss-button-secondary"
            >

              <ShieldCheck size={16} />

              {t.nav.approvals}

            </Link>

          </div>


          <div className="nss-cadence">

            <span className="nss-live-dot" />

            <Clock size={13} />

            {t.schedule.cadenceNote}

          </div>

        </div>


        {/* DECORATIVE CALENDAR RADAR */}

        <div
          className="nss-hero-visual"
          aria-hidden="true"
        >

          <div className="nss-orbit nss-orbit-outer" />

          <div className="nss-orbit nss-orbit-inner" />

          <div className="nss-calendar-core">

            <CalendarClock size={49} />

          </div>

          <span className="nss-visual-label">

            CONTENT RELEASE SYSTEM

          </span>

        </div>

      </motion.section>


      {errorMsg ? (

        <ErrorState
          message={errorMsg}
          onRetry={loadSchedule}
          retryLabel={t.common.retry}
        />

      ) : (

        <>

          {/* ======================================
              ACTUAL SCHEDULE METRICS
              ====================================== */}

          <section className="nss-metrics">

            {metrics.map((metric, index) => {

              const Icon = metric.icon;

              return (

                <motion.div
                  key={metric.tone}
                  className="nss-metric"
                  data-tone={metric.tone}

                  initial={
                    reducedMotion
                      ? false
                      : {
                          opacity: 0,
                          y: 14,
                        }
                  }

                  animate={{
                    opacity: 1,
                    y: 0,
                  }}

                  transition={{
                    duration: reducedMotion ? 0 : 0.35,

                    delay: reducedMotion
                      ? 0
                      : index * 0.07,
                  }}

                  whileHover={
                    reducedMotion
                      ? undefined
                      : { y: -3 }
                  }
                >

                  <div className="nss-metric-icon">

                    <Icon size={20} />

                  </div>


                  <div className="nss-metric-copy">

                    <span>
                      {metric.label}
                    </span>

                    <motion.strong
                      key={`${metric.tone}-${metric.value}`}

                      initial={
                        reducedMotion
                          ? false
                          : { opacity: 0, y: 5 }
                      }

                      animate={{
                        opacity: 1,
                        y: 0,
                      }}
                    >

                      {loading ? "—" : metric.value}

                    </motion.strong>

                  </div>

                </motion.div>

              );

            })}

          </section>


          {/* ======================================
              PUBLISHING WORKSPACE
              ====================================== */}

          <motion.section
            className="nss-workspace"

            initial={
              reducedMotion
                ? false
                : { opacity: 0, y: 12 }
            }

            animate={{
              opacity: 1,
              y: 0,
            }}

            transition={{
              delay: reducedMotion ? 0 : 0.25,
            }}
          >

            <div className="nss-workspace-header">

              <div className="nss-workspace-title">

                <div className="nss-section-icon">

                  <CalendarDays size={23} />

                </div>


                <div>

                  <span className="nss-eyebrow">

                    RELEASE MANAGEMENT

                  </span>

                  <h2>

                    {tr(
                      "Publishing Timeline",
                      "الجدول الزمني للنشر"
                    )}

                  </h2>

                  <p>

                    {tr(
                      "Monitor scheduled moments and delivery status.",
                      "تابع اللحظات المجدولة وحالة النشر."
                    )}

                  </p>

                </div>

              </div>


              <div className="nss-toolbar">

                <select

                  aria-label={t.schedule.matchFilter}

                  value={matchFilter}

                  onChange={(e) =>
                    setMatchFilter(e.target.value)
                  }

                  className="nss-match-filter"
                >

                  <option value="all">

                    {tr(
                      "All matches",
                      "كل المباريات"
                    )}

                  </option>


                  {matchOptions.map(
                    ([extId, label]) => (

                      <option
                        key={extId}
                        value={extId}
                      >

                        {label}

                      </option>

                    )
                  )}

                </select>


                <Button

                  size="sm"

                  variant="secondary"

                  disabled={refreshing || loading}

                  onClick={() => void handleRefresh()}
                >

                  <RefreshCw
                    className={`h-4 w-4 ${
                      refreshing
                        ? "nss-spinning"
                        : ""
                    }`}
                  />

                  {tr("Refresh", "تحديث")}

                </Button>

              </div>

            </div>


            {/* ACTUAL QUEUE SUMMARY */}

            {!loading && (

              <div className="nss-queue-summary">

                <span>

                  <Activity size={14} />

                  {timelineItems.length}

                  {" "}

                  {tr("moment packages", "حزم المحتوى")}

                </span>


                <span>

                  <XCircle size={14} />

                  {stats.rejected}

                  {" "}

                  {tr("rejected", "مرفوض")}

                </span>

                <span className="nss-local-time">

                  <Clock size={13} />

                  {tr(
                    "Local time",
                    "التوقيت المحلي"
                  )}

                </span>

              </div>

            )}


            {/* ====================================
                LOADING STATE
                ==================================== */}

            {loading ? (

              <div className="nss-loading">

                {Array.from({ length: 3 }).map(
                  (_, index) => (

                    <Skeleton
                      key={index}
                      className="h-24 w-full rounded-xl"
                    />

                  )
                )}

              </div>

            ) : timelineItems.length === 0 ? (

              /* ORIGINAL EMPTY STATE */

              <div className="nss-empty">

                <EmptyState

                  icon={
                    <CalendarClock className="h-6 w-6" />
                  }

                  message={t.schedule.empty}

                  action={

                    <Link
                      href="/matchday?tab=story"
                      className="nss-button nss-button-primary"
                    >

                      <Sparkles size={16} />

                      {t.library.openStory}

                    </Link>

                  }

                />

              </div>

            ) : (

              /* ==================================
                 CHRONOLOGICAL RELEASE TIMELINE
                 ================================== */

              <div className="nss-timeline">

                {timelineGroups.map(
                  ([dateLabel, items]) => (

                    <section
                      key={dateLabel}
                      className="nss-day-group"
                    >

                      <div className="nss-day-heading">

                        <CalendarDays size={16} />

                        <strong>{dateLabel}</strong>

                        <span>

                          {items.length}

                          {" "}

                          {tr("moments", "لحظات")}

                        </span>

                      </div>


                      <div className="nss-day-items">

                        {items.map((item, index) => {

                          const { home, away } =
                            getMatchTeams(
                              item.match.payload
                            );

                          const outbox =
                            outboxByPkg.get(
                              item.pkg.id
                            );

                          const scheduledTime =
                            item.moment?.scheduled_for ??
                            item.pkg.created_at;

                          const scheduledDate =
                            new Date(scheduledTime);


                          /* =================================
                             ORIGINAL SCHEDULE STATE LOGIC
                             ================================= */

                          let scheduleStateLabel: string =
                            t.schedule.waitingApproval;

                          let scheduleStatusKey: string =
                            item.pkg.status;


                          if (outbox) {

                            scheduleStateLabel =
                              outbox.simulated
                                ? t.schedule.simulatedStatus
                                : t.schedule.publishedStatus;

                            scheduleStatusKey =
                              "published";

                          } else if (
                            item.pkg.status === "published"
                          ) {

                            scheduleStateLabel =
                              t.schedule.publishedStatus;

                            scheduleStatusKey =
                              "published";

                          } else if (
                            item.pkg.status === "approved"
                          ) {

                            scheduleStateLabel =
                              `${t.schedule.approvedScheduled} · ${
                                scheduledDate.toLocaleTimeString(
                                  [],
                                  {
                                    hour: "2-digit",
                                    minute: "2-digit",
                                  }
                                )
                              }`;

                            scheduleStatusKey =
                              "approved";

                          } else if (
                            item.pkg.status === "rejected"
                          ) {

                            scheduleStatusKey =
                              item.pkg.status;

                            scheduleStateLabel =
                              item.pkg.status;

                          }


                          const tone = outbox?.simulated

                            ? "simulated"

                            : scheduleStatusKey === "published"

                              ? "published"

                              : scheduleStatusKey === "approved"

                                ? "scheduled"

                                : scheduleStatusKey === "rejected"

                                  ? "rejected"

                                  : "waiting";


                          const TimelineIcon =

                            tone === "published"

                              ? CheckCircle2

                              : tone === "simulated"

                                ? Activity

                                : tone === "rejected"

                                  ? XCircle

                                  : tone === "scheduled"

                                    ? CalendarClock

                                    : Clock;


                          return (

                            <motion.div
                              key={item.pkg.id}
                              className="nss-timeline-row"
                              data-tone={tone}

                              initial={
                                reducedMotion
                                  ? false
                                  : {
                                      opacity: 0,
                                      y: 8,
                                    }
                              }

                              animate={{
                                opacity: 1,
                                y: 0,
                              }}

                              transition={{
                                delay: reducedMotion
                                  ? 0
                                  : Math.min(index, 8) * 0.045,
                              }}
                            >

                              <div className="nss-time">

                                <strong>

                                  {scheduledDate.toLocaleTimeString(
                                    arabic ? "ar-EG" : "en-GB",
                                    {
                                      hour: "2-digit",
                                      minute: "2-digit",
                                    }
                                  )}

                                </strong>

                                <small>

                                  {item.moment?.scheduled_for
                                    ? tr(
                                        "Scheduled",
                                        "مجدول"
                                      )
                                    : tr(
                                        "Created",
                                        "وقت الإنشاء"
                                      )}

                                </small>

                              </div>


                              <div className="nss-timeline-node">

                                <TimelineIcon size={17} />

                              </div>


                              <div className="nss-moment-card">

                                <div className="nss-moment-content">

                                  <div className="nss-moment-meta">

                                    <Badge variant="outline">

                                      {item.moment?.kind ??
                                        "moment"}

                                    </Badge>


                                    {typeof item.moment?.minute ===
                                      "number" && (

                                      <span className="nss-minute">

                                        <Clock size={12} />

                                        {item.moment.minute}&apos;

                                      </span>

                                    )}


                                    <span className="nss-match-id">

                                      {item.match.external_id}

                                    </span>

                                  </div>


                                  <h3>

                                    {item.moment?.title ??
                                      item.match.external_id}

                                  </h3>


                                  <p>

                                    {home.name} vs {away.name}

                                    {" · "}

                                    {item.match.payload.sponsor}

                                  </p>

                                </div>


                                <div className="nss-moment-actions">

                                  <StatusPill

                                    status={scheduleStatusKey}

                                    label={scheduleStateLabel}

                                  />


                                  <Link

                                    href={
                                      outbox
                                        ? "/social"
                                        : "/approvals"
                                    }

                                    className="nss-detail-link"
                                  >

                                    <ExternalLink size={14} />

                                    {
                                      outbox
                                        ? t.nav.social
                                        : t.nav.approvals
                                    }

                                    <ArrowUpRight size={13} />

                                  </Link>

                                </div>

                              </div>

                            </motion.div>

                          );

                        })}

                      </div>

                    </section>

                  )
                )}

              </div>

            )}

          </motion.section>


          {/* ======================================
              PUBLISHING POLICY
              ====================================== */}

          <div className="nss-policy">

            <div className="nss-policy-icon">

              <ShieldCheck size={21} />

            </div>


            <div>

              <strong>

                {tr(
                  "Human-in-the-loop publishing",
                  "النشر تحت المراجعة البشرية"
                )}

              </strong>

              <p>

                {tr(
                  "Track approved, scheduled and simulated content without changing the existing publishing workflow.",
                  "تابع المحتوى المعتمد والمجدول والمحاكى دون تغيير آلية النشر الحالية."
                )}

              </p>

            </div>


            <Link
              href="/social"
              className="nss-detail-link"
            >

              {t.nav.social}

              <ArrowUpRight size={15} />

            </Link>

          </div>

        </>

      )}

    </div>

  );

}
