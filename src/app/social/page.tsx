"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { CheckCircle2, Clock, Share2, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import { useI18n } from "@/lib/i18n/context";
import { isSupabaseBrowserConfigured } from "@/lib/supabase/client";
import { isAllowedImageUrl } from "@/lib/outbox/validation";
import { getMatchScore, getMatchTeams } from "@/lib/football/dossier";
import { useRealtimeFeed } from "@/hooks/use-realtime-feed";
import {
  listClientOutboxEvents,
  listClientPackagesHydrated,
} from "@/lib/data/demo-persistence";
import type { HydratedPackage, Platform } from "@/lib/supabase/types";
import type { OutboxEventRecord, SocialPostPayload } from "@/lib/outbox/types";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/studio/empty-state";
import { ErrorState } from "@/components/studio/error-state";
import { PageHeader } from "@/components/studio/page-header";

const PLATFORM_LABELS: Record<Platform, string> = {
  x: "X",
  instagram: "Instagram",
  linkedin: "LinkedIn",
};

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
  imageUrl: string | null;
  state: "simulated" | "live" | "scheduled";
  timestamp: string;
  postId?: string;
}

export default function SocialPreviewPage() {
  const { t } = useI18n();

  const [tab, setTab] = useState<"all" | Platform>("all");
  const [events, setEvents] = useState<OutboxEventRecord<SocialPostPayload>[]>([]);
  const [packages, setPackages] = useState<HydratedPackage[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const loadSocial = useCallback(async () => {
    setErrorMsg(null);
    try {
      if (!isSupabaseBrowserConfigured()) {
        const res = listClientOutboxEvents({ type: "social.post" });
        setEvents(res as OutboxEventRecord<SocialPostPayload>[]);
        setPackages(listClientPackagesHydrated());
        setLoading(false);
        return;
      }

      const [oRes, pRes] = await Promise.all([
        fetch("/api/outbox?type=social.post", { cache: "no-store" }),
        fetch("/api/packages", { cache: "no-store" }),
      ]);
      if (!oRes.ok) throw new Error("Failed to load social preview feed");
      const oJson = await oRes.json();
      setEvents(oJson.items ?? []);
      if (pRes.ok) {
        const pJson = await pRes.json();
        setPackages(pJson.items ?? []);
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Failed to load social preview";
      setErrorMsg(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadSocial();
  }, [loadSocial]);

  useRealtimeFeed(loadSocial);

  useEffect(() => {
    const id = window.setInterval(() => {
      void loadSocial();
    }, 3000);
    return () => window.clearInterval(id);
  }, [loadSocial]);

  const cards = useMemo<NormalizedSocialCard[]>(() => {
    const pkgById = new Map(packages.map((p) => [p.pkg.id, p]));
    const postedKeys = new Set<string>();
    const list: NormalizedSocialCard[] = [];

    for (const ev of events) {
      const p = ev.payload;
      const related = pkgById.get(p.package_id);
      const teams = related ? getMatchTeams(related.match.payload) : null;
      const score = related ? getMatchScore(related.match.payload) : null;

      postedKeys.add(`${p.package_id}:${p.platform}`);
      list.push({
        key: ev.id,
        platform: p.platform,
        matchup:
          p.matchup ||
          (teams ? `${teams.home.name} vs ${teams.away.name}` : p.external_id),
        scoreLine:
          p.score_line || (score ? `${score.home} - ${score.away}` : ""),
        sponsor: p.sponsor || related?.match.payload.sponsor || "Studio",
        externalId: p.external_id,
        packageId: p.package_id,
        approvedBy: p.approved_by,
        body: p.text,
        arBody: p.ar_text ?? null,
        imageUrl: isAllowedImageUrl(p.image_url) ? p.image_url : null,
        state: p.simulated ? "simulated" : "live",
        timestamp: ev.created_at,
        postId: p.post_id,
      });
    }

    // Also include approved-but-not-yet-posted scheduled moments
    for (const hp of packages) {
      if (hp.pkg.status !== "approved") continue;
      const { home, away } = getMatchTeams(hp.match.payload);
      const score = getMatchScore(hp.match.payload);
      const latestApproval = hp.approvals.find((a) => a.decision === "approved");
      const platforms: Platform[] = ["x", "instagram", "linkedin"];
      for (const pf of platforms) {
        if (postedKeys.has(`${hp.pkg.id}:${pf}`)) continue;
        const enVar = hp.variants.find((v) => v.platform === pf && v.language === "en");
        const arVar = hp.variants.find((v) => v.platform === pf && v.language === "ar-eg");
        if (!enVar && !arVar) continue;
        list.push({
          key: `sched:${hp.pkg.id}:${pf}`,
          platform: pf,
          matchup: `${home.name} vs ${away.name}`,
          scoreLine: `${score.home} - ${score.away}`,
          sponsor: hp.match.payload.sponsor,
          externalId: hp.match.external_id,
          packageId: hp.pkg.id,
          approvedBy: latestApproval?.reviewer_name ?? "Approved reviewer",
          body: enVar?.body ?? arVar?.body ?? hp.moment?.title ?? hp.match.external_id,
          arBody: enVar && arVar ? arVar.body : null,
          imageUrl: isAllowedImageUrl(hp.moment?.image_url) ? hp.moment!.image_url! : null,
          state: "scheduled",
          timestamp: hp.moment?.scheduled_for ?? hp.pkg.created_at,
        });
      }
    }

    return list.filter((c) => tab === "all" || c.platform === tab);
  }, [events, packages, tab]);

  return (
    <div className="space-y-6">
      <PageHeader
        title={t.social.title}
        subtitle={t.social.subtitle}
        actions={
          <div className="flex items-center gap-2 rounded-md border border-[var(--border)] bg-[var(--panel)] px-3 py-1.5 text-xs text-[var(--text-2)]">
            <Clock className="h-3.5 w-3.5 text-[var(--accent)]" />
            <span>{t.social.publisherCadenceNote}</span>
          </div>
        }
      />

      {/* Platform Filter Tabs */}
      <div className="flex flex-wrap items-center gap-2 border-b border-[var(--border)] pb-3">
        {(["all", "x", "instagram", "linkedin"] as const).map((key) => {
          const active = tab === key;
          return (
            <button
              key={key}
              type="button"
              onClick={() => setTab(key)}
              className={`rounded-md border px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                active
                  ? "border-[var(--primary)] bg-[var(--primary)] text-[var(--primary-text)]"
                  : "border-[var(--border)] bg-[var(--panel)] text-[var(--text-2)] hover:bg-[var(--hover)]"
              }`}
            >
              {key === "all" ? t.common.all : PLATFORM_LABELS[key]}
            </button>
          );
        })}
      </div>

      {errorMsg ? (
        <ErrorState message={errorMsg} onRetry={loadSocial} retryLabel={t.common.retry} />
      ) : loading ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <Skeleton className="h-64 w-full" />
          <Skeleton className="h-64 w-full" />
        </div>
      ) : cards.length === 0 ? (
        <EmptyState
          icon={<Share2 className="h-4 w-4" />}
          message={t.social.empty}
          action={
            <div className="flex flex-wrap gap-2">
              <Link href="/library">
                <Button variant="secondary">{t.nav.library}</Button>
              </Link>
              <Link href="/approvals">
                <Button>{t.nav.approvals}</Button>
              </Link>
            </div>
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
          {cards.map((card) => {
            const initials = card.sponsor
              .split(/\s+/)
              .slice(0, 2)
              .map((w) => w[0]?.toUpperCase() ?? "")
              .join("") || "MS";

            return (
              <Card key={card.key} className="overflow-hidden">
                <CardContent className="space-y-4 p-5">
                  {/* Neutral Social Mockup Header */}
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[var(--border-strong)] bg-[var(--elevated)] font-mono text-xs font-semibold text-[var(--accent)]">
                        {initials}
                      </div>
                      <div className="min-w-0">
                        <div className="truncate text-sm font-semibold text-[var(--text)]">
                          {card.sponsor} · Match-Day
                        </div>
                        <div className="truncate font-mono text-[11px] text-[var(--text-3)]">
                          @{card.sponsor.toLowerCase().replace(/[^a-z0-9]/g, "")} ·{" "}
                          {PLATFORM_LABELS[card.platform]}
                        </div>
                      </div>
                    </div>

                    {card.state === "scheduled" ? (
                      <Badge variant="accent" dotColor="info">
                        {t.social.scheduledForChip} {new Date(card.timestamp).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                      </Badge>
                    ) : card.state === "simulated" ? (
                      <Badge variant="warning" dotColor="warning">
                        {t.social.simulatedChip}
                      </Badge>
                    ) : (
                      <Badge variant="success" dotColor="success">
                        {t.social.liveChip} {PLATFORM_LABELS[card.platform]}
                      </Badge>
                    )}
                  </div>

                  {/* Body */}
                  <p className="whitespace-pre-wrap text-[13px] leading-relaxed text-[var(--text)]">
                    {card.body}
                  </p>

                  {card.arBody && (
                    <p
                      dir="rtl"
                      className="whitespace-pre-wrap rounded-md border border-[var(--border)] bg-[var(--elevated)] p-3 text-[13px] leading-relaxed text-[var(--text)]"
                    >
                      {card.arBody}
                    </p>
                  )}

                  {/* Image or Neutral Flat Score Card */}
                  {card.imageUrl ? (
                    <div className="space-y-1.5">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={card.imageUrl}
                        alt={`${card.matchup} illustration`}
                        className="aspect-video w-full rounded-md border border-[var(--border)] object-cover"
                      />
                      <div className="text-[11px] text-[var(--text-3)]">
                        {t.approvals.aiLabel}
                      </div>
                    </div>
                  ) : (
                    <div className="flex items-center justify-between rounded-md border border-[var(--border)] bg-[var(--elevated)] px-4 py-3">
                      <div>
                        <div className="text-xs font-semibold text-[var(--text)]">
                          {card.matchup}
                        </div>
                        <div className="font-mono text-[11px] text-[var(--text-3)]">
                          {card.externalId}
                        </div>
                      </div>
                      {card.scoreLine && (
                        <div className="font-mono text-base font-semibold text-[var(--accent)]">
                          {card.scoreLine}
                        </div>
                      )}
                    </div>
                  )}

                  {/* Footer Verification */}
                  <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border)] pt-3 text-xs text-[var(--text-2)]">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="inline-flex items-center gap-1 text-[var(--success-text)]">
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        <span>
                          {t.social.approvedBy} {card.approvedBy}
                        </span>
                      </span>
                      <span className="inline-flex items-center gap-1 rounded border border-[var(--border)] bg-[var(--elevated)] px-2 py-0.5 text-[10px] text-[var(--text-2)]">
                        <ShieldCheck className="h-3 w-3 text-[var(--accent)]" />
                        <span>{t.social.triggerVerified}</span>
                      </span>
                    </div>
                    <Link
                      href={`/packages/${card.packageId}`}
                      className="text-xs font-medium text-[var(--accent)] hover:underline"
                    >
                      {t.social.viewApproval}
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
