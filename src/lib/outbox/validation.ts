import { timingSafeEqual } from "crypto";
import { z } from "zod";

const DEFAULT_ALLOWED_IMAGE_HOSTS = [
  "images.unsplash.com",
  "cdn.discordapp.com",
  "pbs.twimg.com",
  "i.imgur.com",
];

/**
 * Strip any HTML tags and control characters from untrusted event text.
 */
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

/**
 * Constant-time comparison against N8N_SHARED_SECRET header.
 */
export function verifyPortalSecret(provided: string | null): boolean {
  const expected = process.env.N8N_SHARED_SECRET ?? "";
  if (!expected || !provided) return false;
  const a = Buffer.from(provided, "utf8");
  const b = Buffer.from(expected, "utf8");
  if (a.length !== b.length) return false;
  return timingSafeEqual(a, b);
}

/**
 * Allow only relative /images/ paths, our configured Supabase storage host,
 * or explicitly allow-listed HTTPS image CDN hosts.
 */
export function isAllowedImageUrl(rawUrl: string | null | undefined): boolean {
  if (rawUrl === null || rawUrl === undefined) return true;
  const trimmed = rawUrl.trim();
  if (!trimmed) return true;
  if (trimmed.startsWith("/images/") && !trimmed.includes("..")) {
    return /^\/images\/[a-zA-Z0-9._/-]+$/.test(trimmed);
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== "https:") return false;
    const host = parsed.hostname.toLowerCase();
    if (
      host === "localhost" ||
      host === "127.0.0.1" ||
      host === "0.0.0.0" ||
      host.endsWith(".local") ||
      host.startsWith("10.") ||
      host.startsWith("192.168.") ||
      host.startsWith("169.254.")
    ) {
      return false;
    }

    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    if (supabaseUrl) {
      try {
        const supaHost = new URL(supabaseUrl).hostname.toLowerCase();
        if (host === supaHost && parsed.pathname.startsWith("/storage/v1/object/")) {
          return true;
        }
      } catch {
        // ignore invalid env
      }
    }

    if (host.endsWith(".supabase.co") && parsed.pathname.startsWith("/storage/v1/object/")) {
      return true;
    }

    return DEFAULT_ALLOWED_IMAGE_HOSTS.includes(host);
  } catch {
    return false;
  }
}

const VariantPreviewSchema = z.object({
  platform: z.enum(["x", "instagram", "linkedin"]),
  language: z.enum(["en", "ar-eg", "ar"]),
  body: cleanRequiredText(4000),
});

export const SlackMessageSchema = z.object({
  type: z.literal("slack.message"),
  channel: cleanText(64).default("#media-desk"),
  package_id: cleanRequiredText(120),
  external_id: cleanRequiredText(120),
  sponsor: cleanRequiredText(120),
  status: cleanRequiredText(40).default("in_review"),
  tone_score: z.number().min(0).max(100).default(0.9),
  rewrite_rounds: z.number().int().min(0).max(10).default(0),
  headline: cleanText(240).optional(),
  revision_comment: cleanText(1000).nullable().optional(),
  failures: z.array(cleanText(400)).max(20).optional().default([]),
  variants: z.array(VariantPreviewSchema).max(12).optional().default([]),
  actions: z.array(cleanText(40)).max(10).optional().default(["approve", "request_changes", "reject"]),
  simulated: z.boolean().optional().default(true),
});

export const SlackUpdateSchema = z.object({
  type: z.literal("slack.update"),
  channel: cleanText(64).default("#media-desk"),
  package_id: cleanRequiredText(120),
  decision: cleanRequiredText(40),
  reviewer_name: cleanRequiredText(120),
  comment: cleanText(1000).optional().default(""),
  text: cleanRequiredText(2000),
  via: cleanText(40).optional().default("slack"),
  simulated: z.boolean().optional(),
});

export const SlackThreadReplySchema = z.object({
  type: z.literal("slack.thread_reply"),
  channel: cleanText(64).default("#media-desk"),
  thread_id: cleanRequiredText(120),
  text: cleanRequiredText(3000),
  package_id: cleanText(120).nullable().optional().default(null),
  external_id: cleanText(120).nullable().optional(),
  sponsor: cleanText(120).nullable().optional(),
  tone_score: z.number().min(0).max(100).nullable().optional(),
  variants: z.array(VariantPreviewSchema).max(12).optional().default([]),
  actions: z.array(cleanText(40)).max(10).optional().default([]),
  source: z.enum(["slack", "portal"]).optional().default("slack"),
  simulated: z.boolean().optional(),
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
      message: "image_url must use our Supabase storage host, /images/, or an allowed HTTPS host",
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

export const OutboxEventInputSchema = z.discriminatedUnion("type", [
  SlackMessageSchema,
  SlackUpdateSchema,
  SlackThreadReplySchema,
  SocialPostSchema,
]);

export type ValidatedOutboxInput = z.infer<typeof OutboxEventInputSchema>;

// Sliding-window in-memory rate limiter (60 req/min per client key)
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
