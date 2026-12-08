"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Check, MessageSquare, Plus, RotateCcw, Send, X } from "lucide-react";
import { toast } from "sonner";
import { useI18n } from "@/lib/i18n/context";
import { useAuth } from "@/lib/auth/context";
import { isSupabaseBrowserConfigured } from "@/lib/supabase/client";
import { emitStudioRefresh, useRealtimeFeed } from "@/hooks/use-realtime-feed";
import {
  listClientOutboxEvents,
  listClientPackagesHydrated,
  recordClientDemoApproval,
  undoClientDemoApproval,
} from "@/lib/data/demo-persistence";
import type { PackageStatus } from "@/lib/supabase/types";
import type { AgentReplyPayload, OutboxEventRecord } from "@/lib/outbox/types";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input, Textarea } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { EmptyState } from "@/components/studio/empty-state";
import { ErrorState } from "@/components/studio/error-state";
import { PageHeader } from "@/components/studio/page-header";
import { FuseButton } from "@/components/react-bits/fuse-button";
import { HoldButton } from "@/components/react-bits/hold-button";

interface ChatUserMsg {
  id: string;
  role: "user";
  text: string;
  created_at: string;
}

const THREAD_STORAGE_KEY = "matchday-studio-media-desk-thread";

export default function MediaDeskPage() {
  const { t, lang } = useI18n();
  const { user, signInDemo } = useAuth();
  const tr = (en: string, ar: string) => (lang === "ar" ? ar : en);

  const [threadId, setThreadId] = useState<string>("media-desk-default");
  const [userMessages, setUserMessages] = useState<ChatUserMsg[]>([]);
  const [agentReplies, setAgentReplies] = useState<OutboxEventRecord<AgentReplyPayload>[]>([]);
  const [decidedPackages, setDecidedPackages] = useState<Record<string, PackageStatus>>({});
  const [undoPkgId, setUndoPkgId] = useState<string | null>(null);
  const [lastLocalUndo, setLastLocalUndo] = useState<{ approvalId: string; previousStatus: PackageStatus } | null>(null);

  const [input, setInput] = useState("");
  const [waitingReply, setWaitingReply] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const timeoutRef = useRef<number | null>(null);

  const [modalState, setModalState] = useState<{
    packageId: string;
    action: "changes_requested" | "rejected";
  } | null>(null);
  const [modalComment, setModalComment] = useState("");
  const [actionBusy, setActionBusy] = useState(false);

  useEffect(() => {
    try {
      const saved = window.sessionStorage.getItem(THREAD_STORAGE_KEY);
      if (saved) setThreadId(saved);
    } catch {
      // ignore
    }
  }, []);

  const loadReplies = useCallback(async () => {
    try {
      if (!isSupabaseBrowserConfigured()) {
        const res = listClientOutboxEvents({ type: "agent.reply", thread_id: threadId });
        const items = res as OutboxEventRecord<AgentReplyPayload>[];
        setAgentReplies(items);
        const pkgs = listClientPackagesHydrated();
        const statusMap: Record<string, PackageStatus> = {};
        for (const p of pkgs) statusMap[p.pkg.id] = p.pkg.status;
        setDecidedPackages(statusMap);
        return;
      }

      const [oRes, pRes] = await Promise.all([
        fetch(`/api/outbox?type=agent.reply&thread_id=${encodeURIComponent(threadId)}`, {
          cache: "no-store",
        }),
        fetch("/api/packages", { cache: "no-store" }),
      ]);
      if (oRes.ok) {
        const oJson = await oRes.json();
        setAgentReplies(oJson.items ?? []);
      }
      if (pRes.ok) {
        const pJson = await pRes.json();
        const statusMap: Record<string, PackageStatus> = {};
        for (const p of (pJson.items ?? []) as Array<{ pkg: { id: string; status: PackageStatus } }>) {
          statusMap[p.pkg.id] = p.pkg.status;
        }
        setDecidedPackages(statusMap);
      }
    } catch {
      // ignore poll errors
    }
  }, [threadId]);

  useEffect(() => {
    void loadReplies();
  }, [loadReplies]);

  useRealtimeFeed(loadReplies);

  useEffect(() => {
    const id = window.setInterval(() => {
      void loadReplies();
    }, 3000);
    return () => window.clearInterval(id);
  }, [loadReplies]);

  useEffect(() => {
    if (waitingReply && agentReplies.length > 0) {
      const latestReply = agentReplies[agentReplies.length - 1];
      const latestUser = userMessages[userMessages.length - 1];
      if (!latestUser || latestReply.created_at >= latestUser.created_at) {
        setWaitingReply(false);
        if (timeoutRef.current) {
          window.clearTimeout(timeoutRef.current);
          timeoutRef.current = null;
        }
      }
    }
  }, [agentReplies, userMessages, waitingReply]);

  const handleNewThread = () => {
    const next = `media-desk-${Date.now()}`;
    setThreadId(next);
    setUserMessages([]);
    setAgentReplies([]);
    setWaitingReply(false);
    setErrorMsg(null);
    try {
      window.sessionStorage.setItem(THREAD_STORAGE_KEY, next);
    } catch {
      // ignore
    }
  };

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    const text = input.trim();
    if (!text) return;

    setErrorMsg(null);
    const optimistic: ChatUserMsg = {
      id: `user-${Date.now()}`,
      role: "user",
      text,
      created_at: new Date().toISOString(),
    };
    setUserMessages((prev) => [...prev, optimistic]);
    setInput("");
    setWaitingReply(true);

    if (timeoutRef.current) window.clearTimeout(timeoutRef.current);
    timeoutRef.current = window.setTimeout(() => {
      setWaitingReply(false);
      setErrorMsg(t.mediaDesk.timeoutError);
    }, 90_000);

    try {
      const history = [
        ...userMessages.map((m) => ({ role: "user" as const, text: m.text })),
        ...agentReplies.map((r) => ({ role: "bot" as const, text: r.payload.text })),
      ].slice(-20);

      const res = await fetch("/api/media-desk/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ thread_id: threadId, text, history }),
      });
      if (!res.ok) {
        const json = await res.json().catch(() => ({}));
        throw new Error(json.error || "Failed to send message");
      }
    } catch (err) {
      if (timeoutRef.current) window.clearTimeout(timeoutRef.current);
      setWaitingReply(false);
      const msg = err instanceof Error ? err.message : "Failed to reach Media Desk";
      setErrorMsg(msg);
      toast.error(msg);
    }
  };

  const handleApprove = async (packageId: string) => {
    if (!user) {
      toast.error(t.approvals.signInRequired);
      return;
    }
    setActionBusy(true);
    try {
      if (!isSupabaseBrowserConfigured()) {
        const approvalId = `app-${Date.now()}`;
        const previousStatus = decidedPackages[packageId] ?? "in_review";
        recordClientDemoApproval({
          approval: {
            id: approvalId,
            package_id: packageId,
            reviewer_id: user.id,
            reviewer_name: user.name,
            decision: "approved",
            comment: "Approved from Media Desk",
            decided_at: new Date().toISOString(),
          },
          packageId,
          decision: "approved",
          reviewerName: user.name,
          comment: "Approved from Media Desk",
        });
        setLastLocalUndo({ approvalId, previousStatus });
      } else {
        const res = await fetch("/api/approvals", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            package_id: packageId,
            decision: "approved",
            reviewer_name: user.name,
            comment: "Approved from Media Desk",
          }),
        });
        const json = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(json.error || "Approval failed");
      }
      setUndoPkgId(packageId);
      setDecidedPackages((prev) => ({ ...prev, [packageId]: "approved" }));
      emitStudioRefresh("approval_changed");
      toast.success(tr("Moment approved", "تم اعتماد اللحظة"));
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to approve");
    } finally {
      setActionBusy(false);
    }
  };

  const handleUndo = async (packageId: string) => {
    if (!user) return;
    try {
      if (!isSupabaseBrowserConfigured()) {
        if (lastLocalUndo) {
          undoClientDemoApproval({
            approvalId: lastLocalUndo.approvalId,
            packageId,
            previousStatus: lastLocalUndo.previousStatus,
          });
          setLastLocalUndo(null);
        }
      } else {
        await fetch("/api/approvals", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ package_id: packageId, reviewer_name: user.name }),
        });
      }
      setUndoPkgId(null);
      setDecidedPackages((prev) => ({ ...prev, [packageId]: "in_review" }));
      emitStudioRefresh("approval_undone");
    } catch {
      toast.error("Failed to undo");
    }
  };

  const submitModalDecision = async () => {
    if (!modalState || !user) return;
    if (modalComment.trim().length < 3) {
      toast.error(t.approvals.commentRequired);
      return;
    }
    setActionBusy(true);
    try {
      if (!isSupabaseBrowserConfigured()) {
        recordClientDemoApproval({
          approval: {
            id: `app-${Date.now()}`,
            package_id: modalState.packageId,
            reviewer_id: user.id,
            reviewer_name: user.name,
            decision: modalState.action,
            comment: modalComment.trim(),
            decided_at: new Date().toISOString(),
          },
          packageId: modalState.packageId,
          decision: modalState.action,
          reviewerName: user.name,
          comment: modalComment.trim(),
        });
      } else {
        const res = await fetch("/api/approvals", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            package_id: modalState.packageId,
            decision: modalState.action,
            reviewer_name: user.name,
            comment: modalComment.trim(),
          }),
        });
        const json = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(json.error || "Decision failed");
      }
      setDecidedPackages((prev) => ({ ...prev, [modalState.packageId]: modalState.action }));
      setModalState(null);
      setModalComment("");
      emitStudioRefresh("approval_changed");
      toast.success(tr("Decision saved", "تم حفظ القرار"));
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to save decision");
    } finally {
      setActionBusy(false);
    }
  };

  const mergedTimeline = [
    ...userMessages.map((u) => ({ kind: "user" as const, id: u.id, at: u.created_at, user: u })),
    ...agentReplies.map((r) => ({ kind: "agent" as const, id: r.id, at: r.created_at, reply: r })),
  ].sort((a, b) => a.at.localeCompare(b.at));

  return (
    <div className="space-y-6">
      <PageHeader
        title={t.mediaDesk.title}
        subtitle={t.mediaDesk.subtitle}
        actions={
          <div className="flex items-center gap-2">
            {!user && (
              <Button variant="secondary" size="sm" onClick={() => signInDemo()}>
                {t.approvals.signInDemoBtn}
              </Button>
            )}
            <Button variant="secondary" size="sm" onClick={handleNewThread}>
              <Plus className="h-3.5 w-3.5" />
              <span>{tr("New thread", "محادثة جديدة")}</span>
            </Button>
          </div>
        }
      />

      {errorMsg && <ErrorState message={errorMsg} />}

      <Card className="flex flex-col">
        <CardHeader className="border-b border-[var(--border)]">
          <div className="flex items-center justify-between gap-2">
            <CardTitle className="text-sm">{tr("Portal thread", "المحادثة")}</CardTitle>
            <span className="font-mono text-[11px] text-[var(--text-3)]">{threadId}</span>
          </div>
        </CardHeader>

        <CardContent className="space-y-4 p-5">
          {mergedTimeline.length === 0 ? (
            <EmptyState icon={<MessageSquare className="h-4 w-4" />} message={t.mediaDesk.empty} />
          ) : (
            <div className="space-y-4">
              {mergedTimeline.map((item) => {
                if (item.kind === "user") {
                  return (
                    <div key={item.id} className="flex justify-end">
                      <div className="max-w-xl rounded-lg border border-[var(--border-strong)] bg-[var(--elevated)] px-4 py-2.5 text-[13px] text-[var(--text)]">
                        <div>{item.user.text}</div>
                      </div>
                    </div>
                  );
                }

                const r = item.reply.payload;
                const pkgId = r.package_id;
                const pkgStatus = pkgId ? decidedPackages[pkgId] : undefined;
                const isLocked =
                  Boolean(pkgId) &&
                  (pkgStatus === "approved" || pkgStatus === "published") &&
                  undoPkgId !== pkgId;

                return (
                  <div key={item.id} className="flex justify-start">
                    <div className="w-full max-w-2xl space-y-3 rounded-lg border border-[var(--border)] bg-[var(--panel)] p-4">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <Badge variant="accent">Media Desk</Badge>
                          {r.external_id && <Badge variant="outline">{r.external_id}</Badge>}
                          {r.sponsor && <span className="text-xs text-[var(--text-2)]">{r.sponsor}</span>}
                        </div>
                        <span className="font-mono text-[11px] text-[var(--text-3)]">
                          {new Date(item.at).toLocaleTimeString()}
                        </span>
                      </div>

                      <p className="whitespace-pre-wrap text-[13px] leading-relaxed text-[var(--text)]">
                        {r.text}
                      </p>

                      {r.variants.length > 0 && (
                        <div className="space-y-2 border-t border-[var(--border)] pt-3">
                          {r.variants.map((v, idx) => (
                            <div
                              key={idx}
                              dir={v.language.startsWith("ar") ? "rtl" : "ltr"}
                              className="rounded-md border border-[var(--border)] bg-[var(--elevated)] p-3 text-xs"
                            >
                              <div className="mb-1 font-mono text-[10px] uppercase text-[var(--text-3)]">
                                {v.platform} · {v.language}
                              </div>
                              <div className="whitespace-pre-wrap text-[var(--text)]">{v.body}</div>
                            </div>
                          ))}
                        </div>
                      )}

                      {pkgId && (
                        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border)] pt-3">
                          {isLocked ? (
                            <span className="text-xs font-medium text-[var(--success-text)]">
                              {t.approvals.approvedLocked}
                            </span>
                          ) : (
                            <div className="flex flex-wrap items-center gap-2">
                              <FuseButton
                                label={t.approvals.approve}
                                undoLabel={t.approvals.undo}
                                icon={<Check className="h-3.5 w-3.5" />}
                                disabled={actionBusy}
                                onCommit={() => void handleApprove(pkgId)}
                                onUndo={() => void handleUndo(pkgId)}
                              />
                              <Button
                                size="sm"
                                variant="secondary"
                                disabled={actionBusy}
                                onClick={() => {
                                  if (!user) {
                                    toast.error(t.approvals.signInRequired);
                                    return;
                                  }
                                  setModalState({ packageId: pkgId, action: "changes_requested" });
                                }}
                              >
                                <RotateCcw className="h-3.5 w-3.5" />
                                <span>{t.approvals.requestChanges}</span>
                              </Button>
                              <HoldButton
                                variant="destructive"
                                icon={<X className="h-3.5 w-3.5" />}
                                disabled={actionBusy}
                                onHold={() => {
                                  if (!user) {
                                    toast.error(t.approvals.signInRequired);
                                    return;
                                  }
                                  setModalState({ packageId: pkgId, action: "rejected" });
                                }}
                              >
                                {t.approvals.reject}
                              </HoldButton>
                            </div>
                          )}

                          <Link
                            href={`/approvals`}
                            className="text-xs font-medium text-[var(--accent)] hover:underline"
                          >
                            {t.mediaDesk.openPackage}
                          </Link>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}

              {waitingReply && (
                <div className="flex items-center gap-2 text-xs text-[var(--text-2)]">
                  <span className="h-2 w-2 animate-pulse rounded-full bg-[var(--accent)]" />
                  <span>{t.mediaDesk.typing}</span>
                </div>
              )}
            </div>
          )}

          <form onSubmit={handleSend} className="flex gap-2 border-t border-[var(--border)] pt-4">
            <Input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={t.mediaDesk.composerPlaceholder}
              disabled={waitingReply}
            />
            <Button type="submit" disabled={waitingReply || !input.trim()}>
              <Send className="h-4 w-4" />
              <span>{t.mediaDesk.send}</span>
            </Button>
          </form>
        </CardContent>
      </Card>

      <Dialog open={Boolean(modalState)} onOpenChange={(open) => !open && setModalState(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {modalState?.action === "changes_requested"
                ? t.approvals.requestChanges
                : t.approvals.reject}
            </DialogTitle>
            <DialogDescription>{t.approvals.commentRequired}</DialogDescription>
          </DialogHeader>
          <Textarea
            value={modalComment}
            onChange={(e) => setModalComment(e.target.value)}
            placeholder={
              modalState?.action === "changes_requested"
                ? t.approvals.commentPlaceholder
                : t.approvals.reasonPlaceholder
            }
          />
          <div className="mt-4 flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setModalState(null)}>
              {t.common.cancel}
            </Button>
            <Button disabled={actionBusy} onClick={() => void submitModalDecision()}>
              {t.common.save}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
