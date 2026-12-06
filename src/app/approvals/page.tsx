"use client";

import React, { Suspense, useCallback, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Check, CheckSquare, ShieldAlert, UserCheck, X } from "lucide-react";
import { toast } from "sonner";
import { useI18n } from "@/lib/i18n/context";
import { useAuth } from "@/lib/auth/context";
import { isSupabaseBrowserConfigured } from "@/lib/supabase/client";
import { emitStudioRefresh, useRealtimeFeed } from "@/hooks/use-realtime-feed";
import {
  listClientPackagesHydrated,
  recordClientDemoApproval,
  undoClientDemoApproval,
  updateOnboardingState,
} from "@/lib/data/demo-persistence";
import { cn } from "@/lib/utils";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { StatusBadge } from "@/components/status-badge";
import { EmptyState } from "@/components/studio/empty-state";
import { ExecutionTrace } from "@/components/studio/execution-trace";
import type {
  ApprovalDecision,
  ApprovalRecord,
  HydratedPackage,
  PackageStatus,
  Platform,
} from "@/lib/supabase/types";
import type { ExecutionTraceStep } from "@/lib/trace/types";

const PLATFORM_LIMITS: Record<Platform, number> = {
  x: 280,
  instagram: 2200,
  linkedin: 3000,
};

function ageLabel(iso: string): string {
  const hrs = Math.max(
    1,
    Math.round((Date.now() - new Date(iso).getTime()) / 3600000),
  );
  if (hrs < 24) return `${hrs}h`;
  return `${Math.round(hrs / 24)}d`;
}

function ApprovalsWorkspace() {
  const { t } = useI18n();
  const { user, signInDemo } = useAuth();
  const searchParams = useSearchParams();
  const requestedPkgId = searchParams.get("package");

  const [packages, setPackages] = useState<HydratedPackage[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const appliedQueryRef = React.useRef<string | null>(null);
  const [decisionTrace, setDecisionTrace] = useState<{
    packageId: string;
    mode: "live" | "fallback";
    steps: ExecutionTraceStep[];
  } | null>(null);

  const [feedbackModal, setFeedbackModal] = useState<{
    open: boolean;
    decision: "changes_requested" | "rejected";
  }>({ open: false, decision: "changes_requested" });
  const [feedbackText, setFeedbackText] = useState("");

  const loadQueue = useCallback(async () => {
    try {
      let items: HydratedPackage[] = [];
      if (!isSupabaseBrowserConfigured()) {
        items = listClientPackagesHydrated();
      } else {
        const res = await fetch("/api/approvals", { cache: "no-store" });
        if (!res.ok) throw new Error("Failed to load approvals");
        const json = (await res.json()) as { items?: HydratedPackage[] };
        items = json.items ?? [];
      }
      setPackages(items);
      setSelectedId((prev) => {
        if (
          requestedPkgId &&
          appliedQueryRef.current !== requestedPkgId &&
          items.some((i) => i.pkg.id === requestedPkgId)
        ) {
          appliedQueryRef.current = requestedPkgId;
          return requestedPkgId;
        }
        if (prev && items.some((i) => i.pkg.id === prev)) {
          return prev;
        }
        return items[0]?.pkg.id ?? null;
      });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Queue load error");
    } finally {
      setLoading(false);
    }
  }, [requestedPkgId]);

  useEffect(() => {
    void loadQueue();
  }, [loadQueue]);

  useRealtimeFeed(loadQueue);

  const selected =
    packages.find((p) => p.pkg.id === selectedId) ?? packages[0] ?? null;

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
      setDecisionTrace(null);
      emitStudioRefresh("approval_reverted");
      await loadQueue();
      toast.info("Decision undone");
    } catch {
      toast.error("Failed to undo decision");
    }
  };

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

    const previous = packages;
    const prevStatus =
      packages.find((p) => p.pkg.id === packageId)?.pkg.status ?? "in_review";

    const optimisticStatus: PackageStatus =
      decision === "approved"
        ? "approved"
        : decision === "changes_requested"
          ? "changes_requested"
          : "rejected";

    const optimisticApproval: ApprovalRecord = {
      id: `temp-${Date.now()}`,
      package_id: packageId,
      reviewer_id: user.id,
      reviewer_name: user.name,
      decision,
      comment: comment.trim(),
      decided_at: new Date().toISOString(),
    };

    setPackages((curr) =>
      curr.map((item) =>
        item.pkg.id === packageId
          ? {
              ...item,
              pkg: { ...item.pkg, status: optimisticStatus },
              approvals: [optimisticApproval, ...item.approvals],
            }
          : item,
      ),
    );

    setSubmitting(true);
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
        mode?: "live" | "fallback";
        steps?: ExecutionTraceStep[];
        error?: string;
      };
      if (!res.ok) throw new Error(json.error || "Decision failed");

      const savedApproval = json.approval ?? optimisticApproval;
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

      if (Array.isArray(json.steps)) {
        setDecisionTrace({
          packageId,
          mode: json.mode === "live" ? "live" : "fallback",
          steps: json.steps,
        });
      }

      setFeedbackModal({ open: false, decision: "changes_requested" });
      setFeedbackText("");
      emitStudioRefresh("approval_recorded");
      await loadQueue();

      toast.success(`${decision.replace("_", " ")} · ${user.name}`, {
        duration: 10000,
        action: {
          label: t.approvals.undo,
          onClick: () => {
            void handleUndo(savedApproval.id, packageId, prevStatus);
          },
        },
      });
    } catch (err) {
      setPackages(previous);
      toast.error(err instanceof Error ? err.message : "Failed to save decision");
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <Skeleton className="h-[460px] lg:col-span-4" />
        <Skeleton className="h-[460px] lg:col-span-8" />
      </div>
    );
  }

  const allClaimsVerified =
    selected ? selected.claims.every((c) => c.verified) : false;
  const verifiedCount = selected
    ? selected.claims.filter((c) => c.verified).length
    : 0;
  const firstBrief = selected?.briefs[0];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-[var(--text)]">
            {t.approvals.title}
          </h1>
          <p className="mt-1 text-[13px] text-[var(--text-2)]">
            {t.approvals.subtitle}
          </p>
        </div>

        {user ? (
          <Badge variant="success" dotColor="success">
            {t.approvals.reviewerName}: {user.name}
          </Badge>
        ) : (
          <Button size="sm" onClick={() => signInDemo()}>
            <UserCheck className="h-3.5 w-3.5" />
            <span>{t.approvals.signInDemoBtn}</span>
          </Button>
        )}
      </div>

      {!user ? (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-[8px] border border-[var(--border-strong)] bg-[var(--elevated)] px-4 py-3 text-[13px]">
          <div className="flex items-center gap-2 text-[var(--warning-text)]">
            <ShieldAlert className="h-4 w-4 shrink-0" />
            <span>{t.approvals.signInRequired}</span>
          </div>
          <Button size="sm" onClick={() => signInDemo()}>
            <UserCheck className="h-3.5 w-3.5" />
            <span>{t.approvals.signInDemoBtn}</span>
          </Button>
        </div>
      ) : null}

      {packages.length === 0 ? (
        <EmptyState
          icon={<CheckSquare className="h-4 w-4" />}
          message={t.approvals.emptyQueue}
        />
      ) : (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Left Package List */}
          <Card className="overflow-hidden lg:col-span-4">
            <CardHeader className="border-b border-[var(--border)] py-3">
              <CardTitle className="text-[13px] font-medium text-[var(--text-2)]">
                {t.approvals.packagesList} ({packages.length})
              </CardTitle>
            </CardHeader>
            <div className="divide-y divide-[var(--border)]">
              {packages.map((item) => {
                const active = selected?.pkg.id === item.pkg.id;
                return (
                  <button
                    key={item.pkg.id}
                    type="button"
                    onClick={() => setSelectedId(item.pkg.id)}
                    className={cn(
                      "flex w-full cursor-pointer items-start justify-between gap-3 px-4 py-3 text-start transition-colors",
                      active ? "bg-[var(--hover)]" : "hover:bg-[var(--hover)]",
                    )}
                  >
                    <div className="min-w-0 space-y-1">
                      <div className="truncate text-[13px] font-medium text-[var(--text)]">
                        {item.match.payload.teams.home.name} vs{" "}
                        {item.match.payload.teams.away.name}
                      </div>
                      <div className="font-mono text-[11px] text-[var(--text-3)]">
                        {item.match.external_id}
                      </div>
                      <StatusBadge status={item.pkg.status} />
                    </div>
                    <span className="shrink-0 font-mono text-[11px] tabular-nums text-[var(--text-3)]">
                      {ageLabel(item.pkg.created_at)}
                    </span>
                  </button>
                );
              })}
            </div>
          </Card>

          {/* Right Detail & Sticky Footer */}
          {selected ? (
            <div className="flex flex-col gap-4 lg:col-span-8">
              <Card>
                <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-3 border-b border-[var(--border)]">
                  <div>
                    <CardTitle>
                      {selected.match.payload.teams.home.name}{" "}
                      {selected.match.payload.teams.home.score} -{" "}
                      {selected.match.payload.teams.away.score}{" "}
                      {selected.match.payload.teams.away.name}
                    </CardTitle>
                    <p className="mt-0.5 font-mono text-[11px] text-[var(--text-3)]">
                      {selected.match.external_id} · {selected.match.payload.sponsor}
                    </p>
                  </div>
                  <StatusBadge status={selected.pkg.status} />
                </CardHeader>

                <CardContent className="space-y-5 pt-4">
                  {/* Three One-Line Guardrail Check Rows */}
                  <div className="divide-y divide-[var(--border)] rounded-[6px] border border-[var(--border)] bg-[var(--canvas)]">
                    <div className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2 text-[12px]">
                      <div className="flex items-center gap-2">
                        <span
                          className={cn(
                            "h-2 w-2 rounded-full",
                            selected.compliance?.passed
                              ? "bg-[var(--success)]"
                              : "bg-[var(--warning)]",
                          )}
                        />
                        <span className="font-medium text-[var(--text)]">
                          {t.approvals.checkSponsorRules}
                        </span>
                      </div>
                      <span className="text-[var(--text-2)]">
                        {selected.compliance?.passed
                          ? `${t.pkg.passed} · ${Math.round(Number(selected.compliance.tone_score) * 100)}% tone · 0 banned`
                          : selected.compliance?.notes ?? t.pkg.flagged}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2 text-[12px]">
                      <div className="flex items-center gap-2">
                        <span
                          className={cn(
                            "h-2 w-2 rounded-full",
                            allClaimsVerified
                              ? "bg-[var(--success)]"
                              : "bg-[var(--danger)]",
                          )}
                        />
                        <span className="font-medium text-[var(--text)]">
                          {t.approvals.checkFactsGrounded}
                        </span>
                      </div>
                      <span className="font-mono text-[var(--text-2)] tabular-nums">
                        {verifiedCount}/{selected.claims.length} verified
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2 text-[12px]">
                      <div className="flex items-center gap-2">
                        <span className="h-2 w-2 rounded-full bg-[var(--success)]" />
                        <span className="font-medium text-[var(--text)]">
                          {t.approvals.checkAssetsIp}
                        </span>
                      </div>
                      <span className="truncate text-[var(--text-2)]">
                        {firstBrief
                          ? `${firstBrief.asset_license} · ${
                              firstBrief.ai_assisted ? t.pkg.yesLabeled : t.pkg.noManual
                            }`
                          : t.common.empty}
                      </span>
                    </div>
                  </div>

                  {/* Bilingual Posts Tabs */}
                  <Tabs defaultValue="x">
                    <TabsList>
                      {(["x", "instagram", "linkedin"] as Platform[]).map((pf) => (
                        <TabsTrigger key={pf} value={pf}>
                          {t.pkg.platforms[pf]}
                        </TabsTrigger>
                      ))}
                    </TabsList>

                    {(["x", "instagram", "linkedin"] as Platform[]).map((pf) => {
                      const enVar = selected.variants.find(
                        (v) => v.platform === pf && v.language === "en",
                      );
                      const arVar = selected.variants.find(
                        (v) => v.platform === pf && v.language === "ar-eg",
                      );
                      const limit = PLATFORM_LIMITS[pf];

                      return (
                        <TabsContent key={pf} value={pf}>
                          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                            <div className="space-y-2 rounded-[6px] border border-[var(--border)] bg-[var(--canvas)] p-3.5">
                              <div className="flex items-center justify-between text-[12px]">
                                <span className="font-medium text-[var(--text-2)]">
                                  {t.pkg.englishCol}
                                </span>
                                {enVar ? (
                                  <span
                                    className={cn(
                                      "font-mono text-[11px] tabular-nums",
                                      enVar.body.length <= limit
                                        ? "text-[var(--text-3)]"
                                        : "text-[var(--danger)]",
                                    )}
                                  >
                                    {enVar.body.length}/{limit} {t.pkg.chars}
                                  </span>
                                ) : null}
                              </div>
                              <p
                                dir="ltr"
                                className="text-[13px] leading-relaxed text-[var(--text)]"
                              >
                                {enVar?.body ?? t.common.empty}
                              </p>
                            </div>

                            <div className="space-y-2 rounded-[6px] border border-[var(--border)] bg-[var(--canvas)] p-3.5">
                              <div className="flex items-center justify-between text-[12px]">
                                <span className="font-medium text-[var(--text-2)]">
                                  {t.pkg.arabicCol}
                                </span>
                                {arVar ? (
                                  <span
                                    className={cn(
                                      "font-mono text-[11px] tabular-nums",
                                      arVar.body.length <= limit
                                        ? "text-[var(--text-3)]"
                                        : "text-[var(--danger)]",
                                    )}
                                  >
                                    {arVar.body.length}/{limit} {t.pkg.chars}
                                  </span>
                                ) : null}
                              </div>
                              <p
                                dir="rtl"
                                className="text-right font-[var(--font-arabic)] text-[13px] leading-relaxed text-[var(--text)]"
                              >
                                {arVar?.body ?? t.common.empty}
                              </p>
                            </div>
                          </div>
                        </TabsContent>
                      );
                    })}
                  </Tabs>

                  <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                    <div className="space-y-2.5 rounded-[6px] border border-[var(--border)] bg-[var(--canvas)] p-3.5">
                      <div className="flex items-center justify-between">
                        <span className="text-[12px] font-medium text-[var(--text-2)]">
                          {t.pkg.complianceTitle}
                        </span>
                        <Badge
                          variant={selected.compliance?.passed ? "success" : "warning"}
                          dotColor={selected.compliance?.passed ? "success" : "warning"}
                        >
                          {selected.compliance?.passed ? t.pkg.passed : t.pkg.flagged}
                        </Badge>
                      </div>
                      <div className="space-y-1.5 text-[12px] text-[var(--text-2)]">
                        <div className="flex justify-between">
                          <span>{t.pkg.toneScore}</span>
                          <span className="font-mono tabular-nums text-[var(--text)]">
                            {selected.compliance
                              ? `${Math.round(Number(selected.compliance.tone_score) * 100)}%`
                              : "—"}
                          </span>
                        </div>
                        <div className="flex justify-between">
                          <span>{t.pkg.bannedFound}</span>
                          <span className="text-[var(--text)]">
                            {selected.compliance?.banned_found.length
                              ? selected.compliance.banned_found.join(", ")
                              : t.pkg.none}
                          </span>
                        </div>
                        <div className="flex justify-between">
                          <span>{t.pkg.missingDisclaimers}</span>
                          <span className="text-[var(--text)]">
                            {selected.compliance?.missing_disclaimers.length
                              ? selected.compliance.missing_disclaimers.join(", ")
                              : t.pkg.none}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="space-y-2.5 rounded-[6px] border border-[var(--border)] bg-[var(--canvas)] p-3.5">
                      <span className="text-[12px] font-medium text-[var(--text-2)]">
                        {t.pkg.briefTitle}
                      </span>
                      {firstBrief ? (
                        <div className="space-y-1.5 text-[12px] text-[var(--text-2)]">
                          <div className="flex justify-between">
                            <span>{t.pkg.dimensions}</span>
                            <span className="font-mono tabular-nums text-[var(--text)]">
                              {firstBrief.width}×{firstBrief.height}
                            </span>
                          </div>
                          <div className="flex justify-between">
                            <span>{t.pkg.aiAssisted}</span>
                            <span className="text-[var(--text)]">
                              {firstBrief.ai_assisted
                                ? t.pkg.yesLabeled
                                : t.pkg.noManual}
                            </span>
                          </div>
                          <div className="truncate text-[11px] text-[var(--text-3)]">
                            {firstBrief.asset_license}
                          </div>
                        </div>
                      ) : (
                        <p className="text-[12px] text-[var(--text-3)]">
                          {t.common.empty}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="overflow-hidden rounded-[6px] border border-[var(--border)]">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>{t.pkg.claim}</TableHead>
                          <TableHead>{t.pkg.sourcePath}</TableHead>
                          <TableHead className="text-end">{t.pkg.verification}</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {selected.claims.map((c) => (
                          <TableRow key={c.id}>
                            <TableCell>{c.claim}</TableCell>
                            <TableCell className="font-mono text-[12px] text-[var(--text-2)]">
                              {c.source_path}
                            </TableCell>
                            <TableCell className="text-end">
                              <Badge
                                variant={c.verified ? "success" : "danger"}
                                dotColor={c.verified ? "success" : "danger"}
                              >
                                {c.verified ? t.pkg.verified : t.pkg.unsupported}
                              </Badge>
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>

                  {decisionTrace && decisionTrace.packageId === selected.pkg.id ? (
                    <ExecutionTrace
                      title={t.approvals.traceTitle}
                      steps={decisionTrace.steps}
                      mode={decisionTrace.mode}
                      labels={{
                        liveBadge: t.trace.liveBadge,
                        demoBadge: t.trace.demoBadge,
                        evidence: t.trace.evidence,
                        statusMap: t.trace.statuses,
                      }}
                    />
                  ) : null}

                  {selected.approvals.length > 0 ? (
                    <div className="space-y-2 border-t border-[var(--border)] pt-4">
                      <div className="text-[12px] font-medium text-[var(--text-2)]">
                        {t.approvals.decisionHistory}
                      </div>
                      <div className="space-y-1.5">
                        {selected.approvals.map((app) => (
                          <div
                            key={app.id}
                            className="flex flex-wrap items-center justify-between gap-2 rounded-[6px] border border-[var(--border)] bg-[var(--canvas)] px-3 py-2 text-[12px]"
                          >
                            <div>
                              <span className="font-medium text-[var(--text)]">
                                {app.reviewer_name}
                              </span>{" "}
                              <span className="font-mono text-[var(--accent)]">
                                {app.decision}
                              </span>
                              {app.comment ? ` · ${app.comment}` : ""}
                            </div>
                            <span className="font-mono text-[11px] tabular-nums text-[var(--text-3)]">
                              {new Date(app.decided_at).toLocaleString()}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  ) : null}
                </CardContent>

                <div className="flex flex-wrap items-center justify-between gap-3 rounded-b-[8px] border-t border-[var(--border)] bg-[var(--panel)] px-5 py-3 lg:sticky lg:bottom-0 lg:pe-16">
                  {!user ? (
                    <span className="text-[12px] text-[var(--text-3)]">
                      {t.approvals.signInRequired}
                    </span>
                  ) : (
                    <span className="text-[12px] text-[var(--text-3)]">
                      {t.approvals.reviewerName}: {user.name}
                    </span>
                  )}

                  <div className="flex flex-wrap items-center gap-2">
                    <Button
                      variant="destructive"
                      size="sm"
                      disabled={!user || submitting}
                      onClick={() => {
                        setFeedbackText("");
                        setFeedbackModal({ open: true, decision: "rejected" });
                      }}
                    >
                      <X className="h-3.5 w-3.5" />
                      <span>{t.approvals.reject}</span>
                    </Button>
                    <Button
                      variant="secondary"
                      size="sm"
                      disabled={!user || submitting}
                      onClick={() => {
                        setFeedbackText("");
                        setFeedbackModal({
                          open: true,
                          decision: "changes_requested",
                        });
                      }}
                    >
                      <span>{t.approvals.requestChanges}</span>
                    </Button>
                    <Button
                      size="sm"
                      disabled={!user || submitting}
                      onClick={() => void submitDecision(selected.pkg.id, "approved")}
                    >
                      <Check className="h-3.5 w-3.5" />
                      <span>{t.approvals.approve}</span>
                    </Button>
                  </div>
                </div>
              </Card>
            </div>
          ) : null}
        </div>
      )}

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
              if (!selected) return;
              void submitDecision(
                selected.pkg.id,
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
            />
            <div className="flex justify-end gap-2">
              <Button
                type="button"
                variant="ghost"
                onClick={() =>
                  setFeedbackModal((p) => ({ ...p, open: false }))
                }
              >
                {t.common.cancel}
              </Button>
              <Button
                type="submit"
                variant={
                  feedbackModal.decision === "rejected"
                    ? "destructive"
                    : "default"
                }
                disabled={submitting || feedbackText.trim().length < 3}
              >
                {t.common.save}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}

export default function ApprovalsPage() {
  return (
    <Suspense
      fallback={
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <Skeleton className="h-[460px] lg:col-span-4" />
          <Skeleton className="h-[460px] lg:col-span-8" />
        </div>
      }
    >
      <ApprovalsWorkspace />
    </Suspense>
  );
}
