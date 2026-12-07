"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  Bot,
  Check,
  Loader2,
  MessageSquare,
  Play,
  Send,
  ShieldCheck,
  UserCheck,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { useI18n } from "@/lib/i18n/context";
import { useAuth } from "@/lib/auth/context";
import { isSupabaseBrowserConfigured } from "@/lib/supabase/client";
import { emitStudioRefresh, useRealtimeFeed } from "@/hooks/use-realtime-feed";
import {
  appendClientOutboxEvent,
  listClientOutboxEvents,
  listClientPackagesHydrated,
  recordClientDemoApproval,
  undoClientDemoApproval,
  updateOnboardingState,
} from "@/lib/data/demo-persistence";
import { Button } from "@/components/ui/button";
import { Input, Textarea } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { PageHeader } from "@/components/studio/page-header";
import { EmptyState } from "@/components/studio/empty-state";
import { ErrorState } from "@/components/studio/error-state";
import { StatusBadge } from "@/components/status-badge";
import { FuseButton } from "@/components/react-bits/fuse-button";
import { HoldButton } from "@/components/react-bits/hold-button";
import type {
  ApprovalDecision,
  ApprovalRecord,
  HydratedPackage,
  PackageStatus,
  Platform,
} from "@/lib/supabase/types";
import type {
  OutboxEventRecord,
  OutboxVariantPreview,
  SlackMessagePayload,
  SlackThreadReplyPayload,
  SlackUpdatePayload,
} from "@/lib/outbox/types";

const CHANNELS = ["#media-desk", "#sponsor-alerts"] as const;
const CHAT_TIMEOUT_MS = 90_000;

interface LocalPromptBubble {
  id: string;
  thread_id: string;
  channel: string;
  text: string;
  created_at: string;
}

function VariantTabs({
  variants,
  enLabel,
  arLabel,
  emptyLabel,
}: {
  variants: OutboxVariantPreview[];
  enLabel: string;
  arLabel: string;
  emptyLabel: string;
}) {
  const platforms: Platform[] = ["x", "instagram", "linkedin"];
  const available = platforms.filter((pf) => variants.some((v) => v.platform === pf));
  const defaultTab = available[0] ?? "x";

  if (variants.length === 0) return null;

  return (
    <Tabs defaultValue={defaultTab} className="w-full">
      <TabsList>
        {platforms.map((pf) => (
          <TabsTrigger key={pf} value={pf} className="capitalize">
            {pf === "x" ? "X" : pf}
          </TabsTrigger>
        ))}
      </TabsList>

      {platforms.map((pf) => {
        const enVar = variants.find((v) => v.platform === pf && v.language === "en");
        const arVar = variants.find(
          (v) => v.platform === pf && (v.language === "ar-eg" || v.language === "ar"),
        );
        return (
          <TabsContent key={pf} value={pf}>
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
              <div className="space-y-1.5 rounded-[6px] border border-[var(--border)] bg-[var(--canvas)] p-3">
                <div className="text-[11px] font-medium text-[var(--text-3)]">{enLabel}</div>
                <p dir="ltr" className="whitespace-pre-wrap break-words text-[12.5px] leading-relaxed text-[var(--text)]">
                  {enVar?.body ?? emptyLabel}
                </p>
              </div>
              <div className="space-y-1.5 rounded-[6px] border border-[var(--border)] bg-[var(--canvas)] p-3">
                <div className="text-[11px] font-medium text-[var(--text-3)]">{arLabel}</div>
                <p
                  dir="rtl"
                  className="whitespace-pre-wrap break-words text-right font-[var(--font-arabic)] text-[12.5px] leading-relaxed text-[var(--text)]"
                >
                  {arVar?.body ?? emptyLabel}
                </p>
              </div>
            </div>
          </TabsContent>
        );
      })}
    </Tabs>
  );
}

export default function TeamChatPage() {
  const { t } = useI18n();
  const { user, signInDemo } = useAuth();

  const [activeChannel, setActiveChannel] = useState<string>("#media-desk");
  const [events, setEvents] = useState<OutboxEventRecord[]>([]);
  const [packages, setPackages] = useState<HydratedPackage[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [submittingPkgId, setSubmittingPkgId] = useState<string | null>(null);
  const [undoActivePkgId, setUndoActivePkgId] = useState<string | null>(null);
  const lastApprovalRef = useRef<{
    approvalId: string;
    packageId: string;
    previousStatus: PackageStatus;
  } | null>(null);

  const [feedbackModal, setFeedbackModal] = useState<{
    open: boolean;
    decision: "changes_requested" | "rejected";
    packageId: string;
  }>({ open: false, decision: "changes_requested", packageId: "" });
  const [feedbackText, setFeedbackText] = useState("");

  // Media Desk thread composer state
  const [promptInput, setPromptInput] = useState("");
  const [localPrompts, setLocalPrompts] = useState<LocalPromptBubble[]>([]);
  const [waitingThreadId, setWaitingThreadId] = useState<string | null>(null);
  const [chatTimeoutError, setChatTimeoutError] = useState<string | null>(null);
  const timeoutTimerRef = useRef<number | null>(null);

  const loadData = useCallback(async () => {
    try {
      if (!isSupabaseBrowserConfigured()) {
        setEvents(listClientOutboxEvents());
        setPackages(listClientPackagesHydrated());
        setErrorMsg(null);
        setLoading(false);
        return;
      }

      const [outboxRes, appRes] = await Promise.all([
        fetch("/api/outbox", { cache: "no-store" }),
        fetch("/api/approvals", { cache: "no-store" }),
      ]);
      if (!outboxRes.ok) throw new Error("Failed to load team chat events");
      const outboxJson = (await outboxRes.json()) as { events?: OutboxEventRecord[] };
      const appJson = appRes.ok
        ? ((await appRes.json()) as { items?: HydratedPackage[] })
        : { items: [] };

      setEvents(outboxJson.events ?? []);
      setPackages(appJson.items ?? []);
      setErrorMsg(null);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Failed to load team chat");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  useRealtimeFeed(loadData);

  // Fallback 3s polling so incoming n8n events appear promptly even without Realtime
  useEffect(() => {
    const id = window.setInterval(() => {
      void loadData();
    }, 3000);
    return () => window.clearInterval(id);
  }, [loadData]);

  // Clear typing indicator if a reply arrives for waitingThreadId
  useEffect(() => {
    if (!waitingThreadId) return;
    const arrived = events.some(
      (e) => e.type === "slack.thread_reply" && e.thread_id === waitingThreadId,
    );
    if (arrived) {
      setWaitingThreadId(null);
      setChatTimeoutError(null);
      if (timeoutTimerRef.current !== null) {
        window.clearTimeout(timeoutTimerRef.current);
        timeoutTimerRef.current = null;
      }
    }
  }, [events, waitingThreadId]);

  useEffect(() => {
    return () => {
      if (timeoutTimerRef.current !== null) {
        window.clearTimeout(timeoutTimerRef.current);
      }
    };
  }, []);

  const packagesById = useMemo(() => {
    const map = new Map<string, HydratedPackage>();
    for (const item of packages) {
      map.set(item.pkg.id, item);
    }
    return map;
  }, [packages]);

  // Index latest slack.update by package_id
  const updatesByPackageId = useMemo(() => {
    const map = new Map<string, OutboxEventRecord<SlackUpdatePayload>>();
    for (const evt of events) {
      if (evt.type === "slack.update" && evt.package_id) {
        map.set(evt.package_id, evt as OutboxEventRecord<SlackUpdatePayload>);
      }
    }
    return map;
  }, [events]);

  const channelCounts = useMemo(() => {
    const counts: Record<string, number> = {
      "#media-desk": 0,
      "#sponsor-alerts": 0,
    };
    for (const evt of events) {
      if (evt.type === "slack.message" || evt.type === "slack.thread_reply") {
        const ch = evt.channel || "#media-desk";
        counts[ch] = (counts[ch] ?? 0) + 1;
      }
    }
    return counts;
  }, [events]);

  const channelMessages = useMemo(() => {
    return events.filter(
      (e) =>
        (e.type === "slack.message" || e.type === "slack.thread_reply") &&
        (e.channel || "#media-desk") === activeChannel,
    );
  }, [events, activeChannel]);

  const slackCards = useMemo(() => {
    return channelMessages.filter(
      (e): e is OutboxEventRecord<SlackMessagePayload> => e.type === "slack.message",
    );
  }, [channelMessages]);

  const cardPackageIds = useMemo(() => {
    return new Set(slackCards.map((c) => c.package_id).filter(Boolean) as string[]);
  }, [slackCards]);

  const threadRepliesByThreadId = useMemo(() => {
    const map = new Map<string, Array<OutboxEventRecord<SlackThreadReplyPayload>>>();
    for (const e of channelMessages) {
      if (e.type !== "slack.thread_reply") continue;
      const tid = e.thread_id || "desk";
      const arr = map.get(tid) ?? [];
      arr.push(e as OutboxEventRecord<SlackThreadReplyPayload>);
      map.set(tid, arr);
    }
    return map;
  }, [channelMessages]);

  const standaloneReplies = useMemo(() => {
    return channelMessages.filter(
      (e): e is OutboxEventRecord<SlackThreadReplyPayload> =>
        e.type === "slack.thread_reply" &&
        (!e.thread_id || !cardPackageIds.has(e.thread_id)),
    );
  }, [channelMessages, cardPackageIds]);

  const submitDecision = async (
    packageId: string,
    decision: ApprovalDecision,
    comment = "",
  ) => {
    if (!user) {
      toast.error(t.approvals.signInRequired);
      return;
    }
    if (
      (decision === "changes_requested" || decision === "rejected") &&
      comment.trim().length < 3
    ) {
      toast.error(t.approvals.commentRequired);
      return;
    }

    const prevPkg = packagesById.get(packageId);
    const prevStatus: PackageStatus = prevPkg?.pkg.status ?? "in_review";

    setSubmittingPkgId(packageId);
    try {
      const res = await fetch("/api/approvals", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          packageId,
          reviewerId: user.mode === "supabase" ? user.id : null,
          reviewerName: user.name,
          decision,
          comment: comment.trim(),
        }),
      });
      const json = (await res.json()) as {
        approval?: ApprovalRecord;
        outboxEvent?: OutboxEventRecord;
        error?: string;
      };

      if (res.status === 409) {
        setUndoActivePkgId(null);
        toast.info(json.error || t.chat.alreadyDecided);
        await loadData();
        return;
      }

      if (!res.ok) {
        throw new Error(json.error || "Decision failed");
      }

      const savedApproval: ApprovalRecord = json.approval ?? {
        id: `app-${Date.now()}`,
        package_id: packageId,
        reviewer_id: user.id,
        reviewer_name: user.name,
        decision,
        comment: comment.trim(),
        decided_at: new Date().toISOString(),
      };

      if (!isSupabaseBrowserConfigured()) {
        recordClientDemoApproval({
          approval: savedApproval,
          packageId,
          decision,
          reviewerName: user.name,
          comment: comment.trim(),
        });
      }

      if (decision === "approved") {
        updateOnboardingState({ approved: true });
      }

      lastApprovalRef.current = {
        approvalId: savedApproval.id,
        packageId,
        previousStatus: prevStatus,
      };
      setFeedbackModal({ open: false, decision: "changes_requested", packageId: "" });
      setFeedbackText("");
      emitStudioRefresh(`chat_approval_${decision}`);
      await loadData();
      toast.success(`${decision.replace("_", " ")} · ${user.name}`);
    } catch (err) {
      setUndoActivePkgId(null);
      toast.error(err instanceof Error ? err.message : "Failed to submit decision");
    } finally {
      setSubmittingPkgId(null);
    }
  };

  const handleUndo = async (
    approvalId: string,
    packageId: string,
    previousStatus: PackageStatus,
  ) => {
    try {
      if (!isSupabaseBrowserConfigured()) {
        undoClientDemoApproval({ approvalId, packageId, previousStatus });
      }
      await fetch(
        `/api/approvals?id=${encodeURIComponent(approvalId)}&packageId=${encodeURIComponent(
          packageId,
        )}&previousStatus=${encodeURIComponent(previousStatus)}`,
        { method: "DELETE" },
      );
      setUndoActivePkgId(null);
      emitStudioRefresh("chat_approval_reverted");
      await loadData();
      toast.info("Decision undone");
    } catch {
      toast.error("Failed to undo decision");
    }
  };

  const handleSendChat = async (e: React.FormEvent) => {
    e.preventDefault();
    const text = promptInput.trim();
    if (!text || waitingThreadId) return;

    const threadId = `desk-${Date.now()}`;
    const promptItem: LocalPromptBubble = {
      id: `prompt-${Date.now()}`,
      thread_id: threadId,
      channel: activeChannel,
      text,
      created_at: new Date().toISOString(),
    };

    const history = [
      ...localPrompts.slice(-4).map((p) => ({ role: "user" as const, text: p.text })),
      ...standaloneReplies.slice(-4).map((r) => ({ role: "bot" as const, text: r.payload.text })),
    ];

    setLocalPrompts((prev) => [...prev, promptItem]);
    setPromptInput("");
    setChatTimeoutError(null);
    setWaitingThreadId(threadId);

    if (timeoutTimerRef.current !== null) {
      window.clearTimeout(timeoutTimerRef.current);
    }
    timeoutTimerRef.current = window.setTimeout(() => {
      setWaitingThreadId((curr) => {
        if (curr === threadId) {
          setChatTimeoutError(t.chat.timeoutError);
          return null;
        }
        return curr;
      });
    }, CHAT_TIMEOUT_MS);

    try {
      const res = await fetch("/api/media-desk/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          thread_id: threadId,
          channel: activeChannel,
          text,
          history,
        }),
      });
      const json = (await res.json()) as {
        ok?: boolean;
        mode?: "live" | "fallback";
        replyEvent?: OutboxEventRecord<SlackThreadReplyPayload>;
        error?: string;
      };
      if (!res.ok) {
        throw new Error(json.error || "Failed to send message to Media Desk");
      }

      if (json.replyEvent) {
        if (!isSupabaseBrowserConfigured()) {
          appendClientOutboxEvent(json.replyEvent);
        }
        setWaitingThreadId(null);
        if (timeoutTimerRef.current !== null) {
          window.clearTimeout(timeoutTimerRef.current);
          timeoutTimerRef.current = null;
        }
        emitStudioRefresh("media_desk_reply");
        await loadData();
      }
    } catch (err) {
      setWaitingThreadId(null);
      if (timeoutTimerRef.current !== null) {
        window.clearTimeout(timeoutTimerRef.current);
        timeoutTimerRef.current = null;
      }
      const msg = err instanceof Error ? err.message : "Failed to reach Media Desk";
      setChatTimeoutError(msg);
      toast.error(msg);
    }
  };

  const renderDecisionFooter = (packageId: string, cardSimulated: boolean) => {
    const pkgRecord = packagesById.get(packageId);
    const liveStatus = pkgRecord?.pkg.status;
    const latestUpdate = updatesByPackageId.get(packageId);
    const latestApproval = pkgRecord?.approvals[0];
    const inUndoWindow = undoActivePkgId === packageId;

    const hasDecidedStatus =
      liveStatus === "approved" ||
      liveStatus === "published" ||
      liveStatus === "rejected";

    const decidedFromUpdate =
      Boolean(latestUpdate) && liveStatus !== "in_review";

    if ((hasDecidedStatus || decidedFromUpdate) && !inUndoWindow) {
      const decision =
        latestUpdate?.payload.decision ??
        latestApproval?.decision ??
        liveStatus ??
        "approved";
      const reviewer =
        latestUpdate?.payload.reviewer_name ??
        latestApproval?.reviewer_name ??
        "Reviewer";
      const comment =
        latestUpdate?.payload.comment || latestApproval?.comment || "";
      const when = new Date(
        latestUpdate?.created_at ??
          latestApproval?.decided_at ??
          pkgRecord?.pkg.created_at ??
          Date.now(),
      ).toLocaleString();

      const verb =
        decision === "approved" || decision === "published"
          ? t.chat.approvedBy
          : decision === "rejected"
            ? t.chat.rejectedBy
            : t.chat.changesBy;

      return (
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border)] pt-3 text-[12px]">
          <div className="space-y-0.5">
            <div className="flex items-center gap-2 font-medium text-[var(--text)]">
              <StatusBadge status={liveStatus ?? decision} />
              <span>
                {verb} {reviewer} · {when}
              </span>
            </div>
            {comment ? (
              <p className="text-[12px] text-[var(--text-2)]">{comment}</p>
            ) : null}
          </div>
          <Link
            href={`/approvals?package=${encodeURIComponent(packageId)}`}
            className="text-[12px] font-medium text-[var(--text-2)] hover:text-[var(--text)] hover:underline"
          >
            {t.chat.openPackage}
          </Link>
        </div>
      );
    }

    return (
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border)] pt-3">
        {!user ? (
          <div className="flex flex-wrap items-center gap-2 text-[12px] text-[var(--text-3)]">
            <span>{t.approvals.signInRequired}</span>
            <Button size="sm" variant="secondary" onClick={() => signInDemo()}>
              <UserCheck className="h-3.5 w-3.5" />
              <span>{t.approvals.signInDemoBtn}</span>
            </Button>
          </div>
        ) : (
          <div className="text-[12px] text-[var(--text-3)]">
            {t.approvals.reviewerName}: <span className="text-[var(--text)]">{user.name}</span>
            {cardSimulated ? "" : ` · ${t.chat.liveBadge}`}
          </div>
        )}

        <div className="flex flex-wrap items-center gap-2">
          {!inUndoWindow ? (
            <>
              <HoldButton
                variant="destructive"
                className="h-8 px-3 text-xs"
                holdTime={700}
                holdingLabel="Hold..."
                disabled={!user || submittingPkgId === packageId}
                icon={<X className="h-3.5 w-3.5" />}
                onHold={() => {
                  setFeedbackText("");
                  setFeedbackModal({
                    open: true,
                    decision: "rejected",
                    packageId,
                  });
                }}
              >
                {t.approvals.reject}
              </HoldButton>

              <Button
                variant="secondary"
                size="sm"
                disabled={!user || submittingPkgId === packageId}
                onClick={() => {
                  setFeedbackText("");
                  setFeedbackModal({
                    open: true,
                    decision: "changes_requested",
                    packageId,
                  });
                }}
              >
                <span>{t.approvals.requestChanges}</span>
              </Button>
            </>
          ) : null}

          <FuseButton
            key={`chat-fuse-${packageId}`}
            label={t.approvals.approve}
            undoLabel={t.approvals.undo}
            icon={<Check className="h-3.5 w-3.5" />}
            undoWindow={10000}
            disabled={!user || submittingPkgId === packageId}
            onCommit={async () => {
              setUndoActivePkgId(packageId);
              await submitDecision(packageId, "approved");
            }}
            onUndo={async () => {
              const last = lastApprovalRef.current;
              if (last && last.packageId === packageId) {
                await handleUndo(last.approvalId, last.packageId, last.previousStatus);
              } else {
                setUndoActivePkgId(null);
              }
            }}
            onExpire={() => setUndoActivePkgId(null)}
          />
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title={t.chat.title}
        subtitle={t.chat.subtitle}
        actions={
          <Button asChild size="sm">
            <Link href="/run-demo">
              <Play className="h-3.5 w-3.5" />
              <span>{t.common.runDemoMatch}</span>
            </Link>
          </Button>
        }
      />

      {errorMsg ? (
        <ErrorState message={errorMsg} onRetry={() => void loadData()} retryLabel={t.common.retry} />
      ) : null}

      <div className="grid grid-cols-1 overflow-hidden rounded-[8px] border border-[var(--border)] bg-[var(--panel)] lg:grid-cols-12">
        {/* Left Channel Sidebar */}
        <aside className="border-b border-[var(--border)] bg-[var(--canvas)] p-3.5 lg:col-span-3 lg:border-b-0 lg:border-e">
          <div className="mb-2.5 px-2 text-[11px] font-semibold uppercase tracking-wider text-[var(--text-3)]">
            {t.chat.channels}
          </div>
          <nav aria-label={t.chat.channels} className="space-y-1">
            {CHANNELS.map((ch) => {
              const active = activeChannel === ch;
              const count = channelCounts[ch] ?? 0;
              return (
                <button
                  key={ch}
                  type="button"
                  onClick={() => setActiveChannel(ch)}
                  className={cn(
                    "flex w-full cursor-pointer items-center justify-between rounded-[6px] px-2.5 py-2 text-[13px] font-medium transition-colors",
                    active
                      ? "bg-[var(--hover)] text-[var(--text)] border border-[var(--border-strong)]"
                      : "text-[var(--text-2)] hover:bg-[var(--hover)] hover:text-[var(--text)] border border-transparent",
                  )}
                >
                  <span className="truncate font-mono text-[12.5px]">{ch}</span>
                  {count > 0 ? (
                    <span className="rounded-[4px] border border-[var(--border)] bg-[var(--panel)] px-1.5 py-0.5 font-mono text-[10px] tabular-nums text-[var(--text-3)]">
                      {count}
                    </span>
                  ) : null}
                </button>
              );
            })}
          </nav>
        </aside>

        {/* Main Message Feed + Composer */}
        <section className="flex min-w-0 flex-col lg:col-span-9">
          <div className="flex items-center justify-between border-b border-[var(--border)] px-5 py-3">
            <div className="flex items-center gap-2">
              <MessageSquare className="h-4 w-4 text-[var(--text-2)]" />
              <span className="font-mono text-[13px] font-semibold text-[var(--text)]">
                {activeChannel}
              </span>
            </div>
            <span className="text-[11px] text-[var(--text-3)]">
              {channelMessages.length} events
            </span>
          </div>

          <div className="flex-1 space-y-4 p-5">
            {loading ? (
              <div className="space-y-3">
                <Skeleton className="h-40 w-full" />
                <Skeleton className="h-40 w-full" />
              </div>
            ) : channelMessages.length === 0 &&
              localPrompts.filter((p) => p.channel === activeChannel).length === 0 ? (
              <EmptyState
                icon={<MessageSquare className="h-4 w-4" />}
                message={t.chat.empty}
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
              <>
                {slackCards.map((card) => {
                  const p = card.payload;
                  const replies = threadRepliesByThreadId.get(card.thread_id || card.package_id || "") ?? [];
                  const pkgStatus =
                    packagesById.get(p.package_id)?.pkg.status ?? p.status;

                  return (
                    <article
                      key={card.id}
                      className="space-y-3 rounded-[8px] border border-[var(--border)] bg-[var(--panel)] p-4"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div className="flex items-center gap-2.5">
                          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[6px] border border-[var(--border)] bg-[var(--elevated)] text-[var(--text)]">
                            <Bot className="h-4 w-4" />
                          </div>
                          <div>
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="text-[13px] font-semibold text-[var(--text)]">
                                Media Desk Bot
                              </span>
                              <span className="font-mono text-[12px] text-[var(--text-2)]">
                                {p.external_id}
                              </span>
                              <span className="rounded-[4px] border border-[var(--border)] bg-[var(--canvas)] px-1.5 py-0.5 text-[10px] font-medium text-[var(--text-3)]">
                                {card.simulated || p.simulated
                                  ? t.chat.simulatedBadge
                                  : t.chat.liveBadge}
                              </span>
                            </div>
                            <div className="text-[11px] text-[var(--text-3)]">
                              {p.headline || p.sponsor} ·{" "}
                              {new Date(card.created_at).toLocaleTimeString()}
                            </div>
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                          <StatusBadge status={pkgStatus} />
                        </div>
                      </div>

                      {/* Metadata bar */}
                      <div className="grid grid-cols-2 gap-2 rounded-[6px] border border-[var(--border)] bg-[var(--canvas)] px-3 py-2 text-[12px] sm:grid-cols-3">
                        <div>
                          <span className="text-[var(--text-3)]">Sponsor: </span>
                          <span className="font-medium text-[var(--text)]">{p.sponsor}</span>
                        </div>
                        <div>
                          <span className="text-[var(--text-3)]">{t.chat.tone}: </span>
                          <span className="font-mono tabular-nums text-[var(--text)]">
                            {p.tone_score > 1 ? `${Math.round(p.tone_score)}%` : `${Math.round(p.tone_score * 100)}%`}
                          </span>
                        </div>
                        <div>
                          <span className="text-[var(--text-3)]">{t.chat.rewriteRounds}: </span>
                          <span className="font-mono tabular-nums text-[var(--text)]">
                            {p.rewrite_rounds}
                          </span>
                        </div>
                      </div>

                      {/* Warning block for changes_requested failures */}
                      {(pkgStatus === "changes_requested" || p.status === "changes_requested") &&
                      (p.failures.length > 0 || p.revision_comment) ? (
                        <div className="space-y-1 rounded-[6px] border border-[var(--warning)] bg-[var(--canvas)] p-3 text-[12px]">
                          <div className="flex items-center gap-1.5 font-medium text-[var(--warning-text)]">
                            <AlertTriangle className="h-3.5 w-3.5" />
                            <span>{t.chat.failuresTitle}</span>
                          </div>
                          {p.revision_comment ? (
                            <p className="text-[var(--text-2)]">{p.revision_comment}</p>
                          ) : null}
                          <ul className="list-inside list-disc space-y-0.5 text-[var(--text-2)]">
                            {p.failures.map((f, i) => (
                              <li key={i}>{f}</li>
                            ))}
                          </ul>
                        </div>
                      ) : null}

                      <VariantTabs
                        variants={p.variants}
                        enLabel={t.pkg.englishCol}
                        arLabel={t.pkg.arabicCol}
                        emptyLabel={t.common.empty}
                      />

                      {renderDecisionFooter(p.package_id, card.simulated || p.simulated)}

                      {/* Attached Thread Replies */}
                      {replies.length > 0 ? (
                        <div className="ms-4 space-y-2.5 border-s border-[var(--border-strong)] ps-4 pt-2">
                          {replies.map((reply) => (
                            <div
                              key={reply.id}
                              className="space-y-2 rounded-[6px] border border-[var(--border)] bg-[var(--canvas)] p-3"
                            >
                              <div className="flex items-center justify-between gap-2 text-[11px]">
                                <span className="font-semibold text-[var(--text)]">
                                  Media Desk ({reply.payload.source})
                                </span>
                                <span className="font-mono text-[var(--text-3)]">
                                  {new Date(reply.created_at).toLocaleTimeString()}
                                </span>
                              </div>
                              <p className="whitespace-pre-wrap break-words text-[12.5px] text-[var(--text-2)]">
                                {reply.payload.text}
                              </p>
                              {reply.payload.variants.length > 0 ? (
                                <VariantTabs
                                  variants={reply.payload.variants}
                                  enLabel={t.pkg.englishCol}
                                  arLabel={t.pkg.arabicCol}
                                  emptyLabel={t.common.empty}
                                />
                              ) : null}
                              {reply.payload.package_id
                                ? renderDecisionFooter(reply.payload.package_id, reply.simulated)
                                : null}
                            </div>
                          ))}
                        </div>
                      ) : null}
                    </article>
                  );
                })}

                {/* Composer & Standalone Thread Conversations */}
                {localPrompts
                  .filter((p) => p.channel === activeChannel)
                  .map((prompt) => {
                    const replies = threadRepliesByThreadId.get(prompt.thread_id) ?? [];
                    return (
                      <div key={prompt.id} className="space-y-2.5">
                        <div className="flex items-start gap-2.5 rounded-[8px] border border-[var(--border)] bg-[var(--canvas)] p-3.5">
                          <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-[6px] border border-[var(--border)] bg-[var(--panel)] font-mono text-[11px] font-semibold text-[var(--text)]">
                            {user ? user.name.slice(0, 2).toUpperCase() : "YOU"}
                          </div>
                          <div className="min-w-0 flex-1 space-y-1">
                            <div className="flex items-center justify-between gap-2 text-[11px]">
                              <span className="font-semibold text-[var(--text)]">
                                {user?.name ?? "Reviewer"}
                              </span>
                              <span className="font-mono text-[var(--text-3)]">
                                {new Date(prompt.created_at).toLocaleTimeString()}
                              </span>
                            </div>
                            <p className="whitespace-pre-wrap break-words text-[13px] text-[var(--text)]">
                              {prompt.text}
                            </p>
                          </div>
                        </div>

                        {replies.map((reply) => (
                          <div
                            key={reply.id}
                            className="ms-4 space-y-3 rounded-[8px] border border-[var(--border)] bg-[var(--panel)] p-4"
                          >
                            <div className="flex items-center justify-between gap-2 text-[12px]">
                              <div className="flex items-center gap-2">
                                <Bot className="h-4 w-4 text-[var(--accent)]" />
                                <span className="font-semibold text-[var(--text)]">
                                  Media Desk
                                </span>
                                <span className="rounded-[4px] border border-[var(--border)] bg-[var(--canvas)] px-1.5 py-0.5 text-[10px] text-[var(--text-3)]">
                                  {reply.simulated ? t.chat.simulatedBadge : t.chat.liveBadge}
                                </span>
                              </div>
                              <span className="font-mono text-[11px] text-[var(--text-3)]">
                                {new Date(reply.created_at).toLocaleTimeString()}
                              </span>
                            </div>
                            <p className="whitespace-pre-wrap break-words text-[13px] text-[var(--text)]">
                              {reply.payload.text}
                            </p>
                            {reply.payload.variants.length > 0 ? (
                              <VariantTabs
                                variants={reply.payload.variants}
                                enLabel={t.pkg.englishCol}
                                arLabel={t.pkg.arabicCol}
                                emptyLabel={t.common.empty}
                              />
                            ) : null}
                            {reply.payload.package_id
                              ? renderDecisionFooter(reply.payload.package_id, reply.simulated)
                              : null}
                          </div>
                        ))}
                      </div>
                    );
                  })}

                {/* Any persisted thread replies whose prompt wasn't in current session state */}
                {standaloneReplies
                  .filter(
                    (reply) =>
                      !localPrompts.some((p) => p.thread_id === reply.thread_id),
                  )
                  .map((reply) => (
                    <div
                      key={reply.id}
                      className="space-y-3 rounded-[8px] border border-[var(--border)] bg-[var(--panel)] p-4"
                    >
                      <div className="flex items-center justify-between gap-2 text-[12px]">
                        <div className="flex items-center gap-2">
                          <Bot className="h-4 w-4 text-[var(--accent)]" />
                          <span className="font-semibold text-[var(--text)]">
                            Media Desk ({reply.payload.source})
                          </span>
                          <span className="rounded-[4px] border border-[var(--border)] bg-[var(--canvas)] px-1.5 py-0.5 text-[10px] text-[var(--text-3)]">
                            {reply.simulated ? t.chat.simulatedBadge : t.chat.liveBadge}
                          </span>
                        </div>
                        <span className="font-mono text-[11px] text-[var(--text-3)]">
                          {new Date(reply.created_at).toLocaleTimeString()}
                        </span>
                      </div>
                      <p className="whitespace-pre-wrap break-words text-[13px] text-[var(--text)]">
                        {reply.payload.text}
                      </p>
                      {reply.payload.variants.length > 0 ? (
                        <VariantTabs
                          variants={reply.payload.variants}
                          enLabel={t.pkg.englishCol}
                          arLabel={t.pkg.arabicCol}
                          emptyLabel={t.common.empty}
                        />
                      ) : null}
                      {reply.payload.package_id
                        ? renderDecisionFooter(reply.payload.package_id, reply.simulated)
                        : null}
                    </div>
                  ))}
              </>
            )}

            {waitingThreadId ? (
              <div className="flex items-center gap-2 rounded-[6px] border border-[var(--border)] bg-[var(--canvas)] px-3.5 py-2.5 text-[12px] text-[var(--text-2)]">
                <Loader2 className="h-3.5 w-3.5 animate-spin text-[var(--accent)]" />
                <span>{t.chat.typing}</span>
              </div>
            ) : null}

            {chatTimeoutError ? (
              <div className="rounded-[6px] border border-[var(--danger)] bg-[var(--canvas)] px-3.5 py-2.5 text-[12px] text-[var(--danger-text)]">
                {chatTimeoutError}
              </div>
            ) : null}
          </div>

          {/* Media Desk Chat Composer */}
          <form
            onSubmit={(e) => void handleSendChat(e)}
            className="flex flex-wrap items-center gap-2 border-t border-[var(--border)] bg-[var(--canvas)] px-4 py-3"
          >
            <Input
              value={promptInput}
              onChange={(e) => setPromptInput(e.target.value)}
              placeholder={t.chat.composerPlaceholder}
              disabled={Boolean(waitingThreadId)}
              className="flex-1 bg-[var(--panel)]"
            />
            <Button
              type="submit"
              size="sm"
              disabled={!promptInput.trim() || Boolean(waitingThreadId)}
            >
              <Send className="h-3.5 w-3.5" />
              <span>{t.chat.send}</span>
            </Button>
          </form>
        </section>
      </div>

      {/* Mandatory Comment Dialog for Request Changes / Reject */}
      <Dialog
        open={feedbackModal.open}
        onOpenChange={(open) => setFeedbackModal((p) => ({ ...p, open }))}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {feedbackModal.decision === "rejected"
                ? t.approvals.reject
                : t.approvals.requestChanges}
            </DialogTitle>
            <DialogDescription>{t.approvals.commentRequired}</DialogDescription>
          </DialogHeader>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!feedbackModal.packageId) return;
              void submitDecision(
                feedbackModal.packageId,
                feedbackModal.decision,
                feedbackText,
              );
            }}
            className="mt-4 space-y-4"
          >
            <Textarea
              value={feedbackText}
              onChange={(e) => setFeedbackText(e.target.value)}
              placeholder={
                feedbackModal.decision === "rejected"
                  ? t.approvals.reasonPlaceholder
                  : t.approvals.commentPlaceholder
              }
              required
              minLength={3}
            />
            <div className="flex items-center justify-end gap-2">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() =>
                  setFeedbackModal((p) => ({ ...p, open: false }))
                }
              >
                {t.common.cancel}
              </Button>
              <Button
                type="submit"
                size="sm"
                variant={
                  feedbackModal.decision === "rejected"
                    ? "destructive"
                    : "default"
                }
                disabled={feedbackText.trim().length < 3 || Boolean(submittingPkgId)}
              >
                <ShieldCheck className="h-3.5 w-3.5" />
                <span>
                  {feedbackModal.decision === "rejected"
                    ? t.approvals.reject
                    : t.approvals.requestChanges}
                </span>
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
