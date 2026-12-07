import { NextResponse } from "next/server";
import { z } from "zod";
import { callN8nWebhook, isN8nUrlConfigured } from "@/lib/n8n/client";
import { listAllPackagesHydrated } from "@/lib/data/studio-repository";
import { insertOutboxEvent } from "@/lib/outbox/repository";
import { checkOutboxRateLimit, stripHtml } from "@/lib/outbox/validation";
import type { SlackThreadReplyPayload } from "@/lib/outbox/types";

const ChatRequestSchema = z.object({
  thread_id: z
    .string()
    .transform((v) => stripHtml(v))
    .pipe(z.string().min(1).max(120)),
  text: z
    .string()
    .transform((v) => stripHtml(v))
    .pipe(z.string().min(1).max(2000)),
  channel: z
    .string()
    .transform((v) => stripHtml(v))
    .pipe(z.string().min(1).max(64))
    .optional()
    .default("#media-desk"),
  history: z
    .array(
      z.object({
        role: z.enum(["user", "bot"]),
        text: z
          .string()
          .transform((v) => stripHtml(v))
          .pipe(z.string().min(1).max(2000)),
      }),
    )
    .max(30)
    .optional()
    .default([]),
});

export async function POST(req: Request) {
  const clientIp = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "chat";
  const rate = checkOutboxRateLimit(`chat:${clientIp}`, 30, 60_000);
  if (!rate.allowed) {
    return NextResponse.json(
      { error: "Too many messages. Please wait a moment." },
      { status: 429, headers: { "Retry-After": String(rate.retryAfterSec) } },
    );
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const parsed = ChatRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid chat message", details: parsed.error.flatten() },
      { status: 400 },
    );
  }

  const { thread_id, text, channel, history } = parsed.data;
  const chatWebhookUrl = process.env.N8N_MEDIA_DESK_CHAT_URL;

  if (isN8nUrlConfigured(chatWebhookUrl)) {
    const liveRes = await callN8nWebhook<{ ok?: boolean; queued?: boolean }>(
      chatWebhookUrl,
      {
        event_type: "media_desk_chat",
        channel,
        thread_id,
        text,
        history,
      },
      15000,
    );

    if (liveRes.ok) {
      return NextResponse.json({
        ok: true,
        mode: "live",
        thread_id,
        queued: true,
      });
    }
  }

  // Fallback demo reply generated strictly from real store packages
  const { items } = await listAllPackagesHydrated();
  const normalized = text.toLowerCase();
  const matched =
    items.find(
      (p) =>
        normalized.includes(p.match.external_id.toLowerCase()) ||
        normalized.includes(p.match.payload.teams.home.name.toLowerCase()) ||
        normalized.includes(p.match.payload.teams.away.name.toLowerCase()) ||
        normalized.includes(p.match.payload.teams.home.tag.toLowerCase()) ||
        normalized.includes(p.match.payload.teams.away.tag.toLowerCase()),
    ) ?? items[0];

  const replyPayload: SlackThreadReplyPayload = matched
    ? {
        type: "slack.thread_reply",
        channel,
        thread_id,
        text: `Drafted bilingual package from verified telemetry for ${matched.match.external_id} (${matched.match.payload.teams.home.name} vs ${matched.match.payload.teams.away.name}, ${matched.match.payload.sponsor}). Ready for review and sign-off.`,
        package_id: matched.pkg.id,
        external_id: matched.match.external_id,
        sponsor: matched.match.payload.sponsor,
        tone_score: matched.compliance?.tone_score ?? 0.94,
        variants: matched.variants.map((v) => ({
          platform: v.platform,
          language: v.language,
          body: v.body,
        })),
        actions: ["approve", "request_changes", "reject"],
        source: "portal",
      }
    : {
        type: "slack.thread_reply",
        channel,
        thread_id,
        text: "No match packages exist in the workspace yet. Run a demo match first to generate grounded bilingual drafts.",
        package_id: null,
        variants: [],
        actions: [],
        source: "portal",
      };

  const inserted = await insertOutboxEvent({
    type: "slack.thread_reply",
    channel,
    thread_id,
    package_id: replyPayload.package_id,
    payload: replyPayload,
    simulated: true,
  });

  return NextResponse.json({
    ok: true,
    mode: "fallback",
    thread_id,
    replyEvent: inserted.event,
  });
}
