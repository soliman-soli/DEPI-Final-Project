import type { ApprovalDecision, Platform, PackageStatus, VariantLanguage } from "@/lib/supabase/types";

export type OutboxEventType =
  | "slack.message"
  | "slack.update"
  | "slack.thread_reply"
  | "social.post";

export interface OutboxVariantPreview {
  platform: Platform;
  language: VariantLanguage | "ar" | "en";
  body: string;
}

export interface SlackMessagePayload {
  type: "slack.message";
  channel: string;
  package_id: string;
  external_id: string;
  sponsor: string;
  status: PackageStatus | string;
  tone_score: number;
  rewrite_rounds: number;
  headline?: string;
  revision_comment?: string | null;
  failures: string[];
  variants: OutboxVariantPreview[];
  actions: string[];
  simulated: boolean;
}

export interface SlackUpdatePayload {
  type: "slack.update";
  channel: string;
  package_id: string;
  decision: ApprovalDecision | string;
  reviewer_name: string;
  comment?: string;
  text: string;
  via: "portal" | "slack" | "n8n" | string;
}

export interface SlackThreadReplyPayload {
  type: "slack.thread_reply";
  channel: string;
  thread_id: string;
  text: string;
  package_id: string | null;
  external_id?: string | null;
  sponsor?: string | null;
  tone_score?: number | null;
  variants: OutboxVariantPreview[];
  actions: string[];
  source: "slack" | "portal";
}

export interface SocialPostPayload {
  type: "social.post";
  platform: Platform;
  text: string;
  ar_text?: string | null;
  image_url: string | null;
  package_id: string;
  external_id: string;
  sponsor?: string;
  matchup?: string;
  score_line?: string;
  approved_by: string;
  post_id: string;
  post_url?: string | null;
  simulated: boolean;
}

export type OutboxEventPayload =
  | SlackMessagePayload
  | SlackUpdatePayload
  | SlackThreadReplyPayload
  | SocialPostPayload;

export interface OutboxEventRecord<T extends OutboxEventPayload = OutboxEventPayload> {
  id: string;
  type: T["type"];
  channel: string | null;
  thread_id: string | null;
  package_id: string | null;
  payload: T;
  simulated: boolean;
  created_at: string;
}

export type OutputMode = "portal_only" | "portal_and_live" | "live_only";
