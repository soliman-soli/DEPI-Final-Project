import { NextResponse } from "next/server";
import { insertOutboxEvent } from "@/lib/outbox/repository";
import {
  checkOutboxRateLimit,
  OutboxEventInputSchema,
  verifyPortalSecret,
} from "@/lib/outbox/validation";
import {
  getSupabaseAdminClient,
  isSupabaseServerConfigured,
} from "@/lib/supabase/server";

const MAX_BODY_BYTES = 64 * 1024;

export async function POST(req: Request) {
  const clientIp = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "n8n";
  const rate = checkOutboxRateLimit(`outbox:${clientIp}`, 60, 60_000);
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
  const supabase = getSupabaseAdminClient();

  try {
    // Handle n8n pipeline progress & validator-escalation callbacks cleanly
    if (data.type === "pipeline.update") {
      if (supabase && isSupabaseServerConfigured()) {
        if (data.run_id) {
          await supabase
            .from("pipeline_runs")
            .update({
              status: data.status,
              current_step: data.current_step,
              moments_created: data.moments_created ?? 0,
              error: data.error ?? data.needs_attention_reason ?? null,
              finished_at:
                data.status === "succeeded" ||
                data.status === "failed" ||
                data.status === "needs_attention"
                  ? new Date().toISOString()
                  : null,
            })
            .eq("id", data.run_id);
        }

        if (data.status === "needs_attention" && data.package_id) {
          await supabase
            .from("content_packages")
            .update({ status: "needs_attention" })
            .eq("id", data.package_id);

          await supabase.from("audit_log").insert({
            actor: "n8n Validator",
            action: "package.needs_attention",
            entity: "content_packages",
            entity_id: data.package_id,
            meta: {
              reason:
                data.needs_attention_reason ||
                data.error ||
                "Validator flagged package after max 2 rewrite rounds",
              current_step: data.current_step,
            },
          });
        }
      }

      return NextResponse.json({ ok: true, handled: "pipeline.update" }, { status: 201 });
    }

    const threadId = data.type === "agent.reply" ? data.thread_id : data.package_id ?? null;
    const packageId = data.package_id ?? null;
    const simulated =
      "simulated" in data && typeof data.simulated === "boolean"
        ? data.simulated
        : true;

    const res = await insertOutboxEvent({
      type: data.type,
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
