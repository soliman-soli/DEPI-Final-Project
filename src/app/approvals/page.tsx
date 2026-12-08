"use client";

import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  Check,
  CheckSquare,
  Pencil,
  Search,
  ShieldAlert,
  UserCheck,
  X,
} from "lucide-react";
import "@/app/nexus-review.css";
import { toast } from "sonner";
import { useI18n } from "@/lib/i18n/context";
import { useAuth } from "@/lib/auth/context";
import { isSupabaseBrowserConfigured } from "@/lib/supabase/client";
import { emitStudioRefresh, useRealtimeFeed } from "@/hooks/use-realtime-feed";
import {
  listClientPackagesHydrated,
  recordClientDemoApproval,
  undoClientDemoApproval,
  updateClientDemoVariantBody,
  updateOnboardingState,
} from "@/lib/data/demo-persistence";
import { cn } from "@/lib/utils";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input, Textarea } from "@/components/ui/input";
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
import { ErrorState } from "@/components/studio/error-state";
import { PageHeader } from "@/components/studio/page-header";
import { AnimatedList } from "@/components/react-bits/animated-list";
import { FuseButton } from "@/components/react-bits/fuse-button";
import { HoldButton } from "@/components/react-bits/hold-button";
import { WarmTooltip } from "@/components/react-bits/warm-tooltip";
import type {
  ApprovalDecision,
  ApprovalRecord,
  HydratedPackage,
  PackageStatus,
  Platform,
  PostVariantRecord,
} from "@/lib/supabase/types";
import type { ExecutionTraceStep } from "@/lib/trace/types";

const PLATFORM_LIMITS: Record<Platform, number> = {
  x: 280,
  instagram: 2200,
  linkedin: 3000,
};

const QUEUE_FILTERS = [
  "all",
  "in_review",
  "changes_requested",
  "approved",
  "published",
  "rejected",
] as const;

function ageLabel(iso: string): string {
  const hrs = Math.max(
    1,
    Math.round((Date.now() - new Date(iso).getTime()) / 3600000),
  );
  if (hrs < 24) return `${hrs}h`;
  return `${Math.round(hrs / 24)}d`;
}

function ApprovalsWorkspace() {
  const { t, lang } = useI18n();
  const tr = (en: string, ar: string) => lang === "ar" ? ar : en;
  const { user, signInDemo } = useAuth();
  const searchParams = useSearchParams();
  const requestedPkgId = searchParams.get("package");

  const [packages, setPackages] = useState<HydratedPackage[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const appliedQueryRef = useRef<string | null>(null);
  const lastApprovalRef = useRef<{
    approvalId: string;
    packageId: string;
    previousStatus: PackageStatus;
  } | null>(null);

  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] =
    useState<(typeof QUEUE_FILTERS)[number]>("all");

  const [editingVariantId, setEditingVariantId] = useState<string | null>(null);
  const [draftBody, setDraftBody] = useState("");
  const [savingVariant, setSavingVariant] = useState(false);

  const [decisionTrace, setDecisionTrace] = useState<{
    packageId: string;
    mode: "live" | "fallback" | "unknown";
    decision: ApprovalDecision;
    reviewerName: string;
    steps: ExecutionTraceStep[];
  } | null>(null);

  const [feedbackModal, setFeedbackModal] = useState<{
    open: boolean;
    decision: "changes_requested" | "rejected";
    packageId?: string;
  }>({ open: false, decision: "changes_requested" });
  const [feedbackText, setFeedbackText] = useState("");

  const loadQueue = useCallback(async () => {
    setErrorMsg(null);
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
      const msg = err instanceof Error ? err.message : "Queue load error";
      setErrorMsg(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  }, [requestedPkgId]);

  useEffect(() => {
    void loadQueue();
  }, [loadQueue]);

  useRealtimeFeed(loadQueue);

  const filteredPackages = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return packages.filter((item) => {
      if (statusFilter !== "all" && item.pkg.status !== statusFilter) {
        return false;
      }
      if (!q) return true;
      return (
        item.match.external_id.toLowerCase().includes(q) ||
        item.match.payload.sponsor.toLowerCase().includes(q) ||
        item.match.payload.teams.home.name.toLowerCase().includes(q) ||
        item.match.payload.teams.away.name.toLowerCase().includes(q)
      );
    });
  }, [packages, searchQuery, statusFilter]);

  const selected =
    filteredPackages.find((p) => p.pkg.id === selectedId) ??
    filteredPackages[0] ??
    null;

  const handleSaveVariant = async (
    packageId: string,
    variant: PostVariantRecord,
  ) => {
    const trimmed = draftBody.trim();
    if (!trimmed) return;
    setSavingVariant(true);
    try {
      const editorName = user?.name ?? "Studio Reviewer";
      const res = await fetch(`/api/packages/${encodeURIComponent(packageId)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          variantId: variant.id,
          body: trimmed,
          editorName,
        }),
      });
      const json = (await res.json()) as { error?: string };
      if (!res.ok) throw new Error(json.error || "Failed to update draft");

      if (!isSupabaseBrowserConfigured()) {
        updateClientDemoVariantBody({
          variantId: variant.id,
          packageId,
          body: trimmed,
          editorName,
        });
      }

      setPackages((curr) =>
        curr.map((item) =>
          item.pkg.id === packageId
            ? {
                ...item,
                variants: item.variants.map((v) =>
                  v.id === variant.id
                    ? { ...v, body: trimmed, char_count: trimmed.length }
                    : v,
                ),
              }
            : item,
        ),
      );
      setEditingVariantId(null);
      emitStudioRefresh("variant_edited");
      toast.success(t.approvals.savedCopy);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to save draft");
    } finally {
      setSavingVariant(false);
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

      setDecisionTrace({
        packageId,
        mode: json.mode === "live" || json.mode === "fallback" ? json.mode : "unknown",
        decision,
        reviewerName: savedApproval.reviewer_name,
        steps: Array.isArray(json.steps) ? json.steps : [],
      });

      setFeedbackModal({ open: false, decision: "changes_requested" });
      setFeedbackText("");
      lastApprovalRef.current = {
        approvalId: savedApproval.id,
        packageId,
        previousStatus: prevStatus,
      };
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
      <div className="nexus-approvals-page grid grid-cols-1 gap-6 lg:grid-cols-12">
        <Skeleton className="h-[460px] lg:col-span-4" />
        <Skeleton className="h-[460px] lg:col-span-8" />
      </div>
    );
  }

  const allClaimsVerified = selected
    ? selected.claims.length > 0 && selected.claims.every((c) => c.verified)
    : false;
  const verifiedCount = selected
    ? selected.claims.filter((c) => c.verified).length
    : 0;
  const firstBrief = selected?.briefs[0];

  const renderVariantPane = (
    packageId: string,
    variant: PostVariantRecord | undefined,
    limit: number,
    label: string,
    isRtl: boolean,
  ) => {
    const isEditing = variant ? editingVariantId === variant.id : false;
    const currentLen = isEditing ? draftBody.length : variant?.body.length ?? 0;

    return (
      <div className="nexus-review-post space-y-3">
        <div className="flex items-center justify-between gap-2 text-[12px]">
          <span className="font-medium text-[var(--text-2)]">{label}</span>
          <div className="flex items-center gap-2">
            {variant ? (
              <span
                className={cn(
                  "font-mono text-[11px] tabular-nums",
                  currentLen <= limit ? "text-[var(--text-3)]" : "text-[var(--danger-text)]",
                )}
              >
                {currentLen}/{limit} {t.pkg.chars}
              </span>
            ) : null}
            {variant && !isEditing ? (
              <button
                type="button"
                onClick={() => {
                  setEditingVariantId(variant.id);
                  setDraftBody(variant.body);
                }}
                className="inline-flex cursor-pointer items-center gap-1 rounded-[4px] border border-[var(--border)] px-1.5 py-0.5 text-[11px] text-[var(--text-2)] hover:bg-[var(--hover)] hover:text-[var(--text)]"
              >
                <Pencil className="h-2.5 w-2.5" />
                <span>{t.approvals.editCopy}</span>
              </button>
            ) : null}
          </div>
        </div>

        {variant && <div className="nexus-review-meter" role="meter" aria-label={label} aria-valuemin={0} aria-valuemax={limit} aria-valuenow={Math.min(currentLen, limit)}><span className={currentLen > limit ? "over" : ""} style={{ width: `${Math.min(100, currentLen / limit * 100)}%` }} /></div>}
        {isEditing && variant ? (
          <div className="space-y-2">
            <Textarea
              dir={isRtl ? "rtl" : "ltr"}
              value={draftBody}
              onChange={(e) => setDraftBody(e.target.value)}
              className={cn(
                "min-h-[104px] text-[13px] leading-relaxed",
                isRtl ? "text-right font-[var(--font-arabic)]" : "text-left",
              )}
            />
            <div className="flex justify-end gap-1.5">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                disabled={savingVariant}
                onClick={() => setEditingVariantId(null)}
              >
                {t.common.cancel}
              </Button>
              <Button
                type="button"
                size="sm"
                disabled={savingVariant || !draftBody.trim()}
                onClick={() => void handleSaveVariant(packageId, variant)}
              >
                {t.common.save}
              </Button>
            </div>
          </div>
        ) : (
          <p
            dir={isRtl ? "rtl" : "ltr"}
            className={cn(
              "whitespace-pre-wrap break-words text-[14px] leading-relaxed text-[var(--text)]",
              isRtl ? "text-right font-[var(--font-arabic)]" : "",
            )}
          >
            {variant?.body ?? t.common.empty}
          </p>
        )}
      </div>
    );
  };

  return (
    <div className="nexus-review nexus-approvals-page space-y-6">
      <div className="nexus-review-heading">
      <PageHeader
        title={t.approvals.title}
        subtitle={t.approvals.subtitle}
        actions={
          user ? (
            <Badge variant="success" dotColor="success">
              {t.approvals.reviewerName}: {user.name}
            </Badge>
          ) : (
            <Button size="sm" onClick={() => signInDemo()}>
              <UserCheck className="h-3.5 w-3.5" />
              <span>{t.approvals.signInDemoBtn}</span>
            </Button>
          )
        }
      />

      </div>
      {!errorMsg && <div className="nexus-review-metrics">
        {[
          [tr("Total packages", "إجمالي الحزم"), packages.length],
          [tr("Awaiting review", "بانتظار المراجعة"), packages.filter(p => p.pkg.status === "in_review").length],
          [tr("Changes requested", "مطلوب تعديل"), packages.filter(p => p.pkg.status === "changes_requested").length],
          [tr("Approved or published", "تمت الموافقة أو النشر"), packages.filter(p => p.pkg.status === "approved" || p.pkg.status === "published").length],
        ].map(([label, value]) => <div key={label} className="nexus-review-metric"><span>{label}</span><strong>{value}</strong></div>)}
      </div>}
      {errorMsg ? (
        <ErrorState
          message={errorMsg}
          onRetry={() => void loadQueue()}
          retryLabel={t.common.retry}
        />
      ) : null}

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
        <div className="nexus-review-layout">
          {/* Left Queue Pane */}
          <div className="nexus-review-queue">
            <div className="space-y-2.5 border-b border-[var(--border)] p-3.5">
              <div className="flex items-center justify-between text-[12px] font-medium text-[var(--text-2)]">
                <span>
                  {t.approvals.packagesList} ({filteredPackages.length})
                </span>
              </div>

              <div className="relative">
                <Search className="pointer-events-none absolute start-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--text-3)]" />
                <Input
                  value={searchQuery}
                  onChange={(e) => { setEditingVariantId(null); setSearchQuery(e.target.value); }}
                  placeholder={t.approvals.searchPlaceholder}
                  className="h-8 ps-8 text-xs"
                />
              </div>

              <select className="nexus-review-select" aria-label={tr("Filter packages", "تصفية الحزم")} value={statusFilter} onChange={e => { setEditingVariantId(null); setStatusFilter(e.target.value as (typeof QUEUE_FILTERS)[number]); }}>
                {QUEUE_FILTERS.map(status => <option key={status} value={status}>{status === "all" ? t.common.all : status.replaceAll("_", " ")}</option>)}
              </select>
            </div>

            {filteredPackages.length === 0 ? (
              <div className="p-6 text-center text-xs text-[var(--text-3)]">
                {t.common.empty}
              </div>
            ) : (
              <AnimatedList
                ariaLabel={t.approvals.packagesList}
                items={filteredPackages}
                getKey={(item) => item.pkg.id}
                selectedKey={selected?.pkg.id ?? null}
                onSelect={(item) => {
                  setEditingVariantId(null);
                  setSelectedId(item.pkg.id);
                }}
                renderItem={(item) => (
                  <>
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
                  </>
                )}
              />
            )}
          </div>

          {/* Right Open Review Canvas */}
          {selected ? (
            <div className="nexus-review-canvas">
              <div className="nexus-review-match-head">
                <div>
                  <h2 className="text-[15px] font-semibold text-[var(--text)]">
                    {selected.match.payload.teams.home.name}{" "}
                    {selected.match.payload.teams.home.score} -{" "}
                    {selected.match.payload.teams.away.score}{" "}
                    {selected.match.payload.teams.away.name}
                  </h2>
                  <p className="mt-0.5 font-mono text-[11px] text-[var(--text-3)]">
                    {selected.match.external_id} · {selected.match.payload.sponsor}
                  </p>
                </div>
                <StatusBadge status={selected.pkg.status} />
              </div>

              <div className="nexus-review-score" dir="ltr"><strong>{selected.match.payload.teams.home.tag}</strong><b>{selected.match.payload.teams.home.score} : {selected.match.payload.teams.away.score}</b><strong>{selected.match.payload.teams.away.tag}</strong></div>
              <div className="nexus-review-body divide-y divide-[var(--border)]">
                {/* 3 One-Line Checks (Hairline List) */}
                <div className="divide-y divide-[var(--border)] px-5">
                  <div className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-[12px]">
                    <div className="flex items-center gap-2">
                      <span
                        className={cn(
                          "h-2 w-2 rounded-full",
                          selected.compliance?.passed
                            ? "bg-[var(--success)]"
                            : "bg-[var(--warning)]",
                        )}
                      />
                      <WarmTooltip content="Checks required tags, disclaimers, banned rivals, and tone from your Sponsor Playbook PDF.">
                        <span className="cursor-help border-b border-dotted border-[var(--border-strong)] font-medium text-[var(--text)]">
                          {t.approvals.checkSponsorRules}
                        </span>
                      </WarmTooltip>
                    </div>
                    <span className="text-[var(--text-2)]">
                      {selected.compliance?.passed
                        ? `${t.pkg.passed} · ${Math.round(Number(selected.compliance.tone_score) * 100)}% tone · ${selected.compliance.banned_found.length} banned`
                        : selected.compliance?.notes ?? tr("No check recorded", "لا يوجد تحقق مسجل")}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-[12px]">
                    <div className="flex items-center gap-2">
                      <span
                        className={cn(
                          "h-2 w-2 rounded-full",
                          allClaimsVerified
                            ? "bg-[var(--success)]"
                            : "bg-[var(--danger)]",
                        )}
                      />
                      <WarmTooltip content="Grounding: verifies that every stat and score maps to a field path in the verified match payload.">
                        <span className="cursor-help border-b border-dotted border-[var(--border-strong)] font-medium text-[var(--text)]">
                          {t.approvals.checkFactsGrounded}
                        </span>
                      </WarmTooltip>
                    </div>
                    <span className="font-mono tabular-nums text-[var(--text-2)]">
                      {verifiedCount}/{selected.claims.length} verified
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-[12px]">
                    <div className="flex items-center gap-2">
                      <span className={cn("h-2 w-2 rounded-full", firstBrief ? "bg-[var(--accent)]" : "bg-[var(--warning)]")} />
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

                {/* Bilingual Posts Tabs + Inline Edit */}
                <div className="p-5">
                  <Tabs
                    defaultValue="x"
                    onValueChange={() => setEditingVariantId(null)}
                  >
                    <TabsList className="nexus-review-tabs">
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
                        <TabsContent key={pf} value={pf} className="nexus-review-tab-content">
                          <div className="nexus-review-post-grid">
                            {renderVariantPane(
                              selected.pkg.id,
                              enVar,
                              limit,
                              t.pkg.englishCol,
                              false,
                            )}
                            {renderVariantPane(
                              selected.pkg.id,
                              arVar,
                              limit,
                              t.pkg.arabicCol,
                              true,
                            )}
                          </div>
                        </TabsContent>
                      );
                    })}
                  </Tabs>
                </div>

                {/* Compliance + Design Brief Summary Split */}
                <div className="grid grid-cols-1 divide-y divide-[var(--border)] md:grid-cols-2 md:divide-x md:divide-y-0 rtl:md:divide-x-reverse">
                  <div className="space-y-2.5 p-5">
                    <div className="flex items-center justify-between">
                      <span className="text-[12px] font-medium text-[var(--text-2)]">
                        {t.pkg.complianceTitle}
                      </span>
                      <Badge
                        variant={selected.compliance?.passed ? "success" : "warning"}
                        dotColor={selected.compliance?.passed ? "success" : "warning"}
                      >
                        {selected.compliance ? (selected.compliance.passed ? t.pkg.passed : t.pkg.flagged) : tr("Not recorded", "غير مسجل")}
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
                            : selected.compliance ? t.pkg.none : "—"}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span>{t.pkg.missingDisclaimers}</span>
                        <span className="text-[var(--text)]">
                          {selected.compliance?.missing_disclaimers.length
                            ? selected.compliance.missing_disclaimers.join(", ")
                            : selected.compliance ? t.pkg.none : "—"}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="space-y-2.5 p-5">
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

                {/* Grounded Claims Table */}
                <details className="nexus-review-details" open={selected.claims.some(c => !c.verified) || undefined}>
                  <summary>{t.pkg.groundingTitle} · {verifiedCount}/{selected.claims.length}</summary>
                  <div className="overflow-x-auto">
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
                </details>

                {decisionTrace && decisionTrace.packageId === selected.pkg.id ? (
                  <section className="nexus-decision-receipt" aria-label={tr("Decision receipt", "إيصال القرار")}>
                    <div className="nexus-decision-header">
                      <span className="nexus-decision-icon" data-decision={decisionTrace.decision}>
                        {decisionTrace.decision === "approved" ? <Check aria-hidden="true" /> : decisionTrace.decision === "rejected" ? <X aria-hidden="true" /> : <Pencil aria-hidden="true" />}
                      </span>
                      <div className="nexus-decision-copy">
                        <p className="nexus-decision-eyebrow">{tr("HUMAN REVIEW · DECISION RECEIPT", "المراجعة البشرية · إيصال القرار")}</p>
                        <h3>{decisionTrace.decision === "approved" ? tr("Package approved", "تمت الموافقة على الحزمة") : decisionTrace.decision === "rejected" ? tr("Package rejected", "تم رفض الحزمة") : tr("Changes requested", "تم طلب تعديلات")}</h3>
                        <p>{tr("Reviewer", "المراجع")}: {decisionTrace.reviewerName}</p>
                      </div>
                      <span className="nexus-decision-mode">{decisionTrace.mode === "live" ? t.trace.liveBadge : decisionTrace.mode === "fallback" ? t.trace.demoBadge : tr("Mode not reported", "وضع التنفيذ غير مسجل")}</span>
                    </div>
                    <p className="nexus-decision-note">{tr("This receipt describes the review decision, not AI agent completion or publication.", "هذا الإيصال يوضح قرار المراجعة، وليس اكتمال عمل الوكلاء أو النشر.")}</p>
                    <details className="nexus-decision-details" key={`${decisionTrace.packageId}-${decisionTrace.decision}`}>
                      <summary>
                        <span>{t.approvals.traceTitle}</span>
                        <span className="nexus-decision-count">{decisionTrace.steps.length} {tr("reported steps", "خطوات مسجلة")}</span>
                      </summary>
                      {decisionTrace.steps.length === 0 ? (
                        <p className="nexus-decision-note">{tr("No execution steps were returned.", "لم يتم إرجاع خطوات تنفيذ.")}</p>
                      ) : (
                        <ol className="nexus-decision-timeline">
                          {decisionTrace.steps.map((step, index) => (
                            <li key={`${step.id}-${index}`} data-status={step.status}>
                              <span className="nexus-decision-node" aria-hidden="true">{step.status === "done" ? <Check /> : step.status === "failed" ? <X /> : index + 1}</span>
                              <div className="nexus-decision-step">
                                <div className="nexus-decision-step-head">
                                  <strong>{step.title}</strong>
                                  <span className="nexus-decision-status">{t.trace.statuses[step.status] ?? step.status}</span>
                                </div>
                                <p>{step.layer}{typeof step.durationMs === "number" && Number.isFinite(step.durationMs) && step.durationMs > 0 ? ` · ${step.durationMs} ms` : ""}</p>
                                {step.evidence != null ? (
                                  <details className="nexus-decision-evidence">
                                    <summary>{t.trace.evidence}</summary>
                                    <pre>{JSON.stringify(step.evidence, null, 2)}</pre>
                                  </details>
                                ) : null}
                              </div>
                            </li>
                          ))}
                        </ol>
                      )}
                    </details>
                  </section>
                ) : null}

                {selected.approvals.length > 0 ? (
                  <div className="space-y-2 p-5">
                    <div className="text-[12px] font-medium text-[var(--text-2)]">
                      {t.approvals.decisionHistory}
                    </div>
                    <div className="divide-y divide-[var(--border)] rounded-[6px] border border-[var(--border)]">
                      {selected.approvals.map((app) => (
                        <div
                          key={app.id}
                          className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 text-[12px]"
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
              </div>

              <div className="nexus-review-actions">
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
                    disabled={!user || submitting || savingVariant || !!errorMsg}
                    onClick={() => {
                      setFeedbackText("");
                      setFeedbackModal({ open: true, decision: "rejected", packageId: selected.pkg.id });
                    }}
                  >
                    <X className="h-3.5 w-3.5" />
                    <span>{t.approvals.reject}</span>
                  </Button>
                  <Button
                    variant="secondary"
                    size="sm"
                    disabled={!user || submitting || savingVariant || !!errorMsg}
                    onClick={() => {
                      setFeedbackText("");
                      setFeedbackModal({
                        open: true,
                        decision: "changes_requested",
                        packageId: selected.pkg.id,
                      });
                    }}
                  >
                    <span>{t.approvals.requestChanges}</span>
                  </Button>
                  <FuseButton
                    key={selected.pkg.id}
                    label={t.approvals.approve}
                    undoLabel={t.approvals.undo}
                    icon={<Check className="h-3.5 w-3.5" />}
                    undoWindow={10000}
                    disabled={!user || submitting || savingVariant || !!errorMsg}
                    onCommit={async () => {
                      await submitDecision(selected.pkg.id, "approved");
                    }}
                    onUndo={async () => {
                      const last = lastApprovalRef.current;
                      if (last && last.packageId === selected.pkg.id) {
                        await handleUndo(
                          last.approvalId,
                          last.packageId,
                          last.previousStatus,
                        );
                      }
                    }}
                  />
                </div>
              </div>
            </div>
          ) : <div className="nexus-review-canvas nexus-review-empty">{tr("Select a content package to review", "اختر حزمة محتوى للمراجعة")}</div>}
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
              {feedbackModal.decision === "rejected" ? (
                <HoldButton
                  variant="destructive"
                  holdTime={750}
                  holdingLabel={t.approvals.reject}
                  icon={<X className="h-3.5 w-3.5" />}
                  disabled={submitting || feedbackText.trim().length < 3}
                  onHold={() => {
                    if (!feedbackModal.packageId) return;
                    void submitDecision(feedbackModal.packageId, "rejected", feedbackText);
                  }}
                >
                  {t.approvals.reject}
                </HoldButton>
              ) : (
                <Button
                  type="submit"
                  disabled={submitting || feedbackText.trim().length < 3}
                >
                  {t.common.save}
                </Button>
              )}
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
        <div className="nexus-approvals-page grid grid-cols-1 gap-6 lg:grid-cols-12">
          <Skeleton className="h-[460px] lg:col-span-4" />
          <Skeleton className="h-[460px] lg:col-span-8" />
        </div>
      }
    >
      <ApprovalsWorkspace />
    </Suspense>
  );
}
