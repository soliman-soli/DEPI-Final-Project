import { NextResponse } from "next/server";
import { randomUUID } from "crypto";
import { z } from "zod";
import { callN8nWebhook } from "@/lib/n8n/client";
import { createDemoMatchPackage } from "@/lib/data/studio-repository";
import type { ExecutionTraceStep } from "@/lib/trace/types";

export const maxDuration = 60;

const MatchIntakeSchema = z.object({
  external_id: z.string().min(3).optional(),
  payload: z.object({
    league: z.string().min(2),
    format: z.string().min(2),
    teams: z.object({
      home: z.object({ name: z.string(), tag: z.string(), score: z.number().int().min(0) }),
      away: z.object({ name: z.string(), tag: z.string(), score: z.number().int().min(0) }),
    }),
    winner: z.string().min(1),
    mvp: z.object({
      player: z.string(),
      role: z.string(),
      kda: z.string(),
      damage_share: z.string(),
    }),
    key_stats: z.object({
      game3_duration: z.string().optional(),
      game2_duration: z.string().optional(),
      gold_diff_at_25: z.string(),
      barons_secured: z.number().int().min(0),
    }),
    sponsor: z.string().min(1),
    verified_source: z.string().min(1),
  }),
});

export async function POST(req: Request) {
  const steps: ExecutionTraceStep[] = [];
  const t0 = Date.now();
  try {
    const body = await req.json();
    const parsed = MatchIntakeSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid match payload", details: parsed.error.flatten() },
        { status: 400 },
      );
    }

    const jobId = randomUUID();
    const externalId =
      parsed.data.external_id ??
      `LCK-DEMO-${new Date().toISOString().slice(11, 19).replace(/:/g, "")}`;

    steps.push({
      id: "validate-payload",
      title: "Validate verified match payload schema",
      layer: "Portal",
      status: "done",
      durationMs: Math.max(1, Date.now() - t0),
      evidence: {
        job_id: jobId,
        external_id: externalId,
        teams: `${parsed.data.payload.teams.home.tag} vs ${parsed.data.payload.teams.away.tag}`,
        sponsor: parsed.data.payload.sponsor,
      },
    });

    const webhookStart = Date.now();
    // Return quickly (202 Accepted) when n8n webhook acknowledges within 8s
    const liveRes = await callN8nWebhook<{
      match_id?: string;
      package_id?: string;
      status?: string;
      steps?: ExecutionTraceStep[];
    }>(
      process.env.N8N_INTAKE_WEBHOOK_URL,
      {
        job_id: jobId,
        external_id: externalId,
        payload: parsed.data.payload,
      },
      8000,
    );

    if (liveRes.ok && liveRes.data) {
      const liveSteps: ExecutionTraceStep[] =
        Array.isArray(liveRes.data.steps) && liveRes.data.steps.length > 0
          ? liveRes.data.steps
          : [
              ...steps,
              {
                id: "n8n-intake-dispatch",
                title: "Dispatch payload to n8n Studio Pipeline webhook",
                layer: "n8n workflow",
                status: "done",
                durationMs: Math.max(1, Date.now() - webhookStart),
                evidence: {
                  status: liveRes.data.status ?? "queued",
                  match_id: liveRes.data.match_id ?? null,
                  package_id: liveRes.data.package_id ?? null,
                },
              },
            ];
      return NextResponse.json(
        {
          job_id: jobId,
          mode: "live",
          external_id: externalId,
          status: liveRes.data.status ?? "queued",
          steps: liveSteps,
          ...liveRes.data,
        },
        { status: 202 },
      );
    }

    const genStart = Date.now();
    const created = await createDemoMatchPackage(parsed.data.payload, externalId);
    const genMs = Math.max(1, Date.now() - genStart);

    steps.push(
      {
        id: "draft-bilingual-variants",
        title: "Generate EN and AR-EG variants for X, Instagram, and LinkedIn",
        layer: "Portal",
        status: "done",
        durationMs: genMs,
        evidence: {
          variantsCount: created.hydratedPackage.variants.length,
          platforms: ["x", "instagram", "linkedin"],
        },
      },
      {
        id: "check-sponsor-and-grounding",
        title: "Verify sponsor rules and ground MVP stats to JSON paths",
        layer: "Portal",
        status: "done",
        durationMs: 1,
        evidence: {
          compliancePassed: created.hydratedPackage.compliance?.passed ?? true,
          groundedClaims: created.hydratedPackage.claims.map((c) => ({
            claim: c.claim,
            sourcePath: c.source_path,
            verified: c.verified,
          })),
        },
      },
      {
        id: "queue-for-approval",
        title: "Queue package in Approvals (held awaiting human sign-off)",
        layer: "Database",
        status: "done",
        durationMs: 1,
        evidence: {
          match_id: created.match.id,
          package_id: created.pkg.id,
          status: created.pkg.status,
        },
      },
    );

    return NextResponse.json(
      {
        job_id: jobId,
        mode: "fallback",
        fallbackReason: liveRes.error,
        match_id: created.match.id,
        package_id: created.pkg.id,
        external_id: created.match.external_id,
        status: created.pkg.status,
        steps,
        hydratedPackage: created.hydratedPackage,
      },
      { status: 202 },
    );
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to process match intake" },
      { status: 500 },
    );
  }
}
