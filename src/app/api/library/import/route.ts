import { NextResponse } from "next/server";
import { z } from "zod";
import { requireAuthorizedUser } from "@/lib/auth/server-reviewer";
import { callN8nWebhook, resolveN8nWebhookUrl } from "@/lib/n8n/client";
import { checkOutboxRateLimit, stripHtml } from "@/lib/outbox/validation";
import {
  getSupabaseAdminClient,
  isSupabaseServerConfigured,
} from "@/lib/supabase/server";

const LibraryImportSchema = z.object({
  fixture_id: z.union([z.number().int().positive(), z.string().min(1).max(40)]),
  sponsor: z
    .string()
    .transform((v) => stripHtml(v))
    .pipe(z.string().max(120))
    .optional(),
});

export async function POST(req: Request) {
  const auth = await requireAuthorizedUser(["admin", "reviewer"]);
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const clientIp =
    req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "library-import";
  const rate = checkOutboxRateLimit(`library-import:${clientIp}`, 20, 60_000);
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

  const parsed = LibraryImportSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid fixture import payload", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const url = resolveN8nWebhookUrl("match-library");
  if (!url) {
    return NextResponse.json(
      { error: "N8N_INTAKE_WEBHOOK_URL is not configured on the server." },
      { status: 503 }
    );
  }

  const externalId = String(parsed.data.fixture_id).startsWith("af-")
    ? String(parsed.data.fixture_id)
    : `af-${parsed.data.fixture_id}`;

  const supabase = getSupabaseAdminClient();
  let existingMatchId: string | null = null;
  let runId: string | null = null;

  if (supabase && isSupabaseServerConfigured()) {
    const { data: existingMatch } = await supabase
      .from("matches")
      .select("id")
      .eq("external_id", externalId)
      .maybeSingle();

    existingMatchId = (existingMatch as { id?: string } | null)?.id ?? null;

    const { data: runRow } = await supabase
      .from("pipeline_runs")
      .insert({
        match_id: existingMatchId,
        external_id: externalId,
        workflow: "match_import",
        status: "running",
        current_step: existingMatchId ? "refreshing_existing_fixture" : "importing_from_api_football",
      })
      .select("id")
      .maybeSingle();
    runId = (runRow as { id?: string } | null)?.id ?? null;
  }

  const liveRes = await callN8nWebhook<{
    external_id?: string;
    match_id?: string;
    summary?: string;
    warnings?: string[];
  }>(
    url,
    {
      event_type: "match_library",
      action: "import",
      mode: existingMatchId ? "upsert" : "insert",
      run_id: runId,
      fixture_id: parsed.data.fixture_id,
      external_id: externalId,
      sponsor: parsed.data.sponsor || undefined,
    },
    15000
  );

  if (!liveRes.ok || !liveRes.data) {
    const errText = liveRes.error || "n8n Match Library import failed";
    const isRateLimit = errText.includes("429") || /rate limit/i.test(errText);
    const isTimeout = errText.includes("408") || /abort|timeout/i.test(errText);

    if (supabase && runId) {
      await supabase
        .from("pipeline_runs")
        .update({
          status: "failed",
          current_step: isRateLimit
            ? "api_football_rate_limited"
            : isTimeout
              ? "n8n_timeout"
              : "import_failed",
          error: errText,
          finished_at: new Date().toISOString(),
        })
        .eq("id", runId);
    }

    return NextResponse.json(
      {
        error: isRateLimit
          ? "API-Football rate limit reached. Wait 60 seconds and retry."
          : isTimeout
            ? "n8n import timed out. Check Pipeline Runs and retry."
            : errText,
        run_id: runId,
      },
      { status: isRateLimit ? 429 : isTimeout ? 504 : 502 }
    );
  }

  const resolvedExternalId = liveRes.data.external_id ?? externalId;
  let resolvedMatchId = liveRes.data.match_id ?? existingMatchId;

  if (supabase && !resolvedMatchId) {
    const { data: mRow } = await supabase
      .from("matches")
      .select("id")
      .eq("external_id", resolvedExternalId)
      .maybeSingle();
    resolvedMatchId = (mRow as { id?: string } | null)?.id ?? null;
  }

  if (supabase && runId) {
    await supabase
      .from("pipeline_runs")
      .update({
        match_id: resolvedMatchId,
        external_id: resolvedExternalId,
        status: "succeeded",
        current_step: existingMatchId ? "fixture_upserted" : "fixture_saved",
        finished_at: new Date().toISOString(),
      })
      .eq("id", runId);
  }

  return NextResponse.json(
    {
      ok: true,
      run_id: runId,
      alreadyImported: Boolean(existingMatchId),
      external_id: resolvedExternalId,
      match_id: resolvedMatchId,
      summary: liveRes.data.summary ?? null,
      warnings: liveRes.data.warnings ?? [],
    },
    { status: 202 }
  );
}
