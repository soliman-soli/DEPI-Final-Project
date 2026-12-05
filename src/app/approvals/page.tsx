"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  CheckCircle2,
  MessageSquareWarning,
  Radio,
  ShieldCheck,
  UserCheck,
  XCircle,
} from "lucide-react";
import { toast } from "sonner";
import { useI18n } from "@/lib/i18n/context";
import { useAuth } from "@/lib/auth/context";
import { emitStudioRefresh, useRealtimeFeed } from "@/hooks/use-realtime-feed";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { StatusBadge } from "@/components/status-badge";
import { StudioMascot } from "@/components/sport/studio-mascot";
import type { ApprovalDecision, HydratedPackage } from "@/lib/supabase/types";

export default function ApprovalsPage() {
  const { t } = useI18n();
  const { user, signInDemo } = useAuth();
  const prefersReduced = useReducedMotion();
  const [packages, setPackages] = useState<HydratedPackage[]>([]);
  const [comments, setComments] = useState<Record<string, string>>({});
  const [submittingId, setSubmittingId] = useState<string | null>(null);
  const [stamped, setStamped] = useState<Record<string, ApprovalDecision>>({});
  const [loading, setLoading] = useState(true);

  const loadQueue = useCallback(async () => {
    try {
      const res = await fetch("/api/approvals", { cache: "no-store" });
      if (!res.ok) throw new Error("Failed to load VAR queue");
      const json = await res.json();
      setPackages(json.items ?? []);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Queue load error");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadQueue();
  }, [loadQueue]);

  useRealtimeFeed(loadQueue);

  const submitDecision = async (packageId: string, decision: ApprovalDecision) => {
    if (!user) {
      toast.error(t.approvals.signInRequired);
      return;
    }

    const comment = (comments[packageId] ?? "").trim();
    if (
      (decision === "changes_requested" || decision === "rejected") &&
      comment.length < 3
    ) {
      toast.error(t.approvals.commentRequired);
      return;
    }

    setSubmittingId(packageId);
    try {
      const res = await fetch("/api/approvals", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          packageId,
          reviewerId: user.mode === "supabase" ? user.id : null,
          reviewerName: user.name,
          decision,
          comment,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.error || "Decision failed");
      }

      setStamped((prev) => ({ ...prev, [packageId]: decision }));
      toast.success(
        `${decision.replace("_", " ").toUpperCase()} recorded by ${user.name}`
      );
      setComments((prev) => ({ ...prev, [packageId]: "" }));
      emitStudioRefresh("approval_recorded");
      await loadQueue();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to save decision");
    } finally {
      setSubmittingId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="mb-1 inline-flex items-center gap-2 rounded-full border border-[var(--border)] bg-[var(--surface)] px-3 py-1 text-xs font-semibold">
            <Radio className="h-3.5 w-3.5 animate-pulse text-[var(--danger)]" />
            <span className="font-display uppercase tracking-wider">
              VAR MONITOR ACTIVE
            </span>
          </div>
          <h1 className="font-display text-3xl uppercase tracking-tight text-[var(--text)] sm:text-4xl">
            {t.approvals.title}
          </h1>
          <p className="mt-1 text-sm text-[var(--muted)]">
            {t.approvals.subtitle}
          </p>
        </div>

        {user ? (
          <Badge variant="default" className="px-3.5 py-2 text-xs">
            <UserCheck className="h-3.5 w-3.5" />
            {t.approvals.reviewerName}: {user.name}
          </Badge>
        ) : (
          <Button onClick={() => signInDemo()} size="lg">
            <UserCheck className="h-4 w-4" />
            <span>{t.approvals.signInDemoBtn}</span>
          </Button>
        )}
      </div>

      {!user ? (
        <Card className="border-[var(--warning)]/50 bg-[color-mix(in_srgb,var(--warning)_8%,var(--surface))]">
          <CardContent className="flex flex-wrap items-center justify-between gap-4 p-5">
            <div className="flex items-center gap-3 text-sm">
              <ShieldCheck className="h-5 w-5 text-[var(--warning)]" />
              <span>{t.approvals.signInRequired}</span>
            </div>
            <Button size="sm" onClick={() => signInDemo()}>
              {t.approvals.signInDemoBtn}
            </Button>
          </CardContent>
        </Card>
      ) : null}

      {loading ? (
        <div className="space-y-4">
          <Skeleton className="h-52 w-full rounded-[18px]" />
          <Skeleton className="h-52 w-full rounded-[18px]" />
        </div>
      ) : packages.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center py-12 text-center">
            <StudioMascot size={110} mood="calm" />
            <p className="mt-3 text-sm text-[var(--muted)]">
              {t.approvals.emptyQueue}
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-5">
          {packages.map((item) => {
            const xEn = item.variants.find(
              (v) => v.platform === "x" && v.language === "en"
            );
            const busy = submittingId === item.pkg.id;
            const latestStamp = stamped[item.pkg.id];
            const needsReview =
              item.pkg.status === "in_review" ||
              item.pkg.status === "changes_requested";

            return (
              <Card
                key={item.pkg.id}
                className="relative overflow-hidden"
              >
                {/* VAR Decision Stamp Overlay */}
                <AnimatePresence>
                  {latestStamp ? (
                    <motion.div
                      initial={
                        prefersReduced
                          ? { opacity: 0 }
                          : { opacity: 0, scale: 1.5, rotate: -12 }
                      }
                      animate={{ opacity: 1, scale: 1, rotate: -6 }}
                      exit={{ opacity: 0 }}
                      transition={{ type: "spring", stiffness: 320, damping: 22 }}
                      className={`pointer-events-none absolute end-6 top-6 z-20 rounded-[10px] border-2 px-3 py-1 font-display text-lg uppercase tracking-widest ${
                        latestStamp === "approved"
                          ? "border-[var(--primary)] text-[var(--primary)] bg-[var(--surface)]/90"
                          : latestStamp === "changes_requested"
                            ? "border-[var(--warning)] text-[var(--warning)] bg-[var(--surface)]/90"
                            : "border-[var(--danger)] text-[var(--danger)] bg-[var(--surface)]/90"
                      }`}
                    >
                      {latestStamp === "approved"
                        ? "APPROVED"
                        : latestStamp === "changes_requested"
                          ? "REVIEW"
                          : "REJECTED"}
                    </motion.div>
                  ) : null}
                </AnimatePresence>

                <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-3">
                  <div>
                    <CardTitle className="flex flex-wrap items-center gap-2.5">
                      {needsReview ? (
                        <span
                          title="VAR review required"
                          className="inline-block h-2.5 w-2.5 animate-pulse rounded-full bg-[var(--warning)]"
                        />
                      ) : null}
                      <span className="font-display text-2xl uppercase tracking-wide">
                        {item.match.payload.teams.home.name} vs{" "}
                        {item.match.payload.teams.away.name}
                      </span>
                      <StatusBadge status={item.pkg.status} />
                    </CardTitle>
                    <CardDescription className="mt-1 font-mono text-xs tabular-nums">
                      {item.match.external_id} • {item.match.payload.sponsor} •{" "}
                      Tone:{" "}
                      {item.compliance
                        ? `${Math.round(Number(item.compliance.tone_score) * 100)}%`
                        : "N/A"}
                    </CardDescription>
                  </div>

                  <Button asChild variant="outline" size="sm">
                    <Link href={`/packages/${item.pkg.id}`}>
                      {t.approvals.inspectPackage}
                    </Link>
                  </Button>
                </CardHeader>

                <CardContent className="space-y-4">
                  {xEn ? (
                    <div className="rounded-[14px] border border-[var(--border)] bg-[var(--bg)] p-4 text-sm leading-relaxed">
                      {xEn.body}
                    </div>
                  ) : null}

                  <div className="space-y-2">
                    <label className="text-xs font-semibold uppercase tracking-wider text-[var(--muted)]">
                      {t.approvals.commentLabel}
                    </label>
                    <Textarea
                      value={comments[item.pkg.id] ?? ""}
                      onChange={(e) =>
                        setComments((prev) => ({
                          ...prev,
                          [item.pkg.id]: e.target.value,
                        }))
                      }
                      placeholder={t.approvals.commentPlaceholder}
                      disabled={!user || busy}
                    />
                  </div>

                  {/* Chunky VAR Decision Buttons */}
                  <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                    <Button
                      size="lg"
                      onClick={() => void submitDecision(item.pkg.id, "approved")}
                      disabled={!user || busy}
                      className="h-12 text-sm"
                    >
                      <CheckCircle2 className="h-4 w-4" />
                      <span>{t.approvals.approve}</span>
                    </Button>
                    <Button
                      size="lg"
                      variant="warning"
                      onClick={() =>
                        void submitDecision(item.pkg.id, "changes_requested")
                      }
                      disabled={!user || busy}
                      className="h-12 text-sm"
                    >
                      <MessageSquareWarning className="h-4 w-4" />
                      <span>{t.approvals.requestChanges}</span>
                    </Button>
                    <Button
                      size="lg"
                      variant="destructive"
                      onClick={() => void submitDecision(item.pkg.id, "rejected")}
                      disabled={!user || busy}
                      className="h-12 text-sm"
                    >
                      <XCircle className="h-4 w-4" />
                      <span>{t.approvals.reject}</span>
                    </Button>
                  </div>

                  {item.approvals.length > 0 ? (
                    <div className="border-t border-[var(--border)] pt-3">
                      <div className="mb-2 text-xs font-semibold uppercase tracking-wider text-[var(--muted)]">
                        {t.approvals.decisionHistory}
                      </div>
                      <div className="space-y-2">
                        {item.approvals.map((app) => (
                          <div
                            key={app.id}
                            className="flex flex-wrap items-center justify-between gap-2 rounded-[12px] border border-[var(--border)] bg-[var(--bg)] px-3.5 py-2 text-xs"
                          >
                            <div>
                              <span className="font-semibold text-[var(--text)]">
                                {app.reviewer_name}
                              </span>{" "}
                              <span className="font-mono text-[var(--primary)]">
                                [{app.decision}]
                              </span>
                              {app.comment ? ` — ${app.comment}` : ""}
                            </div>
                            <span className="font-mono tabular-nums text-[var(--muted)]">
                              {new Date(app.decided_at).toLocaleString()}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  ) : null}
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
