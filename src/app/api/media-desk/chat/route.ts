import { NextResponse } from "next/server";
import { z } from "zod";
import { callN8nWebhook, isN8nUrlConfigured } from "@/lib/n8n/client";
import { checkOutboxRateLimit, stripHtml } from "@/lib/outbox/validation";

const ChatRequestSchema = z.object({
  thread_id: z
    .string()
    .transform((v) => stripHtml(v))
    .pipe(z.string().min(1).max(120)),
  text: z
    .string()
    .transform((v) => stripHtml(v))
    .pipe(z.string().min(1).max(2000)),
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

  const chatWebhookUrl = process.env.N8N_MEDIA_DESK_CHAT_URL;
  if (!isN8nUrlConfigured(chatWebhookUrl)) {
    return NextResponse.json(
      { error: "N8N_MEDIA_DESK_CHAT_URL is not configured on the server." },
      { status: 503 },
    );
  }

  const liveRes = await callN8nWebhook<{ ok?: boolean; queued?: boolean }>(
    chatWebhookUrl,
    {
      thread_id: parsed.data.thread_id,
      text: parsed.data.text,
      history: parsed.data.history,
    },
    8000,
  );

  if (!liveRes.ok) {
    return NextResponse.json(
      { error: liveRes.error || "Failed to reach n8n Media Desk webhook" },
      { status: 502 },
    );
  }

  return NextResponse.json(
    {
      ok: true,
      mode: "live",
      thread_id: parsed.data.thread_id,
      queued: true,
    },
    { status: 202 },
  );
}
