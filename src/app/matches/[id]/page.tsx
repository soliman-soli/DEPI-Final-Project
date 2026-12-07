"use client";

import {
  useCallback,
  useEffect,
  useState,
} from "react";

import Link from "next/link";
import { useParams } from "next/navigation";

import {
  ArrowLeft,
  ArrowUpRight,
  Swords,
  Database,
  ChevronDown,
  Layers,
  ShieldCheck,
  ImageIcon,
  RefreshCw,
} from "lucide-react";

import { toast } from "sonner";

import { useI18n } from "@/lib/i18n/context";
import { isSupabaseBrowserConfigured } from "@/lib/supabase/client";
import { useRealtimeFeed } from "@/hooks/use-realtime-feed";

import {
  getClientMatchDetail,
} from "@/lib/data/demo-persistence";

import { Skeleton } from "@/components/ui/skeleton";
import { Scoreboard } from "@/components/studio/scoreboard";
import { JsonViewer } from "@/components/studio/json-viewer";
import { EmptyState } from "@/components/studio/empty-state";
import { ErrorState } from "@/components/studio/error-state";

import {
  TacticalSnapshot,
} from "@/components/studio/tactical-network/tactical-snapshot";

import type {
  HydratedPackage,
  MatchRecord,
} from "@/lib/supabase/types";


export default function MatchDetailPage() {

  const params = useParams<{ id: string }>();

  const { t, lang } = useI18n();

  const arabic = lang === "ar";

  const tr = (en: string, ar: string) =>
    arabic ? ar : en;

  const [match, setMatch] =
    useState<MatchRecord | null>(null);

  const [hydratedPkg, setHydratedPkg] =
    useState<HydratedPackage | null>(null);

  const [loading, setLoading] =
    useState(true);

  const [errorMsg, setErrorMsg] =
    useState<string | null>(null);


  /* LOAD MATCH DETAILS */

  const loadDetail = useCallback(async () => {

    setErrorMsg(null);

    try {

      if (!isSupabaseBrowserConfigured()) {

        const local =
          getClientMatchDetail(params.id);

        if (local.match) {

          setMatch(local.match);

          setHydratedPkg(
            local.hydratedPackage
          );

          return;
        }
      }

      const res = await fetch(
        `/api/matches/${encodeURIComponent(params.id)}`,
        { cache: "no-store" }
      );

      if (!res.ok) {
        throw new Error("Match not found");
      }

      const json = await res.json();

      setMatch(json.match);

      setHydratedPkg(
        json.hydratedPackage ?? null
      );

    } catch (err) {

      const msg =
        err instanceof Error
          ? err.message
          : "Failed to load match";

      setErrorMsg(msg);

      toast.error(msg);

    } finally {

      setLoading(false);

    }

  }, [params.id]);


  useEffect(() => {
    void loadDetail();
  }, [loadDetail]);

  useRealtimeFeed(loadDetail);


  /* LOADING */

  if (loading) {

    return (
      <div className="space-y-5">

        <Skeleton className="h-24 w-full rounded-2xl" />

        <Skeleton className="h-80 w-full rounded-2xl" />

        <Skeleton className="h-96 w-full rounded-2xl" />

      </div>
    );

  }


  /* ERROR */

  if (errorMsg) {

    return (
      <ErrorState
        message={errorMsg}
        onRetry={loadDetail}
      />
    );

  }


  /* EMPTY */

  if (!match) {

    return (
      <EmptyState
        icon={<Swords size={18} />}
        message={t.common.empty}
        action={
          <Link
            href="/matches"
            className="stadium-primary-button"
          >
            {t.common.back}
          </Link>
        }
      />
    );

  }


  const payload = match.payload;

  const verifiedClaims =
    hydratedPkg?.claims.filter(
      (claim) => claim.verified
    ).length ?? 0;


  const metrics = [
    {
      label: tr(
        "Content Variants",
        "نسخ المحتوى"
      ),
      value: hydratedPkg?.variants.length ?? "—",
      icon: Layers,
      color: "#38D9F5",
    },

    {
      label: tr(
        "Verified Claims",
        "الحقائق الموثقة"
      ),
      value: hydratedPkg
        ? `${verifiedClaims}/${hydratedPkg.claims.length}`
        : "—",
      icon: ShieldCheck,
      color: "#37E6B0",
    },

    {
      label: tr(
        "Design Briefs",
        "مواصفات التصميم"
      ),
      value: hydratedPkg?.briefs.length ?? "—",
      icon: ImageIcon,
      color: "#A5E7FF",
    },

    {
      label: tr(
        "Rewrite Rounds",
        "جولات التعديل"
      ),
      value: hydratedPkg?.pkg.rewrite_rounds ?? "—",
      icon: RefreshCw,
      color: "#EAC574",
    },
  ];


  return (
    <div className="nexus-match-center">

      {/* BACK NAVIGATION */}

      <Link
        href="/matches"
        className="nexus-match-back"
      >
        <ArrowLeft
          size={16}
          className="rtl:rotate-180"
        />

        {tr(
          "Back to matches",
          "العودة للمباريات"
        )}
      </Link>


      {/* PAGE HEADER */}

      <section className="nexus-match-page-header">

        <div>

          <div className="nexus-match-eyebrow">
            <Swords size={14} />

            NEXUS / MATCH DETAILS
          </div>

          <h1>
            {payload.teams.home.name}
            {" vs "}
            {payload.teams.away.name}
          </h1>

          <p>

            {payload.league}
            {" · "}
            {payload.format}
            {" · "}
            {match.external_id}

          </p>

        </div>

        {hydratedPkg && (

          <Link
            href={`/packages/${encodeURIComponent(hydratedPkg.pkg.id)}`}
            className="stadium-primary-button"
          >

            {t.matches.openPackage}

            <ArrowUpRight size={17} />

          </Link>

        )}

      </section>


      {/* MATCH SCOREBOARD */}

      <Scoreboard
        match={match}
        pkg={hydratedPkg?.pkg ?? null}
      />


      {/* PACKAGE METRICS */}

      <div className="nexus-match-detail-metrics">

        {metrics.map((metric) => {

          const Icon = metric.icon;

          return (
            <div
              key={metric.label}
              className="nexus-match-stat"
            >

              <div
                className="nexus-match-stat-icon"
                style={{
                  color: metric.color,
                }}
              >
                <Icon size={23} />
              </div>

              <div>

                <strong>
                  {metric.value}
                </strong>

                <span>
                  {metric.label}
                </span>

              </div>

            </div>
          );

        })}

      </div>


      {/* ACTUAL PACKAGE SNAPSHOT */}

      {hydratedPkg ? (

        <TacticalSnapshot
          key={hydratedPkg.pkg.id}
          item={hydratedPkg}
          arabic={arabic}
        />

      ) : (

        <section className="nexus-match-empty-state">

          <Layers size={30} />

          <h2>
            {tr(
              "No content package yet",
              "لا توجد حزمة محتوى بعد"
            )}
          </h2>

          <p>
            {tr(
              "Generated content will appear here when a package is available.",
              "سيظهر المحتوى هنا عندما تصبح الحزمة متاحة."
            )}
          </p>

        </section>

      )}


      {/* MATCH SOURCE */}

      <section className="nexus-match-source">

        <div className="nexus-match-stat-icon">
          <Database size={22} />
        </div>

        <div>

          <h3>
            {tr(
              "Match Data Source",
              "مصدر بيانات المباراة"
            )}
          </h3>

          <p>{payload.verified_source}</p>

        </div>

      </section>


      {/* COLLAPSIBLE TECHNICAL DATA */}

      <details className="nexus-advanced-analytics">

        <summary className="nexus-analytics-summary">

          <div>

            <h3>
              {tr(
                "Technical Match Data",
                "البيانات التقنية للمباراة"
              )}
            </h3>

            <p>
              {tr(
                "Inspect the original match payload.",
                "عرض البيانات الأصلية للمباراة."
              )}
            </p>

          </div>

          <span className="nexus-analytics-chevron">
            <ChevronDown size={17} />
          </span>

        </summary>

        <div className="nexus-analytics-body">

          <JsonViewer
            data={payload}
            title={t.matches.payloadTitle}
          />

        </div>

      </details>

    </div>
  );
}