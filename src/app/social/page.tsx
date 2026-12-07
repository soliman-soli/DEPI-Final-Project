"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  CheckCircle2,
  ExternalLink,
  Play,
  RefreshCw,
  Share2,
  ShieldCheck,
} from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { useI18n } from "@/lib/i18n/context";
import { isSupabaseBrowserConfigured } from "@/lib/supabase/client";
import { emitStudioRefresh, useRealtimeFeed } from "@/hooks/use-realtime-feed";
import {
  listClientOutboxEvents,
  publishApprovedClientDemoPackages,
} from "@/lib/data/demo-persistence";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { PageHeader } from "@/components/studio/page-header";
import { EmptyState } from "@/components/studio/empty-state";
import { ErrorState } from "@/components/studio/error-state";
import { SegmentedControl } from "@/components/react-bits/segmented-control";
import type { Platform } from "@/lib/supabase/types";
import type { OutboxEventRecord, SocialPostPayload } from "@/lib/outbox/types";

type PlatformTab = "all" | Platform;

const PLATFORM_LIMITS: Record<Platform, number> = {
  x: 280,
  instagram: 2200,
  linkedin: 3000,
};

const PLATFORM_LABELS: Record<Platform, string> = {
  x: "X",
  instagram: "Instagram",
  linkedin: "LinkedIn",
};

function initialsFrom(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "MS";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
}

function handleFromSponsor(sponsor: string): string {
  const slug = sponsor.toLowerCase().replace(/[^a-z0-9]+/g, "");
  return `@${slug || "matchdaystudio"}`;
}

function isSafeDisplayImage(url: string | null | undefined): url is string {
  if (!url) return false;
  const trimmed = url.trim();
  if (trimmed.startsWith("/images/") && !trimmed.includes("..")) return true;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === "https:";
  } catch {
    return false;
  }
}

export default function SocialPreviewPage() {
  const { t } = useI18n();
  const [platformTab, setPlatformTab] = useState<PlatformTab>("all");
  const [events, setEvents] = useState<Array<OutboxEventRecord<SocialPostPayload>>>([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [publishing, setPublishing] = useState(false);

  const loadPosts = useCallback(async () => {
    try {
      if (!isSupabaseBrowserConfigured()) {
        const local = listClientOutboxEvents({ type: "social.post" }) as Array<
          OutboxEventRecord<SocialPostPayload>
        >;
        setEvents([...local].reverse());
        setErrorMsg(null);
        setLoading(false);
        return;
      }

      const res = await fetch("/api/outbox?type=social.post", { cache: "no-store" });
      if (!res.ok) throw new Error("Failed to load social preview posts");
      const json = (await res.json()) as {
        events?: Array<OutboxEventRecord<SocialPostPayload>>;
      };
      setEvents([...(json.events ?? [])].reverse());
      setErrorMsg(null);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Failed to load social posts");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadPosts();
  }, [loadPosts]);

  useRealtimeFeed(loadPosts);

  useEffect(() => {
    const id = window.setInterval(() => {
      void loadPosts();
    }, 3000);
    return () => window.clearInterval(id);
  }, [loadPosts]);

  const handleRunPublisherNow = async () => {
    setPublishing(true);
    try {
      if (!isSupabaseBrowserConfigured()) {
        const created = publishApprovedClientDemoPackages();
        emitStudioRefresh("social_publish_now");
        await loadPosts();
        if (created.length === 0) {
          toast.info(t.social.noPublishedNew);
        } else {
          toast.success(t.social.publishedToast);
        }
        return;
      }

      const res = await fetch("/api/n8n/publish-now", { method: "POST" });
      const json = (await res.json()) as {
        publishedCount?: number;
        message?: string;
        error?: string;
      };
      if (!res.ok) throw new Error(json.error || "Publisher failed");
      emitStudioRefresh("social_publish_now");
      await loadPosts();
      if ((json.publishedCount ?? 0) === 0 && !json.message) {
        toast.info(t.social.noPublishedNew);
      } else {
        toast.success(json.message || t.social.publishedToast);
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Publisher failed");
    } finally {
      setPublishing(false);
    }
  };

  const filteredPosts = useMemo(() => {
    if (platformTab === "all") return events;
    return events.filter((e) => e.payload.platform === platformTab);
  }, [events, platformTab]);

  return (
    <div className="space-y-6">
      <PageHeader
        title={t.social.title}
        subtitle={`${t.social.subtitle} ${t.social.publisherScheduleNote}`}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="secondary"
              size="sm"
              disabled={publishing}
              onClick={() => void handleRunPublisherNow()}
            >
              <RefreshCw className={cn("h-3.5 w-3.5", publishing ? "animate-spin" : "")} />
              <span>{t.social.runPublisherNow}</span>
            </Button>
            <Button asChild size="sm">
              <Link href="/run-demo">
                <Play className="h-3.5 w-3.5" />
                <span>{t.common.runDemoMatch}</span>
              </Link>
            </Button>
          </div>
        }
      />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <SegmentedControl
          layoutId="social-platform-filter"
          value={platformTab}
          onChange={setPlatformTab}
          options={[
            { value: "all", label: t.common.all },
            { value: "x", label: "X" },
            { value: "instagram", label: "Instagram" },
            { value: "linkedin", label: "LinkedIn" },
          ]}
        />
        <span className="font-mono text-[12px] text-[var(--text-3)]">
          {filteredPosts.length} posts
        </span>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <Skeleton className="h-64 w-full" />
          <Skeleton className="h-64 w-full" />
        </div>
      ) : errorMsg ? (
        <ErrorState
          message={errorMsg}
          onRetry={() => void loadPosts()}
          retryLabel={t.common.retry}
        />
      ) : filteredPosts.length === 0 ? (
        <EmptyState
          icon={<Share2 className="h-4 w-4" />}
          message={t.social.empty}
          action={
            <Button asChild size="sm">
              <Link href="/run-demo">
                <Play className="h-3.5 w-3.5" />
                <span>{t.common.runDemoMatch}</span>
              </Link>
            </Button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          {filteredPosts.map((evt) => {
            const p = evt.payload;
            const limit = PLATFORM_LIMITS[p.platform];
            const displayName = p.sponsor || "Match-Day Studio";
            const handle = handleFromSponsor(displayName);
            const charCount = p.text.length;
            const arCharCount = p.ar_text?.length ?? 0;
            const isSim = evt.simulated || p.simulated;

            return (
              <Card
                key={evt.id}
                className="flex flex-col justify-between gap-4 border border-[var(--border)] bg-[var(--panel)] p-5"
              >
                <div className="space-y-4">
                  {/* Neutral Post Header */}
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[6px] border border-[var(--border-strong)] bg-[var(--elevated)] font-mono text-[12px] font-semibold text-[var(--text)]">
                        {initialsFrom(displayName)}
                      </div>
                      <div>
                        <div className="text-[13px] font-semibold text-[var(--text)]">
                          {displayName}
                        </div>
                        <div className="font-mono text-[11px] text-[var(--text-3)]">
                          {handle} · {new Date(evt.created_at).toLocaleString()}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <span className="rounded-[4px] border border-[var(--border)] bg-[var(--canvas)] px-2 py-0.5 text-[11px] font-medium text-[var(--text-2)]">
                        {PLATFORM_LABELS[p.platform]}
                      </span>
                      <span
                        className={cn(
                          "font-mono text-[11px] tabular-nums",
                          charCount <= limit ? "text-[var(--text-3)]" : "text-[var(--danger-text)]",
                        )}
                      >
                        {charCount}/{limit}
                      </span>
                    </div>
                  </div>

                  {/* EN Post Body */}
                  <div className="space-y-2 rounded-[6px] border border-[var(--border)] bg-[var(--canvas)] p-3.5">
                    <p
                      dir="ltr"
                      className="whitespace-pre-wrap break-words text-[13px] leading-relaxed text-[var(--text)]"
                    >
                      {p.text}
                    </p>
                  </div>

                  {/* Paired AR-EG Variant when present */}
                  {p.ar_text ? (
                    <div className="space-y-1.5 rounded-[6px] border border-[var(--border)] bg-[var(--canvas)] p-3.5">
                      <div className="flex items-center justify-between text-[11px] text-[var(--text-3)]">
                        <span>{t.pkg.arabicCol}</span>
                        <span
                          className={cn(
                            "font-mono tabular-nums",
                            arCharCount <= limit ? "text-[var(--text-3)]" : "text-[var(--danger-text)]",
                          )}
                        >
                          {arCharCount}/{limit}
                        </span>
                      </div>
                      <p
                        dir="rtl"
                        className="whitespace-pre-wrap break-words text-right font-[var(--font-arabic)] text-[13px] leading-relaxed text-[var(--text)]"
                      >
                        {p.ar_text}
                      </p>
                    </div>
                  ) : null}

                  {/* Safe Image or Flat Generated Score Card */}
                  {isSafeDisplayImage(p.image_url) ? (
                    <div className="overflow-hidden rounded-[6px] border border-[var(--border)] bg-[var(--canvas)]">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={p.image_url}
                        alt={`${p.external_id} graphic`}
                        className="h-44 w-full object-cover"
                      />
                    </div>
                  ) : p.matchup || p.score_line ? (
                    <div className="flex items-center justify-between rounded-[6px] border border-[var(--border)] bg-[var(--elevated)] px-4 py-3">
                      <div className="space-y-0.5">
                        <div className="font-mono text-[10px] uppercase tracking-wider text-[var(--text-3)]">
                          {p.external_id}
                        </div>
                        <div className="text-[13px] font-semibold text-[var(--text)]">
                          {p.matchup || p.external_id}
                        </div>
                      </div>
                      {p.score_line ? (
                        <div className="rounded-[4px] border border-[var(--border-strong)] bg-[var(--canvas)] px-2.5 py-1 font-mono text-[12px] font-semibold tabular-nums text-[var(--text)]">
                          {p.score_line}
                        </div>
                      ) : null}
                    </div>
                  ) : null}
                </div>

                {/* Governance & Provenance Footer */}
                <div className="space-y-2.5 border-t border-[var(--border)] pt-3 text-[11.5px]">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-[var(--text-2)]">
                    <span className="inline-flex items-center gap-1.5">
                      <CheckCircle2 className="h-3.5 w-3.5 text-[var(--success)]" />
                      <span>
                        {t.social.approvedBy}: <strong className="text-[var(--text)]">{p.approved_by}</strong>
                      </span>
                    </span>
                    <Link
                      href={`/approvals?package=${encodeURIComponent(p.package_id)}`}
                      className="font-medium text-[var(--accent)] hover:underline"
                    >
                      {t.social.viewApproval}
                    </Link>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center gap-1.5 rounded-[4px] border border-[var(--border)] bg-[var(--canvas)] px-2 py-0.5 font-medium text-[var(--text-2)]">
                      {isSim ? (
                        t.social.simulatedChip
                      ) : (
                        <>
                          <span>
                            {t.social.liveChip} {PLATFORM_LABELS[p.platform]} ({p.post_id})
                          </span>
                          {p.post_url ? (
                            <a
                              href={p.post_url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center text-[var(--accent)] hover:underline"
                            >
                              <ExternalLink className="h-3 w-3" />
                            </a>
                          ) : null}
                        </>
                      )}
                    </span>

                    <span className="inline-flex items-center gap-1 rounded-[4px] border border-[var(--border)] bg-[var(--canvas)] px-2 py-0.5 text-[11px] text-[var(--text-3)]">
                      <ShieldCheck className="h-3 w-3 text-[var(--success)]" />
                      <span>{t.social.triggerVerified}</span>
                    </span>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
