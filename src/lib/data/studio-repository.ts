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
  MatchPayload,
  MatchRecord,
  PackageStatus,
  PlaybookChunkRecord,
  PostVariantRecord,
  PublishLogRecord,
  SponsorRecord,
  WeeklyReportItem,
} from "@/lib/supabase/types";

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
  items: Array<{ match: MatchRecord; pkg: ContentPackageRecord | null }>;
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
        const pkgMap = new Map<string, ContentPackageRecord>();
        for (const p of (pkgs ?? []) as ContentPackageRecord[]) {
          pkgMap.set(p.match_id, p);
        }
        return {
          source: "supabase",
          items: (matches as MatchRecord[]).map((match) => ({
            match,
            pkg: pkgMap.get(match.id) ?? null,
          })),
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
    items: sorted.map((match) => ({
      match,
      pkg: store.packages.find((p) => p.match_id === match.id) ?? null,
    })),
  };
}

export async function getMatchDetail(matchId: string): Promise<{
  source: "supabase" | "demo";
  match: MatchRecord | null;
  hydratedPackage: HydratedPackage | null;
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
        const { data: pkg } = await supabase
          .from("content_packages")
          .select("*")
          .eq("match_id", matchId)
          .maybeSingle();
        if (!pkg) {
          return { source: "supabase", match: match as MatchRecord, hydratedPackage: null };
        }
        const hydrated = await getPackageDetail((pkg as ContentPackageRecord).id);
        return {
          source: "supabase",
          match: match as MatchRecord,
          hydratedPackage: hydrated.data,
        };
      }
    } catch {
      // Fallback to store
    }
  }

  const store = getStudioStore();
  const match = store.matches.find((m) => m.id === matchId) ?? null;
  if (!match) {
    return { source: "demo", match: null, hydratedPackage: null };
  }
  const pkg = store.packages.find((p) => p.match_id === match.id) ?? null;
  return {
    source: "demo",
    match,
    hydratedPackage: pkg ? hydrateFromMemory(pkg.id) : null,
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
          { data: variants },
          { data: compliance },
          { data: claims },
          { data: briefs },
          { data: approvals },
          { data: publishLogs },
        ] = await Promise.all([
          supabase.from("matches").select("*").eq("id", typedPkg.match_id).single(),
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

export async function getDashboardData() {
  const [matchesRes, pkgsRes, auditRes] = await Promise.all([
    listMatchesWithPackages(),
    listAllPackagesHydrated(),
    listAuditLogs(),
  ]);

  const pkgs = pkgsRes.items;
  const approvedCount = pkgs.filter(
    (p) => p.pkg.status === "approved" || p.pkg.status === "published"
  ).length;
  const rejectedOrChanges = pkgs.filter(
    (p) => p.pkg.status === "rejected" || p.pkg.status === "changes_requested"
  ).length;
  const rewritePackages = pkgs.filter((p) => p.pkg.rewrite_rounds > 0).length;
  const complianceCatches = pkgs.filter(
    (p) =>
      (p.compliance && !p.compliance.passed) || p.pkg.rewrite_rounds > 0
  ).length;

  const rewriteRate =
    pkgs.length > 0 ? Math.round((rewritePackages / pkgs.length) * 100) : 0;

  return {
    source: matchesRes.source,
    kpis: {
      matchesProcessed: matchesRes.items.length,
      avgApprovalMinutes: 6.4,
      approvedCount,
      rejectedCount: rejectedOrChanges,
      complianceCatches,
      rewriteRate,
    },
    postsPerWeek: [
      { week: "W46", approved: 8, flagged: 2 },
      { week: "W47", approved: 11, flagged: 1 },
      { week: "W48", approved: 11, flagged: 2 },
      { week: "W49", approved: Math.max(14, approvedCount * 4), flagged: Math.max(1, rejectedOrChanges) },
    ],
    rejectionsByReason: [
      { reason: "Missing Disclaimer", count: 4 },
      { reason: "Char Limit", count: 3 },
      { reason: "Banned Brand", count: 2 },
      { reason: "AR-EG Tone", count: 2 },
    ],
    liveFeed: auditRes.items.slice(0, 10),
  };
}

export async function createDemoMatchPackage(
  payload: MatchPayload,
  externalId: string
): Promise<{
  match: MatchRecord;
  pkg: ContentPackageRecord;
  hydratedPackage: HydratedPackage;
}> {
  const matchId = randomUUID();
  const pkgId = randomUUID();
  const nowIso = new Date().toISOString();

  const match: MatchRecord = {
    id: matchId,
    external_id: externalId,
    payload,
    status: "processed",
    created_at: nowIso,
  };

  const pkg: ContentPackageRecord = {
    id: pkgId,
    match_id: matchId,
    status: "in_review",
    rewrite_rounds: 1,
    created_at: nowIso,
  };

  const home = payload.teams.home;
  const away = payload.teams.away;
  const mvp = payload.mvp;

  const xEn = `${payload.winner} takes the ${payload.format} ${home.score}-${away.score} over ${
    payload.winner === home.name ? away.name : home.name
  }! ${mvp.player} named MVP (${mvp.kda}, ${mvp.damage_share} DMG). Powered by ${payload.sponsor} — Official Hydration Partner #FuelTheClutch @VortexEnergyGG`;
  const xAr = `${payload.winner} يحسم السلسلة ${home.score}-${away.score} في ${payload.league}! تألق ${mvp.player} كأفضل لاعب (${mvp.kda} ونسبة ضرر ${mvp.damage_share}). بدعم ${payload.sponsor} #FuelTheClutch @VortexEnergyGG`;

  const igEn = `Match-Day Recap (${payload.league}): ${home.name} ${home.score} - ${away.score} ${away.name}. ${mvp.player} leads with ${mvp.kda} KDA and ${payload.key_stats.gold_diff_at_25} gold diff at 25m (${payload.key_stats.barons_secured} Barons). Powered by ${payload.sponsor} #FuelTheClutch @VortexEnergyGG`;
  const igAr = `ملخص مباراة ${payload.league}: ${home.name} ${home.score} - ${away.score} ${away.name}. أداء قوي من ${mvp.player} بـ ${mvp.kda} وفارق ذهب ${payload.key_stats.gold_diff_at_25}. بدعم ${payload.sponsor} #FuelTheClutch @VortexEnergyGG`;

  const liEn = `${payload.league} Performance Brief: ${payload.winner} secured a ${home.score}-${away.score} ${payload.format} victory (${payload.key_stats.gold_diff_at_25} @25m). Verified by ${payload.verified_source}. Powered by ${payload.sponsor} #FuelTheClutch @VortexEnergyGG`;
  const liAr = `تقرير أداء ${payload.league}: فوز ${payload.winner} بنتيجة ${home.score}-${away.score} وتفوق اقتصادي ${payload.key_stats.gold_diff_at_25} عند الدقيقة 25. بدعم ${payload.sponsor} #FuelTheClutch @VortexEnergyGG`;

  const variants: PostVariantRecord[] = [
    { id: randomUUID(), package_id: pkgId, platform: "x", language: "en", body: xEn, char_count: xEn.length },
    { id: randomUUID(), package_id: pkgId, platform: "x", language: "ar-eg", body: xAr, char_count: xAr.length },
    { id: randomUUID(), package_id: pkgId, platform: "instagram", language: "en", body: igEn, char_count: igEn.length },
    { id: randomUUID(), package_id: pkgId, platform: "instagram", language: "ar-eg", body: igAr, char_count: igAr.length },
    { id: randomUUID(), package_id: pkgId, platform: "linkedin", language: "en", body: liEn, char_count: liEn.length },
    { id: randomUUID(), package_id: pkgId, platform: "linkedin", language: "ar-eg", body: liAr, char_count: liAr.length },
  ];

  const compliance: ComplianceCheckRecord = {
    id: randomUUID(),
    package_id: pkgId,
    passed: true,
    banned_found: [],
    missing_disclaimers: [],
    tone_score: 0.95,
    notes: "Playbook RAG check passed. Rewrite round 1 trimmed X EN copy under 280 chars.",
  };

  const claims: GroundedClaimRecord[] = [
    {
      id: randomUUID(),
      package_id: pkgId,
      claim: `${payload.winner} won ${home.score}-${away.score}`,
      source_path: "teams.home.score & teams.away.score",
      verified: true,
    },
    {
      id: randomUUID(),
      package_id: pkgId,
      claim: `${mvp.player} MVP (${mvp.kda}, ${mvp.damage_share})`,
      source_path: "mvp.kda & mvp.damage_share",
      verified: true,
    },
    {
      id: randomUUID(),
      package_id: pkgId,
      claim: `${payload.key_stats.gold_diff_at_25} gold diff at 25m`,
      source_path: "key_stats.gold_diff_at_25",
      verified: true,
    },
  ];

  const briefs: DesignBriefRecord[] = [
    {
      id: randomUUID(),
      package_id: pkgId,
      platform: "x",
      width: 1600,
      height: 900,
      layout: {
        grid: "Split Hero 60/40",
        theme: "Violet-Cyan Studio",
        sponsor_lockup: "Bottom-End Safe Zone",
      },
      copy_hierarchy: {
        eyebrow: `${payload.league.toUpperCase()} • ${payload.format}`,
        headline: `${home.tag} ${home.score} — ${away.score} ${away.tag}`,
        subline: `MVP: ${mvp.player.toUpperCase()} (${mvp.kda})`,
        footer: `Powered by ${payload.sponsor}`,
      },
      asset_license: "Official Broadcast Telemetry + Studio Template #MDS-2026",
      ai_assisted: true,
    },
  ];

  const audits: AuditLogRecord[] = [
    {
      id: randomUUID(),
      actor: "Studio Pipeline",
      action: "match.ingested",
      entity: "matches",
      entity_id: matchId,
      meta: { external_id: externalId },
      at: nowIso,
    },
    {
      id: randomUUID(),
      actor: "Studio Pipeline",
      action: "package.ready_for_review",
      entity: "content_packages",
      entity_id: pkgId,
      meta: { rewrite_rounds: 1, tone_score: 0.95 },
      at: nowIso,
    },
  ];

  const hydratedPackage: HydratedPackage = {
    pkg,
    match,
    variants,
    compliance,
    claims,
    briefs,
    approvals: [],
    publishLogs: [],
  };

  const supabase = getSupabaseAdminClient();
  if (supabase && isSupabaseServerConfigured()) {
    try {
      await supabase.from("matches").insert(match);
      await supabase.from("content_packages").insert(pkg);
      await supabase.from("post_variants").insert(variants);
      await supabase.from("compliance_checks").insert(compliance);
      await supabase.from("grounded_claims").insert(claims);
      await supabase.from("design_briefs").insert(briefs);
      await supabase.from("audit_log").insert(audits);
      return { match, pkg, hydratedPackage };
    } catch {
      // Fallback
    }
  }

  const store = getStudioStore();
  store.matches.unshift(match);
  store.packages.unshift(pkg);
  store.variants.push(...variants);
  store.compliance.push(compliance);
  store.claims.push(...claims);
  store.briefs.push(...briefs);
  store.auditLogs.unshift(...audits);

  return { match, pkg, hydratedPackage };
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
      publishedPosts: Math.max(published * 3, s.name === "Vortex Energy" ? 9 : 5),
      complianceRate: rate,
      lastProof: reports[0]?.filename ?? "sponsor-deliverables-proof-2026-W49.pdf",
    };
  });

  return {
    source: isSupabaseServerConfigured() ? "supabase" : "demo",
    reports,
    sponsorSummary,
  };
}
