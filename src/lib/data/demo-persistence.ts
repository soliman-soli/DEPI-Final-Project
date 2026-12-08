"use client";

import { cloneInitialStore, type StudioMemoryStore } from "@/lib/data/mock-store";
import { inferOutputMode } from "@/lib/outbox/helpers";
import type { OutboxEventRecord, OutputMode } from "@/lib/outbox/types";
import type {
  ApprovalDecision,
  ApprovalRecord,
  AuditLogRecord,
  ContentPackageRecord,
  HydratedPackage,
  MatchRecord,
  PackageStatus,
  PlaybookChunkRecord,
  SponsorRecord,
} from "@/lib/supabase/types";

const DEMO_DB_KEY = "matchday-studio:demo-db:v2";
const ONBOARDING_KEY = "matchday-studio:onboarding:v2";

export interface OnboardingState {
  dismissed: boolean;
  importedMatch: boolean;
  storyGenerated: boolean;
  approved: boolean;
}

export function getClientDemoStore(): StudioMemoryStore {
  if (typeof window === "undefined") return cloneInitialStore();
  const raw = window.localStorage.getItem(DEMO_DB_KEY);
  if (!raw) {
    const initial = cloneInitialStore();
    window.localStorage.setItem(DEMO_DB_KEY, JSON.stringify(initial));
    return initial;
  }
  try {
    const parsed = JSON.parse(raw) as StudioMemoryStore;
    if (!Array.isArray(parsed.moments)) parsed.moments = [];
    if (!Array.isArray(parsed.outboxEvents)) parsed.outboxEvents = [];
    return parsed;
  } catch {
    const initial = cloneInitialStore();
    window.localStorage.setItem(DEMO_DB_KEY, JSON.stringify(initial));
    return initial;
  }
}

export function saveClientDemoStore(store: StudioMemoryStore): void {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(DEMO_DB_KEY, JSON.stringify(store));
}

export function resetClientDemoStore(): StudioMemoryStore {
  const initial = cloneInitialStore();
  saveClientDemoStore(initial);
  if (typeof window !== "undefined") {
    window.localStorage.removeItem(ONBOARDING_KEY);
  }
  return initial;
}

export function getOnboardingState(): OnboardingState {
  if (typeof window === "undefined") {
    return { dismissed: false, importedMatch: false, storyGenerated: false, approved: false };
  }
  const raw = window.localStorage.getItem(ONBOARDING_KEY);
  if (!raw) {
    return { dismissed: false, importedMatch: false, storyGenerated: false, approved: false };
  }
  try {
    return JSON.parse(raw) as OnboardingState;
  } catch {
    return { dismissed: false, importedMatch: false, storyGenerated: false, approved: false };
  }
}

export function updateOnboardingState(patch: Partial<OnboardingState>): OnboardingState {
  const next = { ...getOnboardingState(), ...patch };
  if (typeof window !== "undefined") {
    window.localStorage.setItem(ONBOARDING_KEY, JSON.stringify(next));
  }
  return next;
}

export function hydrateClientPackage(
  store: StudioMemoryStore,
  pkgId: string,
): HydratedPackage | null {
  const pkg = store.packages.find((p) => p.id === pkgId);
  if (!pkg) return null;
  const match = store.matches.find((m) => m.id === pkg.match_id);
  if (!match) return null;
  return {
    pkg,
    match,
    moment: store.moments.find((m) => m.package_id === pkg.id) ?? null,
    variants: store.variants.filter((v) => v.package_id === pkg.id),
    compliance: store.compliance.find((c) => c.package_id === pkg.id) ?? null,
    claims: store.claims.filter((c) => c.package_id === pkg.id),
    briefs: store.briefs.filter((b) => b.package_id === pkg.id),
    approvals: store.approvals
      .filter((a) => a.package_id === pkg.id)
      .sort((a, b) => b.decided_at.localeCompare(a.decided_at)),
    publishLogs: store.publishLogs.filter((pl) => pl.package_id === pkg.id),
  };
}

export function listClientPackagesHydrated(): HydratedPackage[] {
  const store = getClientDemoStore();
  return [...store.packages]
    .sort((a, b) => b.created_at.localeCompare(a.created_at))
    .map((p) => hydrateClientPackage(store, p.id))
    .filter((x): x is HydratedPackage => x !== null);
}

export function listClientMatchesWithPackages(): Array<{
  match: MatchRecord;
  packages: ContentPackageRecord[];
}> {
  const store = getClientDemoStore();
  return [...store.matches]
    .sort((a, b) => b.created_at.localeCompare(a.created_at))
    .map((match) => ({
      match,
      packages: store.packages.filter((p) => p.match_id === match.id),
    }));
}

export function getClientMatchDetail(matchId: string): {
  match: MatchRecord | null;
  pkg: ContentPackageRecord | null;
  packages: HydratedPackage[];
} {
  const store = getClientDemoStore();
  const match = store.matches.find((m) => m.id === matchId) ?? null;
  if (!match) return { match: null, pkg: null, packages: [] };
  const pkgs = store.packages.filter((p) => p.match_id === match.id);
  const hydrated = pkgs
    .map((p) => hydrateClientPackage(store, p.id))
    .filter((x): x is HydratedPackage => x !== null);
  return {
    match,
    pkg: pkgs[0] ?? null,
    packages: hydrated,
  };
}

export function recordClientDemoApproval(input: {
  approval: ApprovalRecord;
  packageId: string;
  decision: ApprovalDecision;
  reviewerName: string;
  comment: string;
}): void {
  const store = getClientDemoStore();
  const statusMap: Record<ApprovalDecision, PackageStatus> = {
    approved: "approved",
    changes_requested: "changes_requested",
    rejected: "rejected",
  };
  store.approvals.unshift(input.approval);
  const pkg = store.packages.find((p) => p.id === input.packageId);
  if (pkg) {
    pkg.status = statusMap[input.decision];
  }
  store.auditLogs.unshift({
    id: `audit-${Date.now()}`,
    actor: input.reviewerName,
    action: `approval.${input.decision}`,
    entity: "content_packages",
    entity_id: input.packageId,
    meta: { comment: input.comment, channel: "Match-Day Studio Portal" },
    at: new Date().toISOString(),
  });
  saveClientDemoStore(store);
}

export function undoClientDemoApproval(input: {
  approvalId: string;
  packageId: string;
  previousStatus: PackageStatus;
}): void {
  const store = getClientDemoStore();
  store.approvals = store.approvals.filter((a) => a.id !== input.approvalId);
  const pkg = store.packages.find((p) => p.id === input.packageId);
  if (pkg) {
    pkg.status = input.previousStatus;
  }
  store.auditLogs.unshift({
    id: `audit-undo-${Date.now()}`,
    actor: "Reviewer Undo",
    action: "approval.reverted",
    entity: "content_packages",
    entity_id: input.packageId,
    meta: { restored_status: input.previousStatus },
    at: new Date().toISOString(),
  });
  saveClientDemoStore(store);
}

export function updateClientDemoVariantBody(input: {
  variantId: string;
  packageId: string;
  body: string;
  editorName: string;
}): void {
  const store = getClientDemoStore();
  const variant = store.variants.find(
    (v) => v.id === input.variantId && v.package_id === input.packageId,
  );
  if (variant) {
    variant.body = input.body;
    variant.char_count = input.body.length;
  }
  store.auditLogs.unshift({
    id: `audit-edit-${Date.now()}`,
    actor: input.editorName,
    action: "variant.edited",
    entity: "post_variants",
    entity_id: input.variantId,
    meta: {
      package_id: input.packageId,
      platform: variant?.platform ?? null,
      language: variant?.language ?? null,
      char_count: input.body.length,
    },
    at: new Date().toISOString(),
  });
  saveClientDemoStore(store);
}

export function upsertClientDemoSponsor(sponsor: SponsorRecord): void {
  const store = getClientDemoStore();
  const idx = store.sponsors.findIndex((s) => s.id === sponsor.id);
  if (idx >= 0) store.sponsors[idx] = sponsor;
  else store.sponsors.push(sponsor);
  saveClientDemoStore(store);
}

export function deleteClientDemoSponsor(id: string): void {
  const store = getClientDemoStore();
  store.sponsors = store.sponsors.filter((s) => s.id !== id);
  saveClientDemoStore(store);
}

export function addClientDemoChunks(chunks: PlaybookChunkRecord[], filename: string): void {
  const store = getClientDemoStore();
  store.chunks.unshift(...chunks);
  store.auditLogs.unshift({
    id: `audit-pb-${Date.now()}`,
    actor: "Playbook Ingestion",
    action: "playbook.ingested",
    entity: "playbook_chunks",
    entity_id: null,
    meta: { filename, chunks_added: chunks.length },
    at: new Date().toISOString(),
  });
  saveClientDemoStore(store);
}

export function searchClientDemoChunks(
  query: string,
  matchCount = 6,
): { totalChunks: number; items: PlaybookChunkRecord[] } {
  const store = getClientDemoStore();
  const trimmed = query.trim().toLowerCase();
  if (!trimmed) {
    return {
      totalChunks: store.chunks.length,
      items: store.chunks.slice(0, matchCount).map((c) => ({ ...c, similarity: 0.9 })),
    };
  }
  const terms = trimmed.split(/\s+/).filter(Boolean);
  const scored = store.chunks
    .map((chunk) => {
      const lower = chunk.content.toLowerCase();
      let hits = 0;
      for (const term of terms) {
        if (lower.includes(term)) hits += 1;
      }
      const similarity = Math.min(0.98, 0.42 + (hits / Math.max(terms.length, 1)) * 0.54);
      return { ...chunk, similarity: Number(similarity.toFixed(2)), _hits: hits };
    })
    .sort((a, b) => b._hits - a._hits || (b.similarity ?? 0) - (a.similarity ?? 0))
    .slice(0, matchCount)
    .map(({ _hits, ...rest }) => {
      void _hits;
      return rest;
    });
  return { totalChunks: store.chunks.length, items: scored };
}

export function recordClientDemoGuardrailAudit(
  action: string,
  entity: string,
  meta: Record<string, unknown>,
): void {
  const store = getClientDemoStore();
  store.auditLogs.unshift({
    id: `audit-gr-${Date.now()}`,
    actor: "Guardrail Test Lab",
    action,
    entity,
    entity_id: null,
    meta,
    at: new Date().toISOString(),
  });
  saveClientDemoStore(store);
}

export function listClientOutboxEvents(filter?: {
  type?: string;
  thread_id?: string;
}): OutboxEventRecord[] {
  const store = getClientDemoStore();
  let items = [...(store.outboxEvents ?? [])].sort((a, b) =>
    a.created_at.localeCompare(b.created_at),
  );
  if (filter?.type) items = items.filter((e) => e.type === filter.type);
  if (filter?.thread_id) items = items.filter((e) => e.thread_id === filter.thread_id);
  return items;
}

export function getClientOutputMode(): OutputMode {
  return inferOutputMode(listClientOutboxEvents());
}

export function computeClientDashboard() {
  const store = getClientDemoStore();
  const pkgs = store.packages;
  const momentsPlanned = store.moments.length;
  const inReviewCount = pkgs.filter(
    (p) => p.status === "in_review" || p.status === "changes_requested",
  ).length;
  const approvedCount = pkgs.filter(
    (p) => p.status === "approved" || p.status === "published",
  ).length;
  const socialPosts = (store.outboxEvents ?? []).filter((e) => e.type === "social.post");
  const publishedOrSimulatedPosts = Math.max(
    store.publishLogs.length,
    socialPosts.length,
    pkgs.filter((p) => p.status === "published").length * 3,
  );
  const complianceCatches = pkgs.filter((p) => {
    const comp = store.compliance.find((c) => c.package_id === p.id);
    return (comp && !comp.passed) || p.rewrite_rounds > 0;
  }).length;
  const rewritePackages = pkgs.filter((p) => p.rewrite_rounds > 0).length;
  const rewriteRate =
    pkgs.length > 0 ? Math.round((rewritePackages / pkgs.length) * 100) : 0;

  return {
    source: "demo" as const,
    kpis: {
      matchesImported: store.matches.length,
      momentsPlanned,
      packagesInReview: inReviewCount,
      publishedOrSimulatedPosts,
      complianceCatches,
      rewriteRate,
      approvedCount,
    },
    prepareDemo: {
      hasImportedMatch: store.matches.length > 0,
      hasStoryGenerated: store.moments.length > 0 || store.packages.length > 0,
      hasPlaybookIndexed: store.chunks.length > 0,
      hasSponsorsSeeded: store.sponsors.length > 0,
    },
    postsPerWeek: [],
    rejectionsByReason: [],
    liveFeed: [...store.auditLogs].sort((a, b) => b.at.localeCompare(a.at)).slice(0, 12),
  };
}

export function listClientAuditLogs(filters?: {
  actor?: string;
  entity?: string;
}): AuditLogRecord[] {
  const store = getClientDemoStore();
  let items = [...store.auditLogs].sort((a, b) => b.at.localeCompare(a.at));
  if (filters?.entity && filters.entity !== "all") {
    items = items.filter((i) => i.entity === filters.entity);
  }
  if (filters?.actor) {
    const q = filters.actor.toLowerCase();
    items = items.filter(
      (i) =>
        i.actor.toLowerCase().includes(q) || i.action.toLowerCase().includes(q),
    );
  }
  return items;
}
