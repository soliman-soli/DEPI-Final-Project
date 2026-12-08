import type { Platform, VariantLanguage } from "@/lib/supabase/types";

export type OutboxEventType = "social.post" | "alert" | "agent.reply";

export interface OutboxVariantPreview {
  platform: Platform;
  language: VariantLanguage | "ar" | "en";
  body: string;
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

export interface AlertOutboxPayload {
  type: "alert";
  platform?: Platform | "portal" | string | null;
  package_id?: string | null;
  message: string;
  simulated?: boolean;
}

export interface AgentReplyPayload {
  type: "agent.reply";
  thread_id: string;
  text: string;
  package_id: string | null;
  external_id?: string | null;
  sponsor?: string | null;
  tone_score?: number | null;
  variants: OutboxVariantPreview[];
  actions?: string[];
  simulated?: boolean;
}

export type OutboxEventPayload =
  | SocialPostPayload
  | AlertOutboxPayload
  | AgentReplyPayload;

export interface OutboxEventRecord<T extends OutboxEventPayload = OutboxEventPayload> {
  id: string;
  type: T["type"];
  thread_id: string | null;
  package_id: string | null;
  payload: T;
  simulated: boolean;
  created_at: string;
}

export type OutputMode = "portal_only" | "portal_and_live" | "live_only";
