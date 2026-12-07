"use client";

import {
  SEED_APPROVALS,
  SEED_AUDIT_LOGS,
  SEED_BRIEFS,
  SEED_CHUNKS,
  SEED_CLAIMS,
  SEED_COMPLIANCE,
  SEED_MATCHES,
  SEED_PACKAGES,
  SEED_PUBLISH_LOGS,
  SEED_REPORTS,
  SEED_SPONSORS,
  SEED_VARIANTS,
} from "@/lib/data/seed-data";
import type { StudioMemoryStore } from "@/lib/data/mock-store";
import {
  buildSlackMessageEvent,
  buildSlackUpdateEvent,
  buildSocialPostEvents,
  inferOutputMode,
} from "@/lib/outbox/helpers";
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

const DEMO_DB_KEY = "matchday-studio:demo-db:v1";
const ONBOARDING_KEY = "matchday-studio:onboarding:v1";

export interface OnboardingState {
  dismissed: boolean;
  demoMatch: boolean;
  approved: boolean;
  auditVisited: boolean;
}

function makeSeedStore(): StudioMemoryStore {
  return {
    matches: structuredClone(SEED_MATCHES),
    sponsors: structuredClone(SEED_SPONSORS),
    chunks: structuredClone(SEED_CHUNKS),
    packages: structuredClone(SEED_PACKAGES),
    variants: structuredClone(SEED_VARIANTS),
    compliance: structuredClone(SEED_COMPLIANCE),
    claims: structuredClone(SEED_CLAIMS),
    briefs: structuredClone(SEED_BRIEFS),
    approvals: structuredClone(SEED_APPROVALS),
    publishLogs: structuredClone(SEED_PUBLISH_LOGS),
    auditLogs: structuredClone(SEED_AUDIT_LOGS),
    reports: structuredClone(SEED_REPORTS),
    outboxEvents: [],
  };
}

export function getClientDemoStore(): StudioMemoryStore {
  if (typeof window === "undefined") return makeSeedStore();
  const raw = window.localStorage.getItem(DEMO_DB_KEY);
  if (!raw) {
    const initial = makeSeedStore();
    window.localStorage.setItem(DEMO_DB_KEY, JSON.stringify(initial));
    return initial;
  }
  try {
    const parsed = JSON.parse(raw) as StudioMemoryStore;
    if (!Array.isArray(parsed.outboxEvents)) {
      parsed.outboxEvents = [];
    }
    return parsed;
  } catch {
    const initial = makeSeedStore();
    window.localStorage.setItem(DEMO_DB_KEY, JSON.stringify(initial));
    return initial;
  }
}

export function saveClientDemoStore(store: StudioMemoryStore): void {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(DEMO_DB_KEY, JSON.stringify(store));
}

export function resetClientDemoStore(): StudioMemoryStore {
  const initial = makeSeedStore();
  saveClientDemoStore(initial);
  if (typeof window !== "undefined") {
    window.localStorage.removeItem(ONBOARDING_KEY);
  }
  return initial;
}

export function getOnboardingState(): OnboardingState {
  if (typeof window === "undefined") {
    return { dismissed: false, demoMatch: false, approved: false, auditVisited: false };
  }
  const raw = window.localStorage.getItem(ONBOARDING_KEY);
  if (!raw) {
    return { dismissed: false, demoMatch: false, approved: false, auditVisited: false };
  }
  try {
    return JSON.parse(raw) as OnboardingState;
  } catch {
    return { dismissed: false, demoMatch: false, approved: false, auditVisited: false };
  }
}

export function updateOnboardingState(
  patch: Partial<OnboardingState>
): OnboardingState {
  const next = { ...getOnboardingState(), ...patch };
  if (typeof window !== "undefined") {
    window.localStorage.setItem(ONBOARDING_KEY, JSON.stringify(next));
  }
  return next;
}

export function hydrateClientPackage(
  store: StudioMemoryStore,
  pkgId: string
): HydratedPackage | null {
  const pkg = store.packages.find((p) => p.id === pkgId);
  if (!pkg) return null;
  const match = store.matches.find((m) => m.id === pkg.match_id);
  if (!match) return null;
  return {
    pkg,
    match,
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
  pkg: ContentPackageRecord | null;
}> {
  const store = getClientDemoStore();
  return [...store.matches]
    .sort((a, b) => b.created_at.localeCompare(a.created_at))
    .map((match) => ({
      match,
      pkg: store.packages.find((p) => p.match_id === match.id) ?? null,
    }));
}

export function getClientMatchDetail(matchId: string): {
  match: MatchRecord | null;
  hydratedPackage: HydratedPackage | null;
} {
  const store = getClientDemoStore();
  const match = store.matches.find((m) => m.id === matchId) ?? null;
  if (!match) return { match: null, hydratedPackage: null };
  const pkg = store.packages.find((p) => p.match_id === match.id) ?? null;
  return {
    match,
    hydratedPackage: pkg ? hydrateClientPackage(store, pkg.id) : null,
  };
}

export function recordClientDemoMatch(hydrated: HydratedPackage): void {
  const store = getClientDemoStore();
  if (!store.matches.some((m) => m.id === hydrated.match.id)) {
    store.matches.unshift(hydrated.match);
  }
  if (!store.packages.some((p) => p.id === hydrated.pkg.id)) {
    store.packages.unshift(hydrated.pkg);
    store.variants.push(...hydrated.variants);
    if (hydrated.compliance) store.compliance.push(hydrated.compliance);
    store.claims.push(...hydrated.claims);
    store.briefs.push(...hydrated.briefs);
  }
  const nowIso = new Date().toISOString();
  store.auditLogs.unshift(
    {
      id: `audit-${Date.now()}-2`,
      actor: "Studio Pipeline",
      action: "package.ready_for_review",
      entity: "content_packages",
      entity_id: hydrated.pkg.id,
      meta: { rewrite_rounds: hydrated.pkg.rewrite_rounds, tone_score: 0.95 },
      at: nowIso,
    },
    {
      id: `audit-${Date.now()}-1`,
      actor: "Studio Pipeline",
      action: "match.ingested",
      entity: "matches",
      entity_id: hydrated.match.id,
      meta: { external_id: hydrated.match.external_id },
      at: nowIso,
    }
  );
  const events = store.outboxEvents ?? [];
  if (!events.some((e) => e.type === "slack.message" && e.package_id === hydrated.pkg.id)) {
    events.push(buildSlackMessageEvent(hydrated, { channel: "#media-desk", simulated: true }));
    store.outboxEvents = events;
  }
  saveClientDemoStore(store);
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
  const events = store.outboxEvents ?? [];
  events.push(
    buildSlackUpdateEvent({
      packageId: input.packageId,
      decision: input.decision,
      reviewerName: input.reviewerName,
      comment: input.comment,
      channel: "#media-desk",
      via: "portal",
      simulated: true,
    }),
  );
  store.outboxEvents = events;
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
  const events = store.outboxEvents ?? [];
  const lastUpdateIdx = [...events]
    .reverse()
    .findIndex((e) => e.type === "slack.update" && e.package_id === input.packageId);
  if (lastUpdateIdx >= 0) {
    const actualIdx = events.length - 1 - lastUpdateIdx;
    events.splice(actualIdx, 1);
    store.outboxEvents = events;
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
  if (idx >= 0) {
    store.sponsors[idx] = sponsor;
  } else {
    store.sponsors.push(sponsor);
  }
  store.auditLogs.unshift({
    id: `audit-sp-${Date.now()}`,
    actor: "Studio Manager",
    action: "sponsor.upserted",
    entity: "sponsors",
    entity_id: sponsor.id,
    meta: { name: sponsor.name },
    at: new Date().toISOString(),
  });
  saveClientDemoStore(store);
}

export function deleteClientDemoSponsor(id: string): void {
  const store = getClientDemoStore();
  store.sponsors = store.sponsors.filter((s) => s.id !== id);
  saveClientDemoStore(store);
}

export function addClientDemoChunks(
  chunks: PlaybookChunkRecord[],
  filename: string
): void {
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
  matchCount = 6
): { totalChunks: number; items: PlaybookChunkRecord[] } {
  const store = getClientDemoStore();
  const trimmed = query.trim().toLowerCase();
  if (!trimmed) {
    return {
      totalChunks: store.chunks.length,
      items: store.chunks.slice(0, matchCount).map((c) => ({
        ...c,
        similarity: 0.9,
      })),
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
      const similarity = Math.min(
        0.98,
        0.42 + (hits / Math.max(terms.length, 1)) * 0.54
      );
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
  meta: Record<string, unknown>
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

export function computeClientDashboard() {
  const store = getClientDemoStore();
  const pkgs = store.packages;
  const approvedCount = pkgs.filter(
    (p) => p.status === "approved" || p.status === "published"
  ).length;
  const rejectedCount = pkgs.filter(
    (p) => p.status === "rejected" || p.status === "changes_requested"
  ).length;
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
      matchesProcessed: store.matches.length,
      avgApprovalMinutes: 6.4,
      approvedCount,
      rejectedCount,
      complianceCatches,
      rewriteRate,
    },
    postsPerWeek: [
      { week: "W46", approved: 8, flagged: 2 },
      { week: "W47", approved: 11, flagged: 1 },
      { week: "W48", approved: 11, flagged: 2 },
      {
        week: "W49",
        approved: Math.max(12, approvedCount * 4),
        flagged: Math.max(1, rejectedCount),
      },
    ],
    rejectionsByReason: [
      { reason: "Missing Disclaimer", count: 4 },
      { reason: "Char Limit", count: 3 },
      { reason: "Banned Brand", count: 2 },
      { reason: "AR-EG Tone", count: 2 },
    ],
    liveFeed: [...store.auditLogs]
      .sort((a, b) => b.at.localeCompare(a.at))
      .slice(0, 10),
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
        i.actor.toLowerCase().includes(q) || i.action.toLowerCase().includes(q)
    );
  }
  return items;
}

export function listClientOutboxEvents(filter?: {
  channel?: string;
  type?: string;
  since?: string;
}): OutboxEventRecord[] {
  const store = getClientDemoStore();
  let items = [...(store.outboxEvents ?? [])].sort((a, b) =>
    a.created_at.localeCompare(b.created_at),
  );
  if (filter?.channel) {
    items = items.filter((e) => e.channel === filter.channel);
  }
  if (filter?.type) {
    items = items.filter((e) => e.type === filter.type);
  }
  if (filter?.since) {
    items = items.filter((e) => e.created_at > filter.since!);
  }
  return items;
}

export function appendClientOutboxEvent(event: OutboxEventRecord): OutboxEventRecord {
  const store = getClientDemoStore();
  const events = store.outboxEvents ?? [];
  if (!events.some((e) => e.id === event.id)) {
    events.push(event);
    store.outboxEvents = events;
    saveClientDemoStore(store);
  }
  return event;
}

export function getClientOutputMode(): OutputMode {
  return inferOutputMode(listClientOutboxEvents());
}

export function publishApprovedClientDemoPackages(): OutboxEventRecord[] {
  const store = getClientDemoStore();
  const events = store.outboxEvents ?? [];
  const created: OutboxEventRecord[] = [];
  const nowIso = new Date().toISOString();

  for (const pkg of store.packages) {
    if (pkg.status !== "approved") continue;
    const namedApproval = store.approvals.find(
      (a) =>
        a.package_id === pkg.id &&
        a.decision === "approved" &&
        a.reviewer_name.trim().length > 0,
    );
    if (!namedApproval) continue;

    const hydrated = hydrateClientPackage(store, pkg.id);
    if (!hydrated) continue;

    pkg.status = "published";
    const postEvents = buildSocialPostEvents(
      hydrated,
      namedApproval.reviewer_name,
      true,
    );

    for (const evt of postEvents) {
      events.push(evt);
      created.push(evt);
      store.publishLogs.push({
        id: `pub-${pkg.id.slice(0, 6)}-${evt.payload.platform}-${Date.now()}`,
        package_id: pkg.id,
        platform: evt.payload.platform,
        published_at: nowIso,
        approved_by: namedApproval.reviewer_name,
      });
    }

    store.auditLogs.unshift({
      id: `audit-pub-${pkg.id.slice(0, 8)}-${Date.now()}`,
      actor: "Publisher (Simulated)",
      action: "package.published_outbox",
      entity: "publish_log",
      entity_id: pkg.id,
      meta: {
        approved_by: namedApproval.reviewer_name,
        platforms: postEvents.map((e) => e.payload.platform),
      },
      at: nowIso,
    });
  }

  store.outboxEvents = events;
  saveClientDemoStore(store);
  return created;
}
