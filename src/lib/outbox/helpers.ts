import type { ApprovalDecision, HydratedPackage, Platform } from "@/lib/supabase/types";
import type {
  OutboxEventRecord,
  OutputMode,
  SlackMessagePayload,
  SlackUpdatePayload,
  SocialPostPayload,
} from "@/lib/outbox/types";

export function inferOutputMode(events: OutboxEventRecord[]): OutputMode {
  if (events.length === 0) return "portal_only";
  const recent = [...events]
    .sort((a, b) => b.created_at.localeCompare(a.created_at))
    .slice(0, 20);
  const hasSim = recent.some((e) => e.simulated);
  const hasLive = recent.some((e) => !e.simulated);
  if (hasSim && hasLive) return "portal_and_live";
  if (hasLive) return "live_only";
  return "portal_only";
}

export function createOutboxId(prefix = "evt"): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return `${prefix}-${crypto.randomUUID()}`;
  }
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

export function buildSlackMessageEvent(
  hydrated: HydratedPackage,
  options?: { channel?: string; simulated?: boolean; headline?: string; revisionComment?: string | null },
): OutboxEventRecord<SlackMessagePayload> {
  const { home, away } = hydrated.match.payload.teams;
  const failures: string[] = [];
  if (hydrated.compliance && !hydrated.compliance.passed) {
    if (hydrated.compliance.banned_found.length > 0) {
      failures.push(`Banned rival brands: ${hydrated.compliance.banned_found.join(", ")}`);
    }
    if (hydrated.compliance.missing_disclaimers.length > 0) {
      failures.push(`Missing disclaimers: ${hydrated.compliance.missing_disclaimers.join(", ")}`);
    }
    if (hydrated.compliance.notes) {
      failures.push(hydrated.compliance.notes);
    }
  }

  const simulated = options?.simulated ?? true;
  const channel = options?.channel ?? "#media-desk";
  const payload: SlackMessagePayload = {
    type: "slack.message",
    channel,
    package_id: hydrated.pkg.id,
    external_id: hydrated.match.external_id,
    sponsor: hydrated.match.payload.sponsor,
    status: hydrated.pkg.status,
    tone_score: hydrated.compliance?.tone_score ?? 0.94,
    rewrite_rounds: hydrated.pkg.rewrite_rounds,
    headline:
      options?.headline ??
      `${home.name} ${home.score} - ${away.score} ${away.name} (${hydrated.match.payload.league})`,
    revision_comment: options?.revisionComment ?? null,
    failures,
    variants: hydrated.variants.map((v) => ({
      platform: v.platform,
      language: v.language,
      body: v.body,
    })),
    actions: ["approve", "request_changes", "reject"],
    simulated,
  };

  return {
    id: createOutboxId("slack-msg"),
    type: "slack.message",
    channel,
    thread_id: hydrated.pkg.id,
    package_id: hydrated.pkg.id,
    payload,
    simulated,
    created_at: new Date().toISOString(),
  };
}

export function buildSlackUpdateEvent(params: {
  packageId: string;
  decision: ApprovalDecision | string;
  reviewerName: string;
  comment?: string;
  channel?: string;
  via?: "portal" | "slack" | "n8n";
  simulated?: boolean;
}): OutboxEventRecord<SlackUpdatePayload> {
  const channel = params.channel ?? "#media-desk";
  const simulated = params.simulated ?? true;
  const decisionVerb =
    params.decision === "approved"
      ? "Approved"
      : params.decision === "changes_requested"
        ? "Changes requested"
        : params.decision === "rejected"
          ? "Rejected"
          : params.decision;

  const text = params.comment?.trim()
    ? `${decisionVerb} by ${params.reviewerName} — ${params.comment.trim()}`
    : `${decisionVerb} by ${params.reviewerName}`;

  const payload: SlackUpdatePayload = {
    type: "slack.update",
    channel,
    package_id: params.packageId,
    decision: params.decision,
    reviewer_name: params.reviewerName,
    comment: params.comment?.trim() ?? "",
    text,
    via: params.via ?? "portal",
  };

  return {
    id: createOutboxId("slack-upd"),
    type: "slack.update",
    channel,
    thread_id: params.packageId,
    package_id: params.packageId,
    payload,
    simulated,
    created_at: new Date().toISOString(),
  };
}

export function buildSocialPostEvents(
  hydrated: HydratedPackage,
  approvedBy: string,
  simulated = true,
): Array<OutboxEventRecord<SocialPostPayload>> {
  const platforms: Platform[] = ["x", "instagram", "linkedin"];
  const { home, away } = hydrated.match.payload.teams;
  const matchup = `${home.name} vs ${away.name}`;
  const scoreLine = `${home.tag} ${home.score} - ${away.score} ${away.tag}`;
  const nowIso = new Date().toISOString();

  return platforms
    .map((platform) => {
      const enVar = hydrated.variants.find(
        (v) => v.platform === platform && v.language === "en",
      );
      const arVar = hydrated.variants.find(
        (v) => v.platform === platform && v.language === "ar-eg",
      );
      if (!enVar && !arVar) return null;

      const postId = `${simulated ? "sim" : "live"}-${platform}-${hydrated.pkg.id.slice(0, 8)}`;
      const payload: SocialPostPayload = {
        type: "social.post",
        platform,
        text: enVar?.body ?? arVar?.body ?? "",
        ar_text: arVar?.body ?? null,
        image_url: null,
        package_id: hydrated.pkg.id,
        external_id: hydrated.match.external_id,
        sponsor: hydrated.match.payload.sponsor,
        matchup,
        score_line: scoreLine,
        approved_by: approvedBy,
        post_id: postId,
        post_url: null,
        simulated,
      };

      const record: OutboxEventRecord<SocialPostPayload> = {
        id: createOutboxId(`social-${platform}`),
        type: "social.post",
        channel: platform,
        thread_id: hydrated.pkg.id,
        package_id: hydrated.pkg.id,
        payload,
        simulated,
        created_at: nowIso,
      };
      return record;
    })
    .filter((item): item is OutboxEventRecord<SocialPostPayload> => item !== null);
}
