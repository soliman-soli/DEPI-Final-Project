import { NextResponse } from "next/server";
import { randomUUID } from "crypto";
import { z } from "zod";
import { requireAuthorizedUser } from "@/lib/auth/server-reviewer";
import { callN8nWebhook, resolveN8nWebhookUrl } from "@/lib/n8n/client";
import { checkOutboxRateLimit, stripHtml } from "@/lib/outbox/validation";
import {
  getSupabaseAdminClient,
  isSupabaseServerConfigured,
} from "@/lib/supabase/server";
import type { ExecutionTraceStep } from "@/lib/trace/types";

const StoryStartSchema = z.object({
  external_id: z
    .string()
    .transform((v) => stripHtml(v))
    .pipe(z.string().min(2).max(120)),
  interval_minutes: z.number().int().min(1).max(1440).default(10),
  start_in_minutes: z.number().int().min(0).max(1440).default(1),
  max_moments: z.number().int().min(1).max(12).default(8),
});

export interface PlannedMomentItem {
  id: string;
  kind: string;
  minute: number | null;
  title?: string | null;
  scheduled_for: string | null;
  package_id?: string | null;
  status?: string;
}

export async function POST(req: Request) {
  const auth = await requireAuthorizedUser(["admin", "reviewer"]);
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const clientIp = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "story";
  const rate = checkOutboxRateLimit(`story-start:${clientIp}`, 20, 60_000);
  if (!rate.allowed) {
    return NextResponse.json(
      { error: "Rate limit exceeded" },
      { status: 429, headers: { "Retry-After": String(rate.retryAfterSec) } }
    );
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const parsed = StoryStartSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid story configuration", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const url = resolveN8nWebhookUrl("match-story");
  if (!url) {
    return NextResponse.json(
      { error: "N8N_INTAKE_WEBHOOK_URL is not configured on the server." },
      { status: 503 }
    );
  }

  const jobId = randomUUID();
  const t0 = Date.now();
  const supabase = getSupabaseAdminClient();
  let matchId: string | null = null;
  let runId: string | null = null;

  if (supabase && isSupabaseServerConfigured()) {
    const { data: matchRow } = await supabase
      .from("matches")
      .select("id")
      .eq("external_id", parsed.data.external_id)
      .maybeSingle();
    matchId = (matchRow as { id?: string } | null)?.id ?? null;

    const { data: runRow } = await supabase
      .from("pipeline_runs")
      .insert({
        match_id: matchId,
        external_id: parsed.data.external_id,
        workflow: "story_generation",
        status: "running",
        current_step: "dispatching_story_planner",
      })
      .select("id")
      .maybeSingle();
    runId = (runRow as { id?: string } | null)?.id ?? null;
  }

  const steps: ExecutionTraceStep[] = [
    {
      id: "validate-story-config",
      title: "Validate imported match & story schedule settings",
      layer: "Portal",
      status: "done",
      durationMs: 1,
      evidence: { ...parsed.data, match_id: matchId, run_id: runId },
    },
  ];

  const liveRes = await callN8nWebhook<{
    job_id?: string;
    moments?: PlannedMomentItem[];
    steps?: ExecutionTraceStep[];
  }>(
    url,
    {
      event_type: "match_story",
      job_id: jobId,
      run_id: runId,
      match_id: matchId,
      ...parsed.data,
    },
    10000
  );

  if (!liveRes.ok || !liveRes.data) {
    const errText = liveRes.error || "Failed to start n8n Match Story workflow";
    const isTimeout = errText.includes("408") || /abort|timeout/i.test(errText);
    if (supabase && runId) {
      await supabase
        .from("pipeline_runs")
        .update({
          status: "failed",
          current_step: isTimeout ? "n8n_timeout" : "story_dispatch_failed",
          error: errText,
          finished_at: new Date().toISOString(),
        })
        .eq("id", runId);
    }
    return NextResponse.json(
      { error: errText, run_id: runId },
      { status: isTimeout ? 504 : 502 }
    );
  }

  const plannedCount = liveRes.data.moments?.length ?? 0;
  if (supabase && runId) {
    await supabase
      .from("pipeline_runs")
      .update({
        status: plannedCount > 0 ? "succeeded" : "running",
        current_step:
          plannedCount > 0
            ? "packages_ready_for_review"
            : "extracting_moments_and_drafting",
        moments_created: plannedCount,
        finished_at: plannedCount > 0 ? new Date().toISOString() : null,
      })
      .eq("id", runId);
  }

  const mergedSteps: ExecutionTraceStep[] =
    Array.isArray(liveRes.data.steps) && liveRes.data.steps.length > 0
      ? [...steps, ...liveRes.data.steps]
      : [
          ...steps,
          {
            id: "n8n-story-dispatch",
            title: "Dispatched to n8n Match Story planner (HTTP 202)",
            layer: "n8n workflow",
            status: "done",
            durationMs: Math.max(1, Date.now() - t0),
            evidence: {
              run_id: runId,
              match_id: matchId,
              external_id: parsed.data.external_id,
              moments_planned: plannedCount,
            },
          },
        ];

  return NextResponse.json(
    {
      ok: true,
      run_id: runId,
      match_id: matchId,
      job_id: liveRes.data.job_id ?? jobId,
      external_id: parsed.data.external_id,
      moments: liveRes.data.moments ?? [],
      steps: mergedSteps,
    },
    { status: 202 }
  );
}
