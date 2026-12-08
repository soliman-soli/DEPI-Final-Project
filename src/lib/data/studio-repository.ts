import { randomUUID } from "crypto";
import { getStudioStore } from "@/lib/data/mock-store";
import {
  getSupabaseAdminClient,
  isSupabaseServerConfigured,
} from "@/lib/supabase/server";
import type {
  ApprovalDecision,
  ApprovalRecord,
  AuditLogRecord,
  ComplianceCheckRecord,
  ContentPackageRecord,
  DesignBriefRecord,
  GroundedClaimRecord,
  HydratedPackage,
  MatchRecord,
  PackageMomentRecord,
  PackageStatus,
  PlaybookChunkRecord,
  PostVariantRecord,
  PublishLogRecord,
  SponsorRecord,
  WeeklyReportItem,
} from "@/lib/supabase/types";
import { listOutboxEvents } from "@/lib/outbox/repository";

function mapStatusFromDecision(decision: ApprovalDecision): PackageStatus {
  if (decision === "approved") return "approved";
  if (decision === "changes_requested") return "changes_requested";
  return "rejected";
}

function hydrateFromMemory(pkgId: string): HydratedPackage | null {
  const store = getStudioStore();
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

export async function listMatchesWithPackages(): Promise<{
  source: "supabase" | "demo";
  items: Array<{
    match: MatchRecord;
    pkg: ContentPackageRecord | null;
    packages: ContentPackageRecord[];
  }>;
}> {
  const supabase = getSupabaseAdminClient();
  if (supabase && isSupabaseServerConfigured()) {
    try {
      const [{ data: matches, error: mErr }, { data: pkgs, error: pErr }] =
        await Promise.all([
          supabase
            .from("matches")
            .select("*")
            .order("created_at", { ascending: false }),
          supabase.from("content_packages").select("*"),
        ]);
      if (!mErr && !pErr && matches) {
        const pkgMap = new Map<string, ContentPackageRecord[]>();
        for (const p of (pkgs ?? []) as ContentPackageRecord[]) {
          const list = pkgMap.get(p.match_id) ?? [];
          list.push(p);
          pkgMap.set(p.match_id, list);
        }
        return {
          source: "supabase",
          items: (matches as MatchRecord[]).map((match) => {
            const matchPkgs = pkgMap.get(match.id) ?? [];
            return {
              match,
              pkg: matchPkgs[0] ?? null,
              packages: matchPkgs,
            };
          }),
        };
      }
    } catch {
      // Fallback to seeded store
    }
  }

  const store = getStudioStore();
  const sorted = [...store.matches].sort((a, b) =>
    b.created_at.localeCompare(a.created_at)
  );
  return {
    source: "demo",
    items: sorted.map((match) => {
      const matchPkgs = store.packages.filter((p) => p.match_id === match.id);
      return {
        match,
        pkg: matchPkgs[0] ?? null,
        packages: matchPkgs,
      };
    }),
  };
}

export async function getMatchDetail(matchId: string): Promise<{
  source: "supabase" | "demo";
  match: MatchRecord | null;
  hydratedPackage: HydratedPackage | null;
  packages: HydratedPackage[];
}> {
  const supabase = getSupabaseAdminClient();
  if (supabase && isSupabaseServerConfigured()) {
    try {
      const { data: match, error } = await supabase
        .from("matches")
        .select("*")
        .eq("id", matchId)
        .maybeSingle();
      if (!error && match) {
        const { data: pkgs } = await supabase
          .from("content_packages")
          .select("*")
          .eq("match_id", matchId)
          .order("created_at", { ascending: true });
        if (!pkgs || pkgs.length === 0) {
          return {
            source: "supabase",
            match: match as MatchRecord,
            hydratedPackage: null,
            packages: [],
          };
        }
        const hydrated = await Promise.all(
          (pkgs as ContentPackageRecord[]).map((p) => getPackageDetail(p.id)),
        );
        const list = hydrated
          .map((h) => h.data)
          .filter((x): x is HydratedPackage => x !== null);
        return {
          source: "supabase",
          match: match as MatchRecord,
          hydratedPackage: list[0] ?? null,
          packages: list,
        };
      }
    } catch {
      // Fallback to store
    }
  }

  const store = getStudioStore();
  const match = store.matches.find((m) => m.id === matchId) ?? null;
  if (!match) {
    return { source: "demo", match: null, hydratedPackage: null, packages: [] };
  }
  const pkgs = store.packages
    .filter((p) => p.match_id === match.id)
    .map((p) => hydrateFromMemory(p.id))
    .filter((x): x is HydratedPackage => x !== null);
  return {
    source: "demo",
    match,
    hydratedPackage: pkgs[0] ?? null,
    packages: pkgs,
  };
}

export async function getPackageDetail(packageId: string): Promise<{
  source: "supabase" | "demo";
  data: HydratedPackage | null;
}> {
  const supabase = getSupabaseAdminClient();
  if (supabase && isSupabaseServerConfigured()) {
    try {
      const { data: pkg, error } = await supabase
        .from("content_packages")
        .select("*")
        .eq("id", packageId)
        .maybeSingle();
      if (!error && pkg) {
        const typedPkg = pkg as ContentPackageRecord;
        const [
          { data: match },
          { data: moment },
          { data: variants },
          { data: compliance },
          { data: claims },
          { data: briefs },
          { data: approvals },
          { data: publishLogs },
        ] = await Promise.all([
          supabase.from("matches").select("*").eq("id", typedPkg.match_id).single(),
          supabase
            .from("package_moments")
            .select("*")
            .eq("package_id", packageId)
            .maybeSingle(),
          supabase.from("post_variants").select("*").eq("package_id", packageId),
          supabase
            .from("compliance_checks")
            .select("*")
            .eq("package_id", packageId)
            .maybeSingle(),
          supabase.from("grounded_claims").select("*").eq("package_id", packageId),
          supabase.from("design_briefs").select("*").eq("package_id", packageId),
          supabase
            .from("approvals")
            .select("*")
            .eq("package_id", packageId)
            .order("decided_at", { ascending: false }),
          supabase.from("publish_log").select("*").eq("package_id", packageId),
        ]);

        if (match) {
          return {
            source: "supabase",
            data: {
              pkg: typedPkg,
              match: match as MatchRecord,
              moment: (moment as PackageMomentRecord) ?? null,
              variants: (variants ?? []) as PostVariantRecord[],
              compliance: (compliance as ComplianceCheckRecord) ?? null,
              claims: (claims ?? []) as GroundedClaimRecord[],
              briefs: (briefs ?? []) as DesignBriefRecord[],
              approvals: (approvals ?? []) as ApprovalRecord[],
              publishLogs: (publishLogs ?? []) as PublishLogRecord[],
            },
          };
        }
      }
    } catch {
      // Fallback
    }
  }

  return {
    source: "demo",
    data: hydrateFromMemory(packageId),
  };
}

export async function listAllPackagesHydrated(): Promise<{
  source: "supabase" | "demo";
  items: HydratedPackage[];
}> {
  const supabase = getSupabaseAdminClient();
  if (supabase && isSupabaseServerConfigured()) {
    try {
      const { data: pkgs, error } = await supabase
        .from("content_packages")
        .select("*")
        .order("created_at", { ascending: false });
      if (!error && pkgs) {
        const hydrated = await Promise.all(
          (pkgs as ContentPackageRecord[]).map((p) => getPackageDetail(p.id))
        );
        return {
          source: "supabase",
          items: hydrated
            .map((r) => r.data)
            .filter((x): x is HydratedPackage => x !== null),
        };
      }
    } catch {
      // Fallback
    }
  }

  const store = getStudioStore();
  const sorted = [...store.packages].sort((a, b) =>
    b.created_at.localeCompare(a.created_at)
  );
  return {
    source: "demo",
    items: sorted
      .map((p) => hydrateFromMemory(p.id))
      .filter((x): x is HydratedPackage => x !== null),
  };
}

export async function recordApprovalDecision(input: {
  packageId: string;
  reviewerId: string | null;
  reviewerName: string;
  decision: ApprovalDecision;
  comment: string;
}): Promise<{
  source: "supabase" | "demo";
  approval: ApprovalRecord;
  packageStatus: PackageStatus;
}> {
  const newStatus = mapStatusFromDecision(input.decision);
  const nowIso = new Date().toISOString();

  const supabase = getSupabaseAdminClient();
  if (supabase && isSupabaseServerConfigured()) {
    try {
      const { data: approvalData, error: aErr } = await supabase
        .from("approvals")
        .insert({
          package_id: input.packageId,
          reviewer_id: input.reviewerId,
          reviewer_name: input.reviewerName,
          decision: input.decision,
          comment: input.comment,
          decided_at: nowIso,
        })
        .select("*")
        .single();

      if (!aErr && approvalData) {
        await supabase
          .from("content_packages")
          .update({ status: newStatus })
          .eq("id", input.packageId);

        await supabase.from("audit_log").insert({
          actor: input.reviewerName,
          action: `approval.${input.decision}`,
          entity: "content_packages",
          entity_id: input.packageId,
          meta: { comment: input.comment, channel: "Match-Day Studio Portal" },
          at: nowIso,
        });

        return {
          source: "supabase",
          approval: approvalData as ApprovalRecord,
          packageStatus: newStatus,
        };
      }
    } catch {
      // Fallback
    }
  }

  const store = getStudioStore();
  const approval: ApprovalRecord = {
    id: randomUUID(),
    package_id: input.packageId,
    reviewer_id: input.reviewerId,
    reviewer_name: input.reviewerName,
    decision: input.decision,
    comment: input.comment,
    decided_at: nowIso,
  };
  store.approvals.unshift(approval);

  const pkg = store.packages.find((p) => p.id === input.packageId);
  if (pkg) {
    pkg.status = newStatus;
  }

  store.auditLogs.unshift({
    id: randomUUID(),
    actor: input.reviewerName,
    action: `approval.${input.decision}`,
    entity: "content_packages",
    entity_id: input.packageId,
    meta: { comment: input.comment, channel: "Match-Day Studio Portal" },
    at: nowIso,
  });

  return {
    source: "demo",
    approval,
    packageStatus: newStatus,
  };
}

export async function listSponsors(): Promise<{
  source: "supabase" | "demo";
  items: SponsorRecord[];
}> {
  const supabase = getSupabaseAdminClient();
  if (supabase && isSupabaseServerConfigured()) {
    try {
      const { data, error } = await supabase
        .from("sponsors")
        .select("*")
        .order("name", { ascending: true });
      if (!error && data) {
        return { source: "supabase", items: data as SponsorRecord[] };
      }
    } catch {
      // Fallback
    }
  }
  return { source: "demo", items: getStudioStore().sponsors };
}

export async function upsertSponsor(
  sponsor: Omit<SponsorRecord, "id"> & { id?: string }
): Promise<{ source: "supabase" | "demo"; sponsor: SponsorRecord }> {
  const id = sponsor.id || randomUUID();
  const record: SponsorRecord = {
    id,
    name: sponsor.name,
    required_tags: sponsor.required_tags,
    required_disclaimers: sponsor.required_disclaimers,
    banned_brands: sponsor.banned_brands,
    tone_notes: sponsor.tone_notes,
  };

  const supabase = getSupabaseAdminClient();
  if (supabase && isSupabaseServerConfigured()) {
    try {
      const { data, error } = await supabase
        .from("sponsors")
        .upsert(record)
        .select("*")
        .single();
      if (!error && data) {
        await supabase.from("audit_log").insert({
          actor: "Studio Manager",
          action: "sponsor.upserted",
          entity: "sponsors",
          entity_id: (data as SponsorRecord).id,
          meta: { name: record.name },
        });
        return { source: "supabase", sponsor: data as SponsorRecord };
      }
    } catch {
      // Fallback
    }
  }

  const store = getStudioStore();
  const idx = store.sponsors.findIndex((s) => s.id === id);
  if (idx >= 0) {
    store.sponsors[idx] = record;
  } else {
    store.sponsors.push(record);
  }
  store.auditLogs.unshift({
    id: randomUUID(),
    actor: "Studio Manager",
    action: "sponsor.upserted",
    entity: "sponsors",
    entity_id: id,
    meta: { name: record.name },
    at: new Date().toISOString(),
  });
  return { source: "demo", sponsor: record };
}

export async function deleteSponsor(id: string): Promise<void> {
  const supabase = getSupabaseAdminClient();
  if (supabase && isSupabaseServerConfigured()) {
    try {
      await supabase.from("sponsors").delete().eq("id", id);
      return;
    } catch {
      // Fallback
    }
  }
  const store = getStudioStore();
  store.sponsors = store.sponsors.filter((s) => s.id !== id);
}

export async function listPlaybookChunks(): Promise<{
  source: "supabase" | "demo";
  items: PlaybookChunkRecord[];
}> {
  const supabase = getSupabaseAdminClient();
  if (supabase && isSupabaseServerConfigured()) {
    try {
      const { data, error } = await supabase
        .from("playbook_chunks")
        .select("id, sponsor_id, content, source_page")
        .order("source_page", { ascending: true });
      if (!error && data) {
        return { source: "supabase", items: data as PlaybookChunkRecord[] };
      }
    } catch {
      // Fallback
    }
  }
  return { source: "demo", items: getStudioStore().chunks };
}

export async function searchPlaybookChunks(
  query: string,
  matchCount = 5
): Promise<{
  source: "supabase" | "demo";
  items: PlaybookChunkRecord[];
}> {
  const trimmed = query.trim().toLowerCase();
  const { source, items } = await listPlaybookChunks();

  if (!trimmed) {
    return {
      source,
      items: items.slice(0, matchCount).map((c) => ({ ...c, similarity: 0.9 })),
    };
  }

  const terms = trimmed.split(/\s+/).filter(Boolean);
  const scored = items
    .map((chunk) => {
      const lower = chunk.content.toLowerCase();
      let hits = 0;
      for (const t of terms) {
        if (lower.includes(t)) hits += 1;
      }
      const similarity = Math.min(0.98, 0.42 + (hits / Math.max(terms.length, 1)) * 0.54);
      return {
        ...chunk,
        similarity: Number(similarity.toFixed(2)),
        _hits: hits,
      };
    })
    .sort((a, b) => b._hits - a._hits || (b.similarity ?? 0) - (a.similarity ?? 0))
    .slice(0, matchCount)
    .map(({ _hits, ...rest }) => {
      void _hits;
      return rest;
    });

  return { source, items: scored };
}

export async function addIngestedPlaybookChunks(
  chunks: Array<{ sponsor_id: string | null; content: string; source_page: number }>,
  filename: string
): Promise<PlaybookChunkRecord[]> {
  const created: PlaybookChunkRecord[] = chunks.map((c) => ({
    id: randomUUID(),
    sponsor_id: c.sponsor_id,
    content: c.content,
    source_page: c.source_page,
  }));

  const supabase = getSupabaseAdminClient();
  if (supabase && isSupabaseServerConfigured()) {
    try {
      await supabase.from("playbook_chunks").insert(created);
      await supabase.from("audit_log").insert({
        actor: "Playbook Ingestion",
        action: "playbook.ingested",
        entity: "playbook_chunks",
        entity_id: null,
        meta: { filename, chunks_added: created.length },
      });
      return created;
    } catch {
      // Fallback
    }
  }

  const store = getStudioStore();
  store.chunks.unshift(...created);
  store.auditLogs.unshift({
    id: randomUUID(),
    actor: "Playbook Ingestion",
    action: "playbook.ingested",
    entity: "playbook_chunks",
    entity_id: null,
    meta: { filename, chunks_added: created.length },
    at: new Date().toISOString(),
  });
  return created;
}

export async function listAuditLogs(filters?: {
  actor?: string;
  entity?: string;
}): Promise<{
  source: "supabase" | "demo";
  items: AuditLogRecord[];
}> {
  const supabase = getSupabaseAdminClient();
  if (supabase && isSupabaseServerConfigured()) {
    try {
      let query = supabase
        .from("audit_log")
        .select("*")
        .order("at", { ascending: false })
        .limit(120);
      if (filters?.entity && filters.entity !== "all") {
        query = query.eq("entity", filters.entity);
      }
      if (filters?.actor) {
        query = query.ilike("actor", `%${filters.actor}%`);
      }
      const { data, error } = await query;
      if (!error && data) {
        return { source: "supabase", items: data as AuditLogRecord[] };
      }
    } catch {
      // Fallback
    }
  }

  let items = [...getStudioStore().auditLogs].sort((a, b) =>
    b.at.localeCompare(a.at)
  );
  if (filters?.entity && filters.entity !== "all") {
    items = items.filter((i) => i.entity === filters.entity);
  }
  if (filters?.actor) {
    const q = filters.actor.toLowerCase();
    items = items.filter(
      (i) =>
        i.actor.toLowerCase().includes(q) ||
        i.action.toLowerCase().includes(q)
    );
  }
  return { source: "demo", items };
}

export async function listPackageMoments(): Promise<{
  source: "supabase" | "demo";
  items: PackageMomentRecord[];
}> {
  const supabase = getSupabaseAdminClient();
  if (supabase && isSupabaseServerConfigured()) {
    try {
      const { data, error } = await supabase
        .from("package_moments")
        .select("*")
        .order("scheduled_for", { ascending: true });
      if (!error && data) {
        return { source: "supabase", items: data as PackageMomentRecord[] };
      }
    } catch {
      // Fallback
    }
  }
  return { source: "demo", items: getStudioStore().moments };
}

export async function getDashboardData() {
  const [matchesRes, pkgsRes, momentsRes, auditRes, outboxRes, sponsorsRes, chunksRes] =
    await Promise.all([
      listMatchesWithPackages(),
      listAllPackagesHydrated(),
      listPackageMoments(),
      listAuditLogs(),
      listOutboxEvents(),
      listSponsors(),
      listPlaybookChunks(),
    ]);

  const pkgs = pkgsRes.items;
  const approvedCount = pkgs.filter(
    (p) => p.pkg.status === "approved" || p.pkg.status === "published"
  ).length;
  const inReviewCount = pkgs.filter(
    (p) => p.pkg.status === "in_review" || p.pkg.status === "changes_requested"
  ).length;
  const rewritePackages = pkgs.filter((p) => p.pkg.rewrite_rounds > 0).length;
  const complianceCatches = pkgs.filter(
    (p) =>
      (p.compliance && !p.compliance.passed) || p.pkg.rewrite_rounds > 0
  ).length;

  const rewriteRate =
    pkgs.length > 0 ? Math.round((rewritePackages / pkgs.length) * 100) : 0;

  const socialOutbox = outboxRes.events.filter((e) => e.type === "social.post");
  const totalPublishLogs = pkgs.reduce((acc, p) => acc + p.publishLogs.length, 0);
  const publishedOrSimulatedPosts = Math.max(totalPublishLogs, socialOutbox.length);

  // Merge audit_log and outbox_events into live execution feed chronologically (newest first)
  const outboxAsFeed: AuditLogRecord[] = outboxRes.events.map((e) => ({
    id: `outbox-${e.id}`,
    actor: e.simulated ? "Outbox (Simulated)" : "Outbox (Live)",
    action: e.type,
    entity: "outbox_events",
    entity_id: e.package_id,
    meta: {
      simulated: e.simulated,
      ...(e.payload as unknown as Record<string, unknown>),
    },
    at: e.created_at,
  }));

  const mergedFeed = [...auditRes.items, ...outboxAsFeed]
    .sort((a, b) => b.at.localeCompare(a.at))
    .slice(0, 12);

  // Compute real compliance reason counts without inventing synthetic data
  let bannedCount = 0;
  let disclaimerCount = 0;
  let flaggedNotesCount = 0;
  for (const p of pkgs) {
    if (!p.compliance) continue;
    bannedCount += p.compliance.banned_found.length;
    disclaimerCount += p.compliance.missing_disclaimers.length;
    if (!p.compliance.passed && p.compliance.banned_found.length === 0 && p.compliance.missing_disclaimers.length === 0) {
      flaggedNotesCount += 1;
    }
  }
  const rejectionsByReason = [
    { reason: "Missing Disclaimer", count: disclaimerCount },
    { reason: "Banned Brand", count: bannedCount },
    { reason: "Quality / Tone Rewrites", count: flaggedNotesCount + rewritePackages },
  ].filter((r) => r.count > 0);

  return {
    source: matchesRes.source,
    kpis: {
      matchesImported: matchesRes.items.length,
      momentsPlanned: momentsRes.items.length || pkgs.filter((p) => p.moment !== null).length,
      packagesInReview: inReviewCount,
      publishedOrSimulatedPosts,
      complianceCatches,
      rewriteRate,
      approvedCount,
    },
    prepareDemo: {
      hasImportedMatch: matchesRes.items.length > 0,
      hasStoryGenerated: momentsRes.items.length > 0 || pkgs.length > 0,
      hasPlaybookIndexed: chunksRes.items.length > 0,
      hasSponsorsSeeded: sponsorsRes.items.length > 0,
    },
    postsPerWeek: [],
    rejectionsByReason,
    liveFeed: mergedFeed,
  };
}

export async function listWeeklyReports(): Promise<{
  source: "supabase" | "demo";
  reports: WeeklyReportItem[];
  sponsorSummary: Array<{
    sponsor: string;
    publishedPosts: number;
    complianceRate: number;
    lastProof: string;
  }>;
}> {
  const { items: sponsors } = await listSponsors();
  const { items: pkgs } = await listAllPackagesHydrated();

  const reports = [...getStudioStore().reports];

  const supabase = getSupabaseAdminClient();
  if (supabase && isSupabaseServerConfigured()) {
    try {
      const { data: files } = await supabase.storage.from("reports").list("", {
        limit: 20,
      });
      if (files && files.length > 0) {
        for (const f of files) {
          if (f.name.endsWith(".pdf") && !reports.some((r) => r.filename === f.name)) {
            reports.unshift({
              id: f.id ?? f.name,
              filename: f.name,
              week_label: "Storage Archive",
              generated_at: f.created_at ?? new Date().toISOString(),
              size_kb: Math.round(((f.metadata as { size?: number })?.size ?? 240000) / 1024),
              total_posts: pkgs.filter((p) => p.pkg.status === "published").length * 2,
              sponsors_covered: sponsors.map((s) => s.name),
              storage_path: f.name,
              summary_markdown: "Compiled by WF5 Weekly Sponsor Deliverables Proof generator.",
            });
          }
        }
      }
    } catch {
      // Use demo reports
    }
  }

  const sponsorSummary = sponsors.map((s) => {
    const sponsorPkgs = pkgs.filter((p) => p.match.payload.sponsor === s.name);
    const published = sponsorPkgs.filter(
      (p) => p.pkg.status === "published" || p.pkg.status === "approved"
    ).length;
    const passed = sponsorPkgs.filter((p) => p.compliance?.passed).length;
    const rate =
      sponsorPkgs.length > 0 ? Math.round((passed / sponsorPkgs.length) * 100) : 100;
    return {
      sponsor: s.name,
      publishedPosts: published * 3,
      complianceRate: rate,
      lastProof: reports[0]?.filename ?? "weekly-sponsor-proof.pdf",
    };
  });

  return {
    source: isSupabaseServerConfigured() ? "supabase" : "demo",
    reports,
    sponsorSummary,
  };
}
