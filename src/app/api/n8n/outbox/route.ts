import { NextResponse } from "next/server";
import { insertOutboxEvent } from "@/lib/outbox/repository";
import {
  checkOutboxRateLimit,
  OutboxEventInputSchema,
  verifyPortalSecret,
} from "@/lib/outbox/validation";

const MAX_BODY_BYTES = 64 * 1024;

export async function POST(req: Request) {
  const clientIp = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "n8n";
  const rate = checkOutboxRateLimit(`outbox:${clientIp}`);
  if (!rate.allowed) {
    return NextResponse.json(
      { error: "Rate limit exceeded" },
      { status: 429, headers: { "Retry-After": String(rate.retryAfterSec) } },
    );
  }

  const secret = req.headers.get("x-portal-secret");
  if (!verifyPortalSecret(secret)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const rawText = await req.text();
  if (Buffer.byteLength(rawText, "utf8") > MAX_BODY_BYTES) {
    return NextResponse.json(
      { error: "Payload exceeds 64KB limit" },
      { status: 413 },
    );
  }

  let parsedJson: unknown;
  try {
    parsedJson = JSON.parse(rawText);
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const parsed = OutboxEventInputSchema.safeParse(parsedJson);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid outbox event payload", details: parsed.error.flatten() },
      { status: 400 },
    );
  }

  const data = parsed.data;
  const channel =
    data.type === "social.post"
      ? data.platform
      : data.channel || "#media-desk";
  const threadId =
    data.type === "slack.thread_reply"
      ? data.thread_id
      : data.package_id;
  const packageId = data.package_id ?? null;
  const simulated = "simulated" in data && typeof data.simulated === "boolean"
    ? data.simulated
    : true;

  try {
    const res = await insertOutboxEvent({
      type: data.type,
      channel,
      thread_id: threadId,
      package_id: packageId,
      payload: data,
      simulated,
    });
    return NextResponse.json(
      { ok: true, source: res.source, event: res.event },
      { status: 201 },
    );
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to save outbox event" },
      { status: 500 },
    );
  }
}
