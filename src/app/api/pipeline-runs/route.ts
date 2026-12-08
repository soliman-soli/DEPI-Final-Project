import { NextResponse } from "next/server";
import { getStudioStore } from "@/lib/data/mock-store";
import {
  getSupabaseAdminClient,
  isSupabaseServerConfigured,
} from "@/lib/supabase/server";
import type { PipelineRunRecord } from "@/lib/supabase/types";

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const matchId = searchParams.get("match_id");
    const externalId = searchParams.get("external_id");

    const supabase = getSupabaseAdminClient();
    if (!supabase || !isSupabaseServerConfigured()) {
      const store = getStudioStore();
      const filteredPkgs = externalId
        ? store.packages.filter((p) => {
            const m = store.matches.find((mm) => mm.id === p.match_id);
            return m?.external_id === externalId || p.match_id === matchId;
          })
        : matchId
          ? store.packages.filter((p) => p.match_id === matchId)
          : store.packages;

      return NextResponse.json({
        source: "demo",
        runs: [] as PipelineRunRecord[],
        momentsReadyCount: filteredPkgs.length,
      });
    }

    let query = supabase
      .from("pipeline_runs")
      .select("*")
      .order("started_at", { ascending: false })
      .limit(20);

    if (matchId) {
      query = query.eq("match_id", matchId);
    } else if (externalId) {
      query = query.eq("external_id", externalId);
    }

    const { data: runs, error } = await query;
    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    let resolvedMatchId = matchId;
    if (!resolvedMatchId && externalId) {
      const { data: mRow } = await supabase
        .from("matches")
        .select("id")
        .eq("external_id", externalId)
        .maybeSingle();
      resolvedMatchId = (mRow as { id?: string } | null)?.id ?? null;
    }

    let momentsReadyCount = 0;
    let needsAttentionCount = 0;
    if (resolvedMatchId) {
      const { data: pkgRows } = await supabase
        .from("content_packages")
        .select("id, status")
        .eq("match_id", resolvedMatchId);

      const list = (pkgRows ?? []) as Array<{ id: string; status: string }>;
      momentsReadyCount = list.filter((p) =>
        ["pending_review", "in_review", "changes_requested", "needs_attention"].includes(
          p.status
        )
      ).length;
      needsAttentionCount = list.filter((p) => p.status === "needs_attention").length;
    }

    // Auto-reconcile a 'running' story run if packages have landed in content_packages
    const typedRuns = (runs ?? []) as PipelineRunRecord[];
    for (const run of typedRuns) {
      if (
        run.workflow === "story_generation" &&
        (run.status === "running" || run.status === "queued") &&
        momentsReadyCount > 0
      ) {
        run.status = needsAttentionCount > 0 ? "needs_attention" : "succeeded";
        run.current_step =
          needsAttentionCount > 0
            ? "packages_ready_with_warnings"
            : "packages_ready_for_review";
        run.moments_created = momentsReadyCount;
        await supabase
          .from("pipeline_runs")
          .update({
            status: run.status,
            current_step: run.current_step,
            moments_created: momentsReadyCount,
            finished_at: new Date().toISOString(),
          })
          .eq("id", run.id);
      }
    }

    return NextResponse.json({
      source: "supabase",
      runs: typedRuns,
      momentsReadyCount,
      needsAttentionCount,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to load pipeline runs" },
      { status: 500 }
    );
  }
}
