"use client";

import "./media-desk-studio.css";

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
  const { user, isAuthorizedReviewer, signInDemo } = useAuth();
  const isLive = isSupabaseBrowserConfigured();
  const tr = (en: string, ar: string) => (lang === "ar" ? ar : en);

  const [threadId, setThreadId] = useState<string>("media-desk-default");
  const [userMessages, setUserMessages] = useState<ChatUserMsg[]>([]);
  const [agentReplies, setAgentReplies] = useState<OutboxEventRecord<AgentReplyPayload>[]>([]);
  const [decidedPackages, setDecidedPackages] = useState<Record<string, PackageStatus>>({});
  const [undoPkgId, setUndoPkgId] = useState<string | null>(null);
  // MEDIA DESK API CONTRACT V2

  const [lastLocalUndo, setLastLocalUndo] = useState<{
    approvalId: string;
    packageId: string;
    previousStatus: PackageStatus;
  } | null>(null);

  const decisionBusyRef = useRef(false);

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
    setUndoPkgId(null);
    setLastLocalUndo(null);
    setModalState(null);
    setModalComment("");

    if (timeoutRef.current !== null) {
      window.clearTimeout(timeoutRef.current);
      timeoutRef.current = null;
    }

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
    if (!text || waitingReply) return;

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
        ...userMessages.map((m) => ({
          role: "user" as const,
          text: m.text,
          at: m.created_at,
        })),

        ...agentReplies.map((r) => ({
          role: "bot" as const,
          text: r.payload.text,
          at: r.created_at,
        })),
      ]
        .sort((a, b) => a.at.localeCompare(b.at))
        .filter((message) => message.text.trim().length > 0)
        .slice(-20)
        .map((message) => ({
          role: message.role,
          text: message.text.slice(0, 2000),
        }));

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


  /* ====================================================
     PACKAGE DECISION VALIDATION
     ==================================================== */

  const isPackageLocked = (packageId: string) => {

    const status = decidedPackages[packageId];

    return (
      status === "approved" ||
      status === "published" ||
      status === "rejected"
    );

  };


  /* ====================================================
     APPROVE PACKAGE
     ==================================================== */

  const handleApprove = async (packageId: string) => {

    if (!user) {

      toast.error(t.approvals.signInRequired);

      return false;

    }

    if (decisionBusyRef.current) return false;

    if (isPackageLocked(packageId)) {

      toast.error(
        tr(
          "This package already has a final decision",
          "تم اتخاذ قرار نهائي لهذه الحزمة"
        )
      );

      return false;

    }


    const previousStatus =
      decidedPackages[packageId] ?? "in_review";


    decisionBusyRef.current = true;

    setActionBusy(true);

    try {

      let approvalId: string | null = null;


      /* LOCAL DEMO MODE */

      if (!isSupabaseBrowserConfigured()) {

        approvalId = `app-${crypto.randomUUID()}`;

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

      } else {


        /* LIVE API MODE */

        const res = await fetch("/api/approvals", {

          method: "POST",

          headers: {
            "Content-Type": "application/json",
          },

          body: JSON.stringify({

            packageId,

            reviewerName: user.name,

            reviewerId:
              user.mode === "supabase"
                ? user.id
                : null,

            decision: "approved",

            comment: "Approved from Media Desk",

          }),

        });


        const json = await res.json().catch(() => ({}));


        if (!res.ok) {

          throw new Error(
            json.error || "Approval failed"
          );

        }


        if (typeof json.approval?.id === "string") {

          approvalId = json.approval.id;

        }

      }


      /* STORE THE ACTUAL APPROVAL ID FOR UNDO */

      if (approvalId) {

        setLastLocalUndo({

          approvalId,

          packageId,

          previousStatus,

        });

        setUndoPkgId(packageId);

      } else {

        setLastLocalUndo(null);

        setUndoPkgId(null);

      }


      setDecidedPackages((prev) => ({

        ...prev,

        [packageId]: "approved",

      }));


      emitStudioRefresh("approval_changed");


      toast.success(

        tr(
          "Moment approved",
          "تم اعتماد اللحظة"
        )

      );


      if (!approvalId) {

        toast.info(

          tr(
            "Approval saved, but no undo reference was returned.",
            "تم حفظ الموافقة ولكن لم يتم إرجاع معرف التراجع."
          )

        );

      }

      await loadReplies();


      return true;
    } catch (err) {

      toast.error(

        err instanceof Error

          ? err.message

          : "Failed to approve"

      );

      await loadReplies();

      return false;
    } finally {

      decisionBusyRef.current = false;

      setActionBusy(false);

    }

  };


  /* ====================================================
     UNDO APPROVAL
     ==================================================== */

  const handleUndo = async (packageId: string) => {

    if (!user) {

      toast.error(t.approvals.signInRequired);

      return false;

    }


    if (decisionBusyRef.current) return false;


    if (
      !lastLocalUndo ||
      lastLocalUndo.packageId !== packageId ||
      undoPkgId !== packageId
    ) {

      toast.error(

        tr(
          "No valid approval reference for undo",
          "لا يوجد معرف موافقة صالح للتراجع"
        )

      );

      return false;

    }


    if (decidedPackages[packageId] !== "approved") {

      toast.error(

        tr(
          "This package can no longer be undone",
          "لا يمكن التراجع عن هذه الحزمة الآن"
        )

      );

      return false;

    }


    const undoRecord = lastLocalUndo;


    decisionBusyRef.current = true;

    setActionBusy(true);


    try {


      /* LOCAL DEMO MODE */

      if (!isSupabaseBrowserConfigured()) {

        undoClientDemoApproval({

          approvalId: undoRecord.approvalId,

          packageId: undoRecord.packageId,

          previousStatus: undoRecord.previousStatus,

        });

      } else {


        /* REFRESH PACKAGE STATE BEFORE UNDO */

        const statusResponse = await fetch(
          "/api/packages",
          { cache: "no-store" }
        );

        const statusData = await statusResponse.json();


        if (!statusResponse.ok) {

          throw new Error(
            statusData.error ||
            "Could not verify package status"
          );

        }


        const currentPackage = (
          statusData.items ?? []
        ).find(

          (item: {
            pkg: {
              id: string;
              status: PackageStatus;
            };
          }) => item.pkg.id === packageId

        );


        if (
          !currentPackage ||
          currentPackage.pkg.status !== "approved"
        ) {

          throw new Error(

            tr(
              "Package status changed. Undo is no longer available.",
              "تغيرت حالة الحزمة ولم يعد التراجع متاحاً."
            )

          );

        }


        /* CORRECT DELETE API CONTRACT */

        const params = new URLSearchParams({

          id: undoRecord.approvalId,

          packageId: undoRecord.packageId,

          previousStatus: undoRecord.previousStatus,

        });


        const res = await fetch(

          `/api/approvals?${params.toString()}`,

          {
            method: "DELETE",
          }

        );


        const json = await res.json().catch(() => ({}));


        if (!res.ok || json.ok !== true) {

          throw new Error(
            json.error || "Undo failed"
          );

        }

      }


      /* RESTORE ACTUAL PREVIOUS STATUS */

      setDecidedPackages((prev) => ({

        ...prev,

        [packageId]: undoRecord.previousStatus,

      }));


      setUndoPkgId(null);

      setLastLocalUndo(null);


      emitStudioRefresh("approval_undone");


      toast.success(

        tr(
          "Approval undone",
          "تم التراجع عن الموافقة"
        )

      );


      await loadReplies();


      return true;
    } catch (err) {

      toast.error(

        err instanceof Error

          ? err.message

          : "Failed to undo"

      );

      await loadReplies();

      return false;
    } finally {

      decisionBusyRef.current = false;

      setActionBusy(false);

    }

  };


  /* ====================================================
     REQUEST CHANGES / REJECT
     ==================================================== */

  const submitModalDecision = async () => {

    if (!modalState || !user) return;

    if (decisionBusyRef.current) return;


    const { packageId, action } = modalState;

    const comment = modalComment.trim();


    if (isPackageLocked(packageId)) {

      toast.error(

        tr(
          "This package already has a final decision",
          "تم اتخاذ قرار نهائي لهذه الحزمة"
        )

      );

      return;

    }


    if (comment.length < 3) {

      toast.error(t.approvals.commentRequired);

      return;

    }


    decisionBusyRef.current = true;

    setActionBusy(true);


    try {


      /* LOCAL DEMO MODE */

      if (!isSupabaseBrowserConfigured()) {

        recordClientDemoApproval({

          approval: {

            id: `app-${crypto.randomUUID()}`,

            package_id: packageId,

            reviewer_id: user.id,

            reviewer_name: user.name,

            decision: action,

            comment,

            decided_at: new Date().toISOString(),

          },

          packageId,

          decision: action,

          reviewerName: user.name,

          comment,

        });

      } else {


        /* LIVE API MODE */

        const res = await fetch("/api/approvals", {

          method: "POST",

          headers: {
            "Content-Type": "application/json",
          },

          body: JSON.stringify({

            packageId,

            reviewerName: user.name,

            reviewerId:
              user.mode === "supabase"
                ? user.id
                : null,

            decision: action,

            comment,

          }),

        });


        const json = await res.json().catch(() => ({}));


        if (!res.ok) {

          throw new Error(
            json.error || "Decision failed"
          );

        }

      }


      setDecidedPackages((prev) => ({

        ...prev,

        [packageId]: action,

      }));


      if (undoPkgId === packageId) {

        setUndoPkgId(null);

        setLastLocalUndo(null);

      }


      setModalState(null);

      setModalComment("");


      emitStudioRefresh("approval_changed");


      toast.success(

        action === "changes_requested"

          ? tr(
              "Change request recorded",
              "تم تسجيل طلب التعديل"
            )

          : tr(
              "Package rejected",
              "تم رفض الحزمة"
            )

      );


      await loadReplies();


    } catch (err) {

      toast.error(

        err instanceof Error

          ? err.message

          : "Failed to save decision"

      );

      await loadReplies();

    } finally {

      decisionBusyRef.current = false;

      setActionBusy(false);

    }

  };

  const mergedTimeline = [
    ...userMessages.map((u) => ({ kind: "user" as const, id: u.id, at: u.created_at, user: u })),
    ...agentReplies.map((r) => ({ kind: "agent" as const, id: r.id, at: r.created_at, reply: r })),
  ].sort((a, b) => a.at.localeCompare(b.at));

  return (
    <div
      className="nmd-page"
      dir={lang === "ar" ? "rtl" : "ltr"}
    >

      <header className="nmd-header">

        <div className="nmd-brand-icon">
          <MessageSquare size={26} />
        </div>

        <div className="nmd-header-copy">

          <div className="nmd-eyebrow">
            NEXUS INTELLIGENCE
          </div>

      <PageHeader
        title={t.mediaDesk.title}
        subtitle={t.mediaDesk.subtitle}
        actions={
          <div className="flex items-center gap-2">
            {!user && (
              isLive ? (
                <Link href="/login?next=/media-desk">
                  <Button variant="secondary" size="sm">
                    {t.common.signIn}
                  </Button>
                </Link>
              ) : (
                <Button variant="secondary" size="sm" onClick={() => signInDemo()}>
                  {t.approvals.signInDemoBtn}
                </Button>
              )
            )}
            <Button variant="secondary" size="sm" onClick={handleNewThread}
              disabled={waitingReply || actionBusy}>
              <Plus className="h-3.5 w-3.5" />
              <span>{tr("New thread", "محادثة جديدة")}</span>
            </Button>
          </div>
        }
      />

        </div>

        <div className="nmd-header-status">

          <span className="nmd-status-dot" />

          {tr("AI Workspace", "مساحة الذكاء الاصطناعي")}

        </div>

      </header>

      {user && !isAuthorizedReviewer && (
        <div className="rounded-lg border border-[var(--warning)]/50 bg-[var(--warning)]/10 px-4 py-3 text-xs text-[var(--warning)]">
          {tr(
            `Not authorized for edits or chat dispatch: signed in as '${user.role}' (read-only). Reviewer or admin role required.`,
            `غير مصرح بالتعديل أو الإرسال: تم تسجيل الدخول بصلاحية '${user.role}' (للقراءة فقط).`
          )}
        </div>
      )}

      {errorMsg && <ErrorState message={errorMsg} />}

      <div className="nmd-workspace">

      <Card className="nmd-chat flex flex-col">
        <CardHeader className="nmd-chat-header">
          <div className="flex items-center justify-between gap-2">
            <CardTitle className="text-sm">{tr("Portal thread", "المحادثة")}</CardTitle>
            <span className="font-mono text-[11px] text-[var(--text-3)]">{threadId}</span>
          </div>
        </CardHeader>

        <CardContent className="nmd-chat-content">

          <div className="nmd-conversation">
          {mergedTimeline.length === 0 ? (
            <div
              className="nmd-welcome"

              onPointerMove={(event) => {
                const element = event.currentTarget;
                const rect = element.getBoundingClientRect();

                element.style.setProperty(
                  "--nmd-light-x",
                  `${event.clientX - rect.left}px`
                );

                element.style.setProperty(
                  "--nmd-light-y",
                  `${event.clientY - rect.top}px`
                );
              }}
            >

              <div
                className="nmd-ai-core"
                aria-hidden="true"
              >

                <div className="nmd-core-glow" />

                <div className="nmd-orbit nmd-orbit-one" />

                <div className="nmd-orbit nmd-orbit-two" />

                <div className="nmd-orbit nmd-orbit-three" />

                <div className="nmd-core-center">

                  <svg
                    viewBox="0 0 80 80"
                    fill="none"
                  >
                    <path
                      d="M40 8L68 24V56L40 72L12 56V24L40 8Z"
                      stroke="currentColor"
                      strokeWidth="2"
                    />

                    <path
                      d="M12 24L40 40L68 24M40 40V72"
                      stroke="currentColor"
                      strokeWidth="2"
                    />

                    <path
                      d="M25 16L53 32V64"
                      stroke="currentColor"
                      strokeWidth="1"
                      opacity=".5"
                    />

                    <circle
                      cx="40"
                      cy="40"
                      r="5"
                      fill="currentColor"
                    />

                  </svg>

                </div>

              </div>


              <span className="nmd-welcome-label">

                <span />

                NEXUS MEDIA ASSISTANT

              </span>


              <h1>

                {tr(
                  "What's our next play?",
                  "ما خطوتنا القادمة؟"
                )}

              </h1>


              <p>

                {t.mediaDesk.empty}

              </p>


              <div className="nmd-prompt-grid">

                {[
                  {
                    number: "01",
                    title: tr(
                      "Draft match content",
                      "إنشاء محتوى المباراة"
                    ),
                    description: tr(
                      "Bilingual social media copy",
                      "محتوى عربي وإنجليزي"
                    ),
                    prompt: tr(
                      "Help me draft bilingual social media content for an imported match.",
                      "ساعدني في كتابة محتوى عربي وإنجليزي لمباراة مستوردة."
                    ),
                    tone: "cyan",
                  },

                  {
                    number: "02",
                    title: tr(
                      "Match intelligence",
                      "تحليل المباراة"
                    ),
                    description: tr(
                      "Explore verified match data",
                      "استكشاف بيانات المباراة"
                    ),
                    prompt: tr(
                      "Summarize the verified data available for our imported football matches.",
                      "لخص البيانات الموثقة المتاحة للمباريات المستوردة."
                    ),
                    tone: "blue",
                  },

                  {
                    number: "03",
                    title: tr(
                      "Sponsor compliance",
                      "التحقق من الرعاة"
                    ),
                    description: tr(
                      "Review sponsor requirements",
                      "مراجعة قواعد الرعاة"
                    ),
                    prompt: tr(
                      "Help me review the available sponsor playbook requirements before drafting content.",
                      "ساعدني في مراجعة قواعد الرعاة المتاحة قبل كتابة المحتوى."
                    ),
                    tone: "green",
                  },

                  {
                    number: "04",
                    title: tr(
                      "Create a match recap",
                      "ملخص المباراة"
                    ),
                    description: tr(
                      "Prepare a post-match recap",
                      "تجهيز ملخص بعد المباراة"
                    ),
                    prompt: tr(
                      "Help me create a post-match recap using verified imported match data.",
                      "ساعدني في إنشاء ملخص للمباراة باستخدام البيانات المستوردة الموثقة."
                    ),
                    tone: "violet",
                  },

                ].map((item) => (

                  <button
                    key={item.number}
                    type="button"
                    className="nmd-prompt"
                    data-tone={item.tone}
                    disabled={waitingReply}
                    onClick={() => setInput(item.prompt)}
                  >

                    <span className="nmd-prompt-number">

                      {item.number}

                    </span>

                    <div>

                      <strong>

                        {item.title}

                      </strong>

                      <small>

                        {item.description}

                      </small>

                    </div>

                    <span className="nmd-prompt-arrow">

                      ↗

                    </span>

                  </button>

                ))}

              </div>

            </div>
          ) : (
            <div className="space-y-4">
              {mergedTimeline.map((item) => {
                if (item.kind === "user") {
                  return (
                    <div
          key={item.id}
          className="nmd-message nmd-user-message"
        >
                      <div className="nmd-user-bubble">
                        <div>{item.user.text}</div>
                      </div>
                    </div>
                  );
                }

                const r = item.reply.payload;
                const pkgId = r.package_id;
                const pkgStatus = pkgId ? decidedPackages[pkgId] : undefined;
                const canUndo =
                  pkgStatus === "approved" &&
                  Boolean(pkgId) &&
                  undoPkgId === pkgId &&
                  lastLocalUndo?.packageId === pkgId;

                const isLocked =
                  pkgStatus === "published" ||
                  pkgStatus === "rejected" ||
                  (pkgStatus === "approved" && !canUndo);

                return (
                  <div
          key={item.id}
          className="nmd-message nmd-agent-message"
        >

          <div className="nmd-agent-avatar">
            <MessageSquare size={19} />
          </div>
                    <div className="nmd-agent-bubble space-y-3">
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
                              {pkgStatus === "published"
                                ? t.approvals.publishedLocked
                                : pkgStatus === "rejected"
                                  ? tr(
                                      "Rejected - Decision locked",
                                      "مرفوض - القرار مغلق"
                                    )
                                  : t.approvals.approvedLocked}
                            </span>
                          ) : (
                            <div className="flex flex-wrap items-center gap-2">
                                <FuseButton
                                  label={t.approvals.approve}
                                  undoLabel={t.approvals.undo}
                                  icon={<Check className="h-3.5 w-3.5" />}
                                  disabled={actionBusy || !isAuthorizedReviewer}
                                  onCommit={() => handleApprove(pkgId)}
                                  onUndo={() => handleUndo(pkgId)}
                                  onExpire={() => {
                                    setUndoPkgId((current) =>
                                      current === pkgId ? null : current
                                    );

                                    setLastLocalUndo((current) =>
                                      current?.packageId === pkgId
                                        ? null
                                        : current
                                    );
                                  }}
                                />
                                <Button
                                  size="sm"
                                  variant="secondary"
                                  disabled={actionBusy || canUndo || !isAuthorizedReviewer}
                                  onClick={() => {
                                    if (!user || !isAuthorizedReviewer) {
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
                                  disabled={actionBusy || canUndo || !isAuthorizedReviewer}
                                  onHold={() => {
                                    if (!user || !isAuthorizedReviewer) {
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
                  <span
          className="nmd-typing-dots"
          aria-hidden="true"
        >
          <i />
          <i />
          <i />
        </span>
                  <span>{t.mediaDesk.typing}</span>
                </div>
              )}
            </div>
          )}

          </div>

          <div className="nmd-composer-wrap">

            <div className="nmd-composer-heading">

              <MessageSquare size={15} />

              {tr(
                "Message your media assistant",
                "راسل مساعدك الإعلامي"
              )}

            </div>

          <form
            onSubmit={handleSend}
            className="nmd-composer"
          >
            <Input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={t.mediaDesk.composerPlaceholder}
              maxLength={2000}
              disabled={waitingReply || (isLive && !isAuthorizedReviewer)}
            />
            <Button type="submit" disabled={waitingReply || !input.trim() || (isLive && !isAuthorizedReviewer)}>
              <Send className="h-4 w-4" />
              <span>{t.mediaDesk.send}</span>
            </Button>
          </form>

            <div className="nmd-composer-footer">

              <span>

                {tr(
                  "AI-generated content requires human review.",
                  "المحتوى المولد يتطلب مراجعة بشرية."
                )}

              </span>

              <span>

                {input.length}/2000

              </span>

            </div>

          </div>

        </CardContent>

      </Card>


      {/* STUDIO CONTEXT SIDEBAR */}

      <aside className="nmd-context">

        <section className="nmd-context-panel">

          <div className="nmd-context-heading">

            <span className="nmd-eyebrow">

              WORKSPACE CONTEXT

            </span>

            <h2>

              {tr(
                "Studio resources",
                "موارد الاستوديو"
              )}

            </h2>

          </div>


          {[
            {
              title: tr(
                "Match intelligence",
                "بيانات المباريات"
              ),
              description: tr(
                "Imported football fixtures",
                "المباريات المستوردة"
              ),
              href: "/matchday?tab=matches",
              number: "01",
            },

            {
              title: tr(
                "Sponsor playbook",
                "دليل الرعاة"
              ),
              description: tr(
                "Rules and compliance",
                "القواعد والامتثال"
              ),
              href: "/playbook",
              number: "02",
            },

            {
              title: tr(
                "Review studio",
                "مركز المراجعة"
              ),
              description: tr(
                "Human approval workflow",
                "المراجعة البشرية"
              ),
              href: "/approvals",
              number: "03",
            },

            {
              title: tr(
                "Social studio",
                "استوديو النشر"
              ),
              description: tr(
                "Content delivery previews",
                "معاينة المحتوى"
              ),
              href: "/social",
              number: "04",
            },

          ].map((resource) => (

            <Link
              key={resource.href}
              href={resource.href}
              className="nmd-resource"
            >

              <span className="nmd-resource-icon">

                {resource.number}

              </span>

              <div>

                <strong>

                  {resource.title}

                </strong>

                <small>

                  {resource.description}

                </small>

              </div>

              <span>↗</span>

            </Link>

          ))}

        </section>


        <section className="nmd-context-panel">

          <div className="nmd-context-heading">

            <span className="nmd-eyebrow">

              CURRENT SESSION

            </span>

            <h2>

              {tr(
                "Conversation activity",
                "نشاط المحادثة"
              )}

            </h2>

          </div>


          <div className="nmd-session-grid">

            <div>

              <strong>

                {userMessages.length}

              </strong>

              <span>

                {tr("Messages", "الرسائل")}

              </span>

            </div>

            <div>

              <strong>

                {agentReplies.length}

              </strong>

              <span>

                {tr("AI replies", "ردود المساعد")}

              </span>

            </div>

          </div>


          <div className="nmd-session-status">

            <span
              className="nmd-session-indicator"
              data-waiting={waitingReply}
            />

            <div>

              <strong>

                {waitingReply
                  ? tr(
                      "Awaiting agent reply",
                      "بانتظار رد المساعد"
                    )
                  : tr(
                      "No pending reply",
                      "لا توجد استجابة قيد الانتظار"
                    )}

              </strong>

              <small>

                {tr(
                  "Current conversation",
                  "المحادثة الحالية"
                )}

              </small>

            </div>

          </div>

        </section>


        <section className="nmd-policy">

          <div className="nmd-policy-icon">

            <Check size={20} />

          </div>

          <strong>

            {tr(
              "Human in control",
              "التحكم البشري"
            )}

          </strong>

          <p>

            {tr(
              "Review generated drafts and sponsor requirements before approving content.",
              "راجع المحتوى المولد وقواعد الرعاة قبل الموافقة."
            )}

          </p>

        </section>

      </aside>

      </div>

      <Dialog
        open={Boolean(modalState)}
        onOpenChange={(open) => {
          if (!open && !actionBusy) {
            setModalState(null);
            setModalComment("");
          }
        }}
      >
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
            <Button
              variant="ghost"
              disabled={actionBusy}
              onClick={() => {
                setModalState(null);
                setModalComment("");
              }}
            >
              {t.common.cancel}
            </Button>
            <Button
              disabled={actionBusy || modalComment.trim().length < 3}
              onClick={() => void submitModalDecision()}
            >
              {t.common.save}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
