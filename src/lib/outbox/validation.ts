import { timingSafeEqual } from "crypto";
import { z } from "zod";

export function stripHtml(input: string): string {
  return input
    .replace(/<[^>]*>/g, "")
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "")
    .trim();
}

function cleanText(maxLen: number) {
  return z
    .string()
    .transform((v) => stripHtml(v))
    .pipe(z.string().max(maxLen));
}

function cleanRequiredText(maxLen: number) {
  return z
    .string()
    .transform((v) => stripHtml(v))
    .pipe(z.string().min(1).max(maxLen));
}

export function verifyPortalSecret(provided: string | null): boolean {
  const expected = process.env.N8N_SHARED_SECRET ?? "";
  if (!expected || !provided) return false;
  const a = Buffer.from(provided, "utf8");
  const b = Buffer.from(expected, "utf8");
  if (a.length !== b.length) return false;
  return timingSafeEqual(a, b);
}

/**
 * Strictly validate image_url: ONLY allow null/empty OR objects stored in our
 * configured Supabase Storage (`moment-images` / storage API on Supabase host).
 */
export function isAllowedImageUrl(rawUrl: string | null | undefined): boolean {
  if (rawUrl === null || rawUrl === undefined) return true;
  const trimmed = rawUrl.trim();
  if (!trimmed) return true;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== "https:") return false;
    const host = parsed.hostname.toLowerCase();
    const isStorageObjectPath =
      parsed.pathname.startsWith("/storage/v1/object/public/moment-images/") ||
      parsed.pathname.startsWith("/storage/v1/object/");

    if (!isStorageObjectPath) return false;

    const configuredUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    if (configuredUrl) {
      try {
        const supaHost = new URL(configuredUrl).hostname.toLowerCase();
        return host === supaHost;
      } catch {
        // ignore invalid env
      }
    }

    return host.endsWith(".supabase.co");
  } catch {
    return false;
  }
}

const VariantPreviewSchema = z.object({
  platform: z.enum(["x", "instagram", "linkedin"]),
  language: z.enum(["en", "ar-eg", "ar"]),
  body: cleanRequiredText(4000),
});

export const SocialPostSchema = z.object({
  type: z.literal("social.post"),
  platform: z.enum(["x", "instagram", "linkedin"]),
  text: cleanRequiredText(4000),
  ar_text: cleanText(4000).nullable().optional(),
  image_url: z
    .string()
    .trim()
    .max(1000)
    .nullable()
    .optional()
    .default(null)
    .refine((val) => isAllowedImageUrl(val), {
      message: "image_url must reside in our Supabase Storage bucket",
    }),
  package_id: cleanRequiredText(120),
  external_id: cleanRequiredText(120),
  sponsor: cleanText(120).optional(),
  matchup: cleanText(200).optional(),
  score_line: cleanText(80).optional(),
  approved_by: cleanRequiredText(120),
  post_id: cleanRequiredText(120),
  post_url: z
    .string()
    .trim()
    .max(1000)
    .nullable()
    .optional()
    .refine(
      (val) => {
        if (!val) return true;
        try {
          return new URL(val).protocol === "https:";
        } catch {
          return false;
        }
      },
      { message: "post_url must be https" },
    ),
  simulated: z.boolean().optional().default(true),
});

export const AlertOutboxSchema = z.object({
  type: z.literal("alert"),
  platform: cleanText(40).nullable().optional().default("portal"),
  package_id: cleanText(120).nullable().optional().default(null),
  message: cleanRequiredText(2000),
  simulated: z.boolean().optional().default(true),
});

export const AgentReplySchema = z.object({
  type: z.literal("agent.reply"),
  thread_id: cleanRequiredText(120),
  text: cleanRequiredText(3000),
  package_id: cleanText(120).nullable().optional().default(null),
  external_id: cleanText(120).nullable().optional(),
  sponsor: cleanText(120).nullable().optional(),
  tone_score: z.number().min(0).max(100).nullable().optional(),
  variants: z.array(VariantPreviewSchema).max(12).optional().default([]),
  actions: z.array(cleanText(40)).max(10).optional().default(["approve", "request_changes", "reject"]),
  simulated: z.boolean().optional().default(true),
});

export const PipelineUpdateSchema = z.object({
  type: z.literal("pipeline.update"),
  run_id: cleanText(120).nullable().optional(),
  match_id: cleanText(120).nullable().optional(),
  external_id: cleanText(120).nullable().optional(),
  package_id: cleanText(120).nullable().optional().default(null),
  status: z.enum(["queued", "running", "succeeded", "failed", "needs_attention"]),
  current_step: cleanRequiredText(160),
  moments_created: z.number().int().min(0).max(100).optional(),
  error: cleanText(2000).nullable().optional(),
  needs_attention_reason: cleanText(1000).nullable().optional(),
  simulated: z.boolean().optional().default(false),
});

export const OutboxEventInputSchema = z.discriminatedUnion("type", [
  SocialPostSchema,
  AlertOutboxSchema,
  AgentReplySchema,
  PipelineUpdateSchema,
]);

export type ValidatedOutboxInput = z.infer<typeof OutboxEventInputSchema>;

const rateBucket = new Map<string, number[]>();

export function checkOutboxRateLimit(
  key: string,
  limit = 60,
  windowMs = 60_000,
): { allowed: boolean; retryAfterSec: number } {
  const now = Date.now();
  const cutoff = now - windowMs;
  const recent = (rateBucket.get(key) ?? []).filter((ts) => ts > cutoff);
  if (recent.length >= limit) {
    const oldest = recent[0] ?? now;
    const retryAfterSec = Math.max(1, Math.ceil((oldest + windowMs - now) / 1000));
    rateBucket.set(key, recent);
    return { allowed: false, retryAfterSec };
  }
  recent.push(now);
  rateBucket.set(key, recent);
  if (rateBucket.size > 500) {
    for (const [k, list] of rateBucket.entries()) {
      if (list.every((ts) => ts <= cutoff)) rateBucket.delete(k);
    }
  }
  return { allowed: true, retryAfterSec: 0 };
}
