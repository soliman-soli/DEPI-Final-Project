"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  CalendarClock,
  Check,
  CheckCheck,
  CheckCircle2,
  Edit3,
  ImageIcon,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  UserCheck,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { useI18n } from "@/lib/i18n/context";
import { useAuth } from "@/lib/auth/context";
import { isSupabaseBrowserConfigured } from "@/lib/supabase/client";
import { isAllowedImageUrl } from "@/lib/outbox/validation";
import { getMatchScore, getMatchTeams } from "@/lib/football/dossier";
import { emitStudioRefresh, useRealtimeFeed } from "@/hooks/use-realtime-feed";
import {
  listClientPackagesHydrated,
  recordClientDemoApproval,
  undoClientDemoApproval,
  updateClientDemoVariantBody,
} from "@/lib/data/demo-persistence";
import type { HydratedPackage, PackageStatus, Platform, PostVariantRecord } from "@/lib/supabase/types";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input, Textarea } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/studio/empty-state";
import { ErrorState } from "@/components/studio/error-state";
import { PageHeader } from "@/components/studio/page-header";
import { StatusBadge } from "@/components/status-badge";
import { FuseButton } from "@/components/react-bits/fuse-button";
import { HoldButton } from "@/components/react-bits/hold-button";

const PLATFORM_LIMITS: Record<Platform, number> = {
  x: 280,
  instagram: 2200,
  linkedin: 3000,
};

const QUEUE_FILTERS = ["all", "in_review", "changes_requested", "approved", "published", "rejected"] as const;

export default function ApprovalsPage() {
  const { t, lang } = useI18n();
  const { user, signInDemo } = useAuth();
  const tr = (en: string, ar: string) => (lang === "ar" ? ar : en);

  const [packages, setPackages] = useState<HydratedPackage[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<(typeof QUEUE_FILTERS)[number]>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [editingVariantId, setEditingVariantId] = useState<string | null>(null);
  const [editDraftText, setEditDraftText] = useState("");
  const [savingVariant, setSavingVariant] = useState(false);

  const [undoActivePkgId, setUndoActivePkgId] = useState<string | null>(null);
  const [lastLocalUndo, setLastLocalUndo] = useState<{ approvalId: string; previousStatus: PackageStatus } | null>(null);
  const [decisionModal, setDecisionModal] = useState<{
    action: "changes_requested" | "rejected";
  } | null>(null);
  const [decisionComment, setDecisionComment] = useState("");
  const [submittingDecision, setSubmittingDecision] = useState(false);

  const [approveAllMatchId, setApproveAllMatchId] = useState<string | null>(null);
  const [approvingAll, setApprovingAll] = useState(false);

  const loadPackages = useCallback(async () => {
    setErrorMsg(null);
    try {
      if (!isSupabaseBrowserConfigured()) {
        const items = listClientPackagesHydrated();
        setPackages(items);
        setSelectedId((prev) => prev ?? items[0]?.pkg.id ?? null);
        setLoading(false);
        return;
      }

      const res = await fetch("/api/packages", { cache: "no-store" });
      if (!res.ok) throw new Error("Failed to load approvals queue");
      const json = await res.json();
      const items: HydratedPackage[] = json.items ?? [];
      setPackages(items);
      setSelectedId((prev) =>
        prev && items.some((i) => i.pkg.id === prev) ? prev : items[0]?.pkg.id ?? null
      );
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Failed to load queue";
      setErrorMsg(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadPackages();
  }, [loadPackages]);

  useRealtimeFeed(loadPackages);

  const filteredPackages = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return packages
      .filter((item) => statusFilter === "all" || item.pkg.status === statusFilter)
      .filter((item) => {
        if (!q) return true;
        const { home, away } = getMatchTeams(item.match.payload);
        return `${home.name} ${away.name} ${item.match.external_id} ${item.match.payload.sponsor} ${item.moment?.title ?? ""}`
          .toLowerCase()
          .includes(q);
      })
      .sort((a, b) =>
        (a.moment?.scheduled_for ?? a.pkg.created_at).localeCompare(
          b.moment?.scheduled_for ?? b.pkg.created_at
        )
      );
  }, [packages, statusFilter, searchQuery]);

  const groupedByMatch = useMemo(() => {
    const groups = new Map<
      string,
      { matchId: string; title: string; externalId: string; items: HydratedPackage[] }
    >();
    for (const item of filteredPackages) {
      const key = item.match.id;
      if (!groups.has(key)) {
        const { home, away } = getMatchTeams(item.match.payload);
        groups.set(key, {
          matchId: item.match.id,
          title: `${home.name} vs ${away.name}`,
          externalId: item.match.external_id,
          items: [],
        });
      }
      groups.get(key)!.items.push(item);
    }
    return Array.from(groups.values());
  }, [filteredPackages]);

  const selected =
    filteredPackages.find((p) => p.pkg.id === selectedId) ?? filteredPackages[0] ?? null;

  const isLockedApproved =
    selected?.pkg.status === "approved" || selected?.pkg.status === "published";
  const showUndoActive = Boolean(selected) && undoActivePkgId === selected?.pkg.id;
  const hideActionsForApproved = Boolean(isLockedApproved) && !showUndoActive;

  const pendingInSelectedMatch = useMemo(() => {
    if (!selected) return [];
    return packages.filter(
      (p) =>
        p.match.id === selected.match.id &&
        p.pkg.status !== "approved" &&
        p.pkg.status !== "published" &&
        p.pkg.status !== "rejected"
    );
  }, [packages, selected]);

  const handleSaveVariant = async (packageId: string, variantId: string) => {
    if (!editDraftText.trim()) return;
    setSavingVariant(true);
    try {
      if (!isSupabaseBrowserConfigured()) {
        updateClientDemoVariantBody({
          packageId,
          variantId,
          body: editDraftText.trim(),
          editorName: user?.name ?? "Studio Reviewer",
        });
      } else {
        const res = await fetch(`/api/packages/${packageId}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            variantId,
            body: editDraftText.trim(),
            editorName: user?.name ?? "Studio Reviewer",
          }),
        });
        const json = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(json.error || "Failed to save copy");
      }
      toast.success(t.approvals.savedCopy);
      setEditingVariantId(null);
      emitStudioRefresh("variant_edited");
      await loadPackages();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to save variant");
    } finally {
      setSavingVariant(false);
    }
  };

  const handleApprove = async () => {
    if (!selected || !user) {
      toast.error(t.approvals.signInRequired);
      return;
    }
    setSubmittingDecision(true);
    try {
      if (!isSupabaseBrowserConfigured()) {
        const approvalId = `app-${Date.now()}`;
        const previousStatus = selected.pkg.status;
        recordClientDemoApproval({
          approval: {
            id: approvalId,
            package_id: selected.pkg.id,
            reviewer_id: user.id,
            reviewer_name: user.name,
            decision: "approved",
            comment: "Approved in Portal",
            decided_at: new Date().toISOString(),
          },
          packageId: selected.pkg.id,
          decision: "approved",
          reviewerName: user.name,
          comment: "Approved in Portal",
        });
        setLastLocalUndo({ approvalId, previousStatus });
      } else {
        const res = await fetch("/api/approvals", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            package_id: selected.pkg.id,
            decision: "approved",
            reviewer_name: user.name,
            comment: "Approved in Portal",
          }),
        });
        const json = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(json.error || "Approval failed");
      }
      setUndoActivePkgId(selected.pkg.id);
      toast.success(tr("Moment approved", "تم اعتماد اللحظة"));
      emitStudioRefresh("approval_changed");
      await loadPackages();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Approval failed");
    } finally {
      setSubmittingDecision(false);
    }
  };

  const handleUndoApprove = async () => {
    if (!selected || !user) return;
    try {
      if (!isSupabaseBrowserConfigured()) {
        if (lastLocalUndo) {
          undoClientDemoApproval({
            approvalId: lastLocalUndo.approvalId,
            packageId: selected.pkg.id,
            previousStatus: lastLocalUndo.previousStatus,
          });
          setLastLocalUndo(null);
        }
      } else {
        await fetch("/api/approvals", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            package_id: selected.pkg.id,
            reviewer_name: user.name,
          }),
        });
      }
      setUndoActivePkgId(null);
      toast.info(tr("Approval undone", "تم التراجع عن الاعتماد"));
      emitStudioRefresh("approval_undone");
      await loadPackages();
    } catch {
      toast.error("Failed to undo approval");
    }
  };

  const handleSubmitModalDecision = async () => {
    if (!selected || !decisionModal || !user) return;
    if (decisionComment.trim().length < 3) {
      toast.error(t.approvals.commentRequired);
      return;
    }
    setSubmittingDecision(true);
    try {
      if (!isSupabaseBrowserConfigured()) {
        recordClientDemoApproval({
          approval: {
            id: `app-${Date.now()}`,
            package_id: selected.pkg.id,
            reviewer_id: user.id,
            reviewer_name: user.name,
            decision: decisionModal.action,
            comment: decisionComment.trim(),
            decided_at: new Date().toISOString(),
          },
          packageId: selected.pkg.id,
          decision: decisionModal.action,
          reviewerName: user.name,
          comment: decisionComment.trim(),
        });
      } else {
        const res = await fetch("/api/approvals", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            package_id: selected.pkg.id,
            decision: decisionModal.action,
            reviewer_name: user.name,
            comment: decisionComment.trim(),
          }),
        });
        const json = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(json.error || "Failed to record decision");
      }
      setDecisionModal(null);
      setDecisionComment("");
      toast.success(
        decisionModal.action === "changes_requested"
          ? tr("Sent to n8n moment-revise", "تم إرسال التعديلات إلى n8n")
          : tr("Package rejected", "تم رفض الحزمة")
      );
      emitStudioRefresh("approval_changed");
      await loadPackages();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to save decision");
    } finally {
      setSubmittingDecision(false);
    }
  };

  const handleApproveAllMatch = async () => {
    if (!approveAllMatchId || !user) return;
    const targets = packages.filter(
      (p) =>
        p.match.id === approveAllMatchId &&
        p.pkg.status !== "approved" &&
        p.pkg.status !== "published" &&
        p.pkg.status !== "rejected"
    );
    if (targets.length === 0) {
      setApproveAllMatchId(null);
      return;
    }

    setApprovingAll(true);
    let approvedCount = 0;
    try {
      for (const item of targets) {
        if (!isSupabaseBrowserConfigured()) {
          recordClientDemoApproval({
            approval: {
              id: `app-${Date.now()}-${approvedCount}`,
              package_id: item.pkg.id,
              reviewer_id: user.id,
              reviewer_name: user.name,
              decision: "approved",
              comment: "Batch approved per match in Portal",
              decided_at: new Date().toISOString(),
            },
            packageId: item.pkg.id,
            decision: "approved",
            reviewerName: user.name,
            comment: "Batch approved per match in Portal",
          });
          approvedCount += 1;
        } else {
          const res = await fetch("/api/approvals", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              package_id: item.pkg.id,
              decision: "approved",
              reviewer_name: user.name,
              comment: "Batch approved per match in Portal",
            }),
          });
          if (res.ok) approvedCount += 1;
        }
      }
      toast.success(
        tr(
          `Approved ${approvedCount} moment packages`,
          `تم اعتماد ${approvedCount} لحظات`
        )
      );
      setApproveAllMatchId(null);
      emitStudioRefresh("approval_batch");
      await loadPackages();
    } catch {
      toast.error("Failed during batch approval");
    } finally {
      setApprovingAll(false);
    }
  };

  const renderVariantCard = (variant: PostVariantRecord | undefined, label: string, isArabic: boolean, limit: number) => {
    const body = variant?.body ?? "";
    const isEditing = variant && editingVariantId === variant.id;
    const currentLen = isEditing ? editDraftText.length : body.length;

    return (
      <div className="space-y-2.5 rounded-lg border border-[var(--border)] bg-[var(--elevated)] p-3.5">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-semibold text-[var(--text)]">{label}</span>
          <div className="flex items-center gap-2">
            <span
              className={`font-mono text-[11px] ${
                currentLen > limit ? "text-[var(--danger-text)]" : "text-[var(--text-3)]"
              }`}
            >
              {currentLen}/{limit} {t.pkg.chars}
            </span>
            {variant && !isLockedApproved && !isEditing && (
              <Button
                size="sm"
                variant="ghost"
                onClick={() => {
                  setEditingVariantId(variant.id);
                  setEditDraftText(variant.body);
                }}
              >
                <Edit3 className="h-3 w-3" />
                <span>{t.approvals.editCopy}</span>
              </Button>
            )}
          </div>
        </div>

        <div className="h-1 w-full overflow-hidden rounded-full bg-[var(--border)]">
          <div
            className={`h-full rounded-full ${
              currentLen > limit ? "bg-[var(--danger)]" : "bg-[var(--primary)]"
            }`}
            style={{ width: `${Math.min(100, (currentLen / limit) * 100)}%` }}
          />
        </div>

        {isEditing ? (
          <div className="space-y-2">
            <Textarea
              dir={isArabic ? "rtl" : "ltr"}
              value={editDraftText}
              onChange={(e) => setEditDraftText(e.target.value)}
            />
            <div className="flex justify-end gap-2">
              <Button size="sm" variant="ghost" onClick={() => setEditingVariantId(null)}>
                {t.common.cancel}
              </Button>
              <Button
                size="sm"
                disabled={savingVariant || !selected}
                onClick={() => selected && variant && void handleSaveVariant(selected.pkg.id, variant.id)}
              >
                {t.common.save}
              </Button>
            </div>
          </div>
        ) : (
          <p
            dir={isArabic ? "rtl" : "ltr"}
            className="whitespace-pre-wrap text-[13px] leading-relaxed text-[var(--text)]"
          >
            {body || "—"}
          </p>
        )}
      </div>
    );
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title={t.approvals.title}
        subtitle={t.approvals.subtitle}
        actions={
          !user ? (
            <Button size="sm" onClick={() => signInDemo()}>
              <UserCheck className="h-4 w-4" />
              <span>{t.approvals.signInDemoBtn}</span>
            </Button>
          ) : (
            <div className="flex items-center gap-2 rounded-md border border-[var(--border)] bg-[var(--panel)] px-3 py-1.5 text-xs">
              <UserCheck className="h-3.5 w-3.5 text-[var(--success-text)]" />
              <span className="text-[var(--text-2)]">{t.approvals.reviewerName}:</span>
              <strong className="text-[var(--text)]">{user.name}</strong>
            </div>
          )
        }
      />

      {!user && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[var(--warning)]/40 bg-[var(--panel)] px-4 py-3 text-xs text-[var(--text-2)]">
          <span>{t.approvals.signInRequired}</span>
          <Button size="sm" variant="secondary" onClick={() => signInDemo()}>
            {t.approvals.signInDemoBtn}
          </Button>
        </div>
      )}

      {errorMsg ? (
        <ErrorState message={errorMsg} onRetry={loadPackages} retryLabel={t.common.retry} />
      ) : loading ? (
        <Skeleton className="h-96 w-full" />
      ) : packages.length === 0 ? (
        <EmptyState icon={<CheckCircle2 className="h-4 w-4" />} message={t.approvals.emptyQueue} />
      ) : (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Left Queue Grouped by Match */}
          <Card className="lg:col-span-4">
            <CardHeader className="space-y-3 border-b border-[var(--border)]">
              <div className="flex items-center justify-between">
                <CardTitle className="text-sm">{t.approvals.packagesList}</CardTitle>
                <span className="font-mono text-xs text-[var(--text-3)]">
                  {filteredPackages.length}
                </span>
              </div>
              <Input
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={t.approvals.searchPlaceholder}
              />
              <select
                aria-label="Filter status"
                value={statusFilter}
                onChange={(e) => {
                  setEditingVariantId(null);
                  setStatusFilter(e.target.value as (typeof QUEUE_FILTERS)[number]);
                }}
                className="flex h-9 w-full rounded-[6px] border border-[var(--border-strong)] bg-[var(--panel)] px-3 text-[13px] text-[var(--text)]"
              >
                {QUEUE_FILTERS.map((f) => (
                  <option key={f} value={f}>
                    {f === "all" ? t.common.all : f.replace(/_/g, " ")}
                  </option>
                ))}
              </select>
            </CardHeader>

            <CardContent className="max-h-[70vh] space-y-4 overflow-y-auto p-3">
              {groupedByMatch.map((group) => (
                <div key={group.matchId} className="space-y-1.5">
                  <div className="flex items-center justify-between px-2 text-[11px] font-semibold text-[var(--text-3)]">
                    <span className="truncate">{group.title}</span>
                    <span className="font-mono">{group.externalId}</span>
                  </div>
                  <div className="space-y-1.5">
                    {group.items.map((item) => {
                      const active = selected?.pkg.id === item.pkg.id;
                      return (
                        <button
                          key={item.pkg.id}
                          type="button"
                          onClick={() => {
                            setEditingVariantId(null);
                            setSelectedId(item.pkg.id);
                          }}
                          className={`w-full rounded-md border p-3 text-start transition-colors cursor-pointer ${
                            active
                              ? "border-[var(--primary)] bg-[var(--elevated)]"
                              : "border-[var(--border)] bg-[var(--panel)] hover:bg-[var(--hover)]"
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-1.5">
                              <Badge variant="outline">{item.moment?.kind ?? "moment"}</Badge>
                              {typeof item.moment?.minute === "number" && (
                                <span className="font-mono text-[11px] font-semibold text-[var(--accent)]">
                                  {item.moment.minute}&apos;
                                </span>
                              )}
                            </div>
                            <StatusBadge status={item.pkg.status} />
                          </div>
                          <div className="mt-1.5 truncate text-xs font-semibold text-[var(--text)]">
                            {item.moment?.title ?? item.match.external_id}
                          </div>
                          {item.moment?.scheduled_for && (
                            <div className="mt-1 font-mono text-[10px] text-[var(--text-3)]">
                              {new Date(item.moment.scheduled_for).toLocaleString()}
                            </div>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>

          {/* Right Detail & Actions */}
          <div className="space-y-4 lg:col-span-8">
            {selected ? (
              <Card>
                <CardHeader className="space-y-3 border-b border-[var(--border)]">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="space-y-1">
                      {(() => {
                        const { home, away } = getMatchTeams(selected.match.payload);
                        const score = getMatchScore(selected.match.payload);
                        return (
                          <div className="text-base font-semibold text-[var(--text)]">
                            {home.name} {score.home} - {score.away} {away.name}
                          </div>
                        );
                      })()}
                      <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--text-2)]">
                        <span className="font-mono">{selected.match.external_id}</span>
                        <span>·</span>
                        <span>{selected.match.payload.sponsor}</span>
                        {selected.moment?.kind && (
                          <Badge variant="outline">{selected.moment.kind}</Badge>
                        )}
                        {typeof selected.moment?.minute === "number" && (
                          <Badge variant="accent">{selected.moment.minute}&apos;</Badge>
                        )}
                        {selected.pkg.rewrite_rounds > 0 && (
                          <Badge variant="warning">
                            {t.approvals.rewriteRounds}: {selected.pkg.rewrite_rounds}
                          </Badge>
                        )}
                      </div>
                      <div className="text-sm font-medium text-[var(--text)]">
                        {selected.moment?.title ?? selected.match.external_id}
                      </div>
                      {selected.moment?.scheduled_for && (
                        <div className="flex items-center gap-1.5 font-mono text-xs text-[var(--text-3)]">
                          <CalendarClock className="h-3.5 w-3.5 text-[var(--accent)]" />
                          <span>
                            {t.approvals.scheduledFor}:{" "}
                            {new Date(selected.moment.scheduled_for).toLocaleString()}
                          </span>
                        </div>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <StatusBadge status={selected.pkg.status} />
                      {pendingInSelectedMatch.length > 1 && user && (
                        <Button
                          size="sm"
                          variant="secondary"
                          onClick={() => setApproveAllMatchId(selected.match.id)}
                        >
                          <CheckCheck className="h-3.5 w-3.5 text-[var(--accent)]" />
                          <span>
                            {t.approvals.approveAllMatch} ({pendingInSelectedMatch.length})
                          </span>
                        </Button>
                      )}
                    </div>
                  </div>
                </CardHeader>

                <CardContent className="space-y-6 p-5">
                  {/* AI Illustration + Disclosure */}
                  {selected.moment && (
                    <div className="space-y-2 rounded-lg border border-[var(--border)] bg-[var(--elevated)] p-3.5">
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                        <span className="inline-flex items-center gap-1.5 font-medium text-[var(--text)]">
                          <Sparkles className="h-3.5 w-3.5 text-[var(--accent)]" />
                          <span>{t.approvals.aiLabel}</span>
                        </span>
                        <Badge variant="outline">
                          {selected.briefs[0]?.ai_assisted
                            ? t.pkg.yesLabeled
                            : t.pkg.noManual}
                        </Badge>
                      </div>
                      {isAllowedImageUrl(selected.moment.image_url) ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={selected.moment.image_url!}
                          alt={selected.moment.title ?? "Moment illustration"}
                          className="aspect-video w-full rounded-md border border-[var(--border)] object-cover"
                        />
                      ) : (
                        <div className="flex h-36 items-center justify-center gap-2 rounded-md border border-dashed border-[var(--border-strong)] bg-[var(--panel)] text-xs text-[var(--text-3)]">
                          <ImageIcon className="h-4 w-4" />
                          <span>{t.approvals.generatingImage}</span>
                        </div>
                      )}
                    </div>
                  )}

                  {/* Platform Variants */}
                  <Tabs defaultValue="x">
                    <TabsList>
                      <TabsTrigger value="x">{t.pkg.platforms.x}</TabsTrigger>
                      <TabsTrigger value="instagram">{t.pkg.platforms.instagram}</TabsTrigger>
                      <TabsTrigger value="linkedin">{t.pkg.platforms.linkedin}</TabsTrigger>
                    </TabsList>
                    {(["x", "instagram", "linkedin"] as const).map((pf) => {
                      const enVar = selected.variants.find(
                        (v) => v.platform === pf && v.language === "en"
                      );
                      const arVar = selected.variants.find(
                        (v) => v.platform === pf && v.language === "ar-eg"
                      );
                      return (
                        <TabsContent key={pf} value={pf}>
                          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                            {renderVariantCard(enVar, t.pkg.englishCol, false, PLATFORM_LIMITS[pf])}
                            {renderVariantCard(arVar, t.pkg.arabicCol, true, PLATFORM_LIMITS[pf])}
                          </div>
                        </TabsContent>
                      );
                    })}
                  </Tabs>

                  {/* Compliance & IP Summary */}
                  <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                    <div className="space-y-2 rounded-lg border border-[var(--border)] bg-[var(--elevated)] p-3.5 text-xs">
                      <div className="flex items-center justify-between font-semibold text-[var(--text)]">
                        <span className="flex items-center gap-1.5">
                          <ShieldCheck className="h-3.5 w-3.5 text-[var(--accent)]" />
                          <span>{t.pkg.complianceTitle}</span>
                        </span>
                        <Badge variant={selected.compliance?.passed ? "success" : "warning"}>
                          {selected.compliance
                            ? selected.compliance.passed
                              ? t.pkg.passed
                              : t.pkg.flagged
                            : tr("Not recorded", "غير مسجل")}
                        </Badge>
                      </div>
                      <div className="flex justify-between text-[var(--text-2)]">
                        <span>{t.pkg.toneScore}</span>
                        <span className="font-mono">
                          {selected.compliance
                            ? `${Math.round(Number(selected.compliance.tone_score) * 100)}%`
                            : "—"}
                        </span>
                      </div>
                      <div className="flex justify-between text-[var(--text-2)]">
                        <span>{t.pkg.bannedFound}</span>
                        <span>
                          {selected.compliance?.banned_found.length
                            ? selected.compliance.banned_found.join(", ")
                            : t.pkg.none}
                        </span>
                      </div>
                      <div className="flex justify-between text-[var(--text-2)]">
                        <span>{t.pkg.missingDisclaimers}</span>
                        <span>
                          {selected.compliance?.missing_disclaimers.length
                            ? selected.compliance.missing_disclaimers.join(", ")
                            : t.pkg.none}
                        </span>
                      </div>
                    </div>

                    <div className="space-y-2 rounded-lg border border-[var(--border)] bg-[var(--elevated)] p-3.5 text-xs">
                      <div className="font-semibold text-[var(--text)]">{t.pkg.briefTitle}</div>
                      <div className="flex justify-between text-[var(--text-2)]">
                        <span>{t.pkg.dimensions}</span>
                        <span className="font-mono">
                          {selected.briefs[0]
                            ? `${selected.briefs[0].width}×${selected.briefs[0].height}`
                            : "—"}
                        </span>
                      </div>
                      <div className="flex justify-between text-[var(--text-2)]">
                        <span>{t.pkg.aiAssisted}</span>
                        <span>
                          {selected.briefs[0]?.ai_assisted ? t.pkg.yesLabeled : t.pkg.noManual}
                        </span>
                      </div>
                      <div className="flex justify-between text-[var(--text-2)]">
                        <span>{t.pkg.assetLicense}</span>
                        <span>{selected.briefs[0]?.asset_license ?? "—"}</span>
                      </div>
                    </div>
                  </div>

                  {/* Grounded Claims */}
                  {selected.claims.length > 0 && (
                    <div className="overflow-hidden rounded-lg border border-[var(--border)]">
                      <Table>
                        <TableHeader>
                          <TableRow>
                            <TableHead>{t.pkg.claim}</TableHead>
                            <TableHead>{t.pkg.sourcePath}</TableHead>
                            <TableHead>{t.pkg.verification}</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {selected.claims.map((c) => (
                            <TableRow key={c.id}>
                              <TableCell>{c.claim}</TableCell>
                              <TableCell className="font-mono text-xs">{c.source_path}</TableCell>
                              <TableCell>
                                <Badge variant={c.verified ? "success" : "danger"}>
                                  {c.verified ? t.pkg.verified : t.pkg.unsupported}
                                </Badge>
                              </TableCell>
                            </TableRow>
                          ))}
                        </TableBody>
                      </Table>
                    </div>
                  )}

                  {/* Decision History */}
                  {selected.approvals.length > 0 && (
                    <div className="space-y-2">
                      <div className="text-xs font-semibold text-[var(--text-2)]">
                        {t.approvals.decisionHistory}
                      </div>
                      <div className="space-y-2">
                        {selected.approvals.map((ap) => (
                          <div
                            key={ap.id}
                            className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-[var(--border)] bg-[var(--elevated)] px-3 py-2 text-xs"
                          >
                            <div>
                              <strong className="text-[var(--text)]">{ap.reviewer_name}</strong>{" "}
                              <span className="font-medium text-[var(--accent)]">
                                {ap.decision.replace(/_/g, " ")}
                              </span>
                              {ap.comment ? ` · ${ap.comment}` : ""}
                            </div>
                            <span className="font-mono text-[11px] text-[var(--text-3)]">
                              {new Date(ap.decided_at).toLocaleString()}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Action Bar */}
                  <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border)] pt-4">
                    <div className="text-xs text-[var(--text-2)]">
                      {t.approvals.reviewerName}:{" "}
                      <strong className="text-[var(--text)]">
                        {user?.name ?? tr("Not signed in", "غير مسجل")}
                      </strong>
                    </div>

                    {hideActionsForApproved ? (
                      <div className="inline-flex items-center gap-1.5 rounded-md border border-[var(--success)]/40 bg-[var(--elevated)] px-3 py-1.5 text-xs font-medium text-[var(--success-text)]">
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        <span>
                          {selected.pkg.status === "published"
                            ? t.approvals.publishedLocked
                            : t.approvals.approvedLocked}
                        </span>
                      </div>
                    ) : (
                      <div className="flex flex-wrap items-center gap-2">
                        <FuseButton
                          label={t.approvals.approve}
                          undoLabel={t.approvals.undo}
                          icon={<Check className="h-3.5 w-3.5" />}
                          disabled={submittingDecision || !user}
                          onCommit={() => void handleApprove()}
                          onUndo={() => void handleUndoApprove()}
                          onExpire={() => setUndoActivePkgId(null)}
                        />
                        {!showUndoActive && (
                          <>
                            <Button
                              size="sm"
                              variant="secondary"
                              disabled={submittingDecision || !user}
                              onClick={() => setDecisionModal({ action: "changes_requested" })}
                            >
                              <RotateCcw className="h-3.5 w-3.5" />
                              <span>{t.approvals.requestChanges}</span>
                            </Button>
                            <HoldButton
                              variant="destructive"
                              icon={<X className="h-3.5 w-3.5" />}
                              disabled={submittingDecision || !user}
                              onHold={() => setDecisionModal({ action: "rejected" })}
                            >
                              {t.approvals.reject}
                            </HoldButton>
                          </>
                        )}
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>
            ) : null}
          </div>
        </div>
      )}

      {/* Request Changes / Reject Modal */}
      <Dialog open={Boolean(decisionModal)} onOpenChange={(open) => !open && setDecisionModal(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {decisionModal?.action === "changes_requested"
                ? t.approvals.requestChanges
                : t.approvals.reject}
            </DialogTitle>
            <DialogDescription>{t.approvals.commentRequired}</DialogDescription>
          </DialogHeader>
          <Textarea
            value={decisionComment}
            onChange={(e) => setDecisionComment(e.target.value)}
            placeholder={
              decisionModal?.action === "changes_requested"
                ? t.approvals.commentPlaceholder
                : t.approvals.reasonPlaceholder
            }
          />
          <div className="mt-4 flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setDecisionModal(null)}>
              {t.common.cancel}
            </Button>
            <Button disabled={submittingDecision} onClick={() => void handleSubmitModalDecision()}>
              {t.common.save}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Approve All Moments Confirmation Modal */}
      <Dialog
        open={Boolean(approveAllMatchId)}
        onOpenChange={(open) => !open && setApproveAllMatchId(null)}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 text-[var(--accent)]" />
              <span>{t.approvals.approveAllConfirmTitle}</span>
            </DialogTitle>
            <DialogDescription>{t.approvals.approveAllConfirmDesc}</DialogDescription>
          </DialogHeader>
          <div className="mt-4 flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setApproveAllMatchId(null)}>
              {t.common.cancel}
            </Button>
            <Button disabled={approvingAll} onClick={() => void handleApproveAllMatch()}>
              {approvingAll ? t.common.loading : t.approvals.confirmApproveAll}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
