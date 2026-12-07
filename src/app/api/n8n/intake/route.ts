import { NextResponse } from "next/server";
import { randomUUID } from "crypto";
import { z } from "zod";

import { callN8nWebhook } from "@/lib/n8n/client";

import {
  createDemoMatchPackage,
} from "@/lib/data/studio-repository";
import { buildSlackMessageEvent } from "@/lib/outbox/helpers";
import { insertOutboxEvent } from "@/lib/outbox/repository";

import type {
  ExecutionTraceStep,
} from "@/lib/trace/types";

export const maxDuration = 60;


/* ==========================================
   MATCH PAYLOAD VALIDATION
   ========================================== */

const MatchIntakeSchema = z.object({
  external_id: z.string().min(3).optional(),

  payload: z.object({
    league: z.string().min(2),

    format: z.string().min(2),

    teams: z.object({
      home: z.object({
        name: z.string(),
        tag: z.string(),
        score: z.number().int().min(0),
      }),

      away: z.object({
        name: z.string(),
        tag: z.string(),
        score: z.number().int().min(0),
      }),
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


/* ==========================================
   INTAKE ENDPOINT
   ========================================== */

export async function POST(req: Request) {
  const steps: ExecutionTraceStep[] = [];

  const t0 = Date.now();

  try {
    const body = await req.json();

    const parsed =
      MatchIntakeSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        {
          error: "Invalid match payload",
          details: parsed.error.flatten(),
        },
        { status: 400 }
      );
    }

    const payload = parsed.data.payload;

    const jobId = randomUUID();

    const externalId =
      parsed.data.external_id ??
      `LCK-DEMO-${new Date()
        .toISOString()
        .slice(11, 19)
        .replace(/:/g, "")}`;


    /* ======================================
       1. VALIDATE INTAKE PAYLOAD
       ====================================== */

    steps.push({
      id: "validate-payload",

      title:
        "Validate verified match payload schema",

      layer: "Portal",

      status: "done",

      durationMs: Math.max(
        1,
        Date.now() - t0
      ),

      evidence: {
        job_id: jobId,

        external_id: externalId,

        teams:
          `${payload.teams.home.tag} vs ${payload.teams.away.tag}`,

        sponsor: payload.sponsor,
      },
    });


    /* ======================================
       2. LIVE N8N WORKFLOW
       ====================================== */

    const webhookStart = Date.now();

    const liveRes = await callN8nWebhook<{
      match_id?: string;
      package_id?: string;
      status?: string;
      steps?: ExecutionTraceStep[];
    }>(
      process.env.N8N_INTAKE_WEBHOOK_URL,

      {
        event_type: "match_intake",

        job_id: jobId,

        external_id: externalId,

        payload,
      },

      8000
    );


    if (liveRes.ok && liveRes.data) {
      const dispatchStep: ExecutionTraceStep = {
        id: "n8n-intake-dispatch",

        title:
          "Dispatch payload to n8n Studio Pipeline webhook",

        layer: "n8n workflow",

        status: "done",

        durationMs: Math.max(
          1,
          Date.now() - webhookStart
        ),

        evidence: {
          status:
            liveRes.data.status ?? "queued",

          match_id:
            liveRes.data.match_id ?? null,

          package_id:
            liveRes.data.package_id ?? null,
        },
      };

      const returnedSteps =
        Array.isArray(liveRes.data.steps)
          ? liveRes.data.steps
          : [];

      const liveSteps = [
        ...steps,
        dispatchStep,

        ...returnedSteps.filter(
          (step) =>
            step.id !== "validate-payload" &&
            step.id !== "n8n-intake-dispatch"
        ),
      ];

      return NextResponse.json(
        {
          ...liveRes.data,

          job_id: jobId,

          mode: "live",

          external_id: externalId,

          status:
            liveRes.data.status ?? "queued",

          steps: liveSteps,
        },

        { status: 202 }
      );
    }


    /* ======================================
       3. FALLBACK DEMO GENERATION
       ====================================== */

    const genStart = Date.now();

    const created =
      await createDemoMatchPackage(
        payload,
        externalId
      );

    const genMs = Math.max(
      1,
      Date.now() - genStart
    );

    const hydrated =
      created.hydratedPackage;

    const slackEvent = buildSlackMessageEvent(hydrated, {
      channel: "#media-desk",
      simulated: true,
    });
    const outboxRes = await insertOutboxEvent({
      id: slackEvent.id,
      type: slackEvent.type,
      channel: slackEvent.channel,
      thread_id: slackEvent.thread_id,
      package_id: slackEvent.package_id,
      payload: slackEvent.payload,
      simulated: slackEvent.simulated,
      created_at: slackEvent.created_at,
    });


    /* ======================================
       4. RESEARCH INPUT RECORD

       Demo preparation, not an independent
       AI research execution.
       ====================================== */

    steps.push({
      id: "demo-prepare-research-input",

      title:
        "Prepare match intelligence from demo telemetry",

      layer: "Portal",

      status: "done",

      durationMs: 0,

      evidence: {
        executionType: "demo-artifact",

        independentAgentExecution: false,

        separatelyTimed: false,

        league: payload.league,

        format: payload.format,

        source: payload.verified_source,

        winner: payload.winner,

        homeScore:
          payload.teams.home.score,

        awayScore:
          payload.teams.away.score,

        mvp: payload.mvp.player,

        groundedClaims:
          hydrated.claims.length,
      },
    });


    /* ======================================
       5. BILINGUAL CONTENT RECORD
       ====================================== */

    steps.push({
      id: "draft-bilingual-variants",

      title:
        "Prepare EN and AR-EG content using demo templates",

      layer: "Portal",

      status:
        hydrated.variants.length > 0
          ? "done"
          : "failed",

      durationMs: 0,

      evidence: {
        executionType: "demo-template",

        independentAgentExecution: false,

        separatelyTimed: false,

        variantsCount:
          hydrated.variants.length,

        languages: ["en", "ar-eg"],

        platforms: [
          "x",
          "instagram",
          "linkedin",
        ],

        totalDemoGenerationMs: genMs,

        variants:
          hydrated.variants.map(
            (variant) => ({
              platform: variant.platform,

              language: variant.language,

              charCount: variant.char_count,
            })
          ),
      },
    });


    /* ======================================
       6. COMPLIANCE RECORD
       ====================================== */

    steps.push({
      id: "check-sponsor-and-grounding",

      title:
        "Load recorded demo compliance and grounding results",

      layer: "Portal",

      status: hydrated.compliance
        ? "done"
        : "pending",

      durationMs: 0,

      evidence: {
        executionType:
          "demo-compliance-record",

        independentAgentExecution: false,

        separatelyTimed: false,

        compliancePassed:
          hydrated.compliance?.passed ??
          null,

        toneScore:
          hydrated.compliance?.tone_score ??
          null,

        rewriteRounds:
          created.pkg.rewrite_rounds,

        rewriteEventsRecorded: false,

        bannedFound:
          hydrated.compliance?.banned_found ??
          [],

        missingDisclaimers:
          hydrated.compliance
            ?.missing_disclaimers ?? [],

        groundedClaims:
          hydrated.claims.map((claim) => ({
            claim: claim.claim,

            sourcePath:
              claim.source_path,

            verified:
              claim.verified,
          })),
      },
    });


    /* ======================================
       7. DESIGN BRIEF RECORD
       ====================================== */

    steps.push({
      id: "demo-prepare-design-brief",

      title:
        "Prepare visual design briefs using demo templates",

      layer: "Portal",

      status:
        hydrated.briefs.length > 0
          ? "done"
          : "pending",

      durationMs: 0,

      evidence: {
        executionType:
          "demo-design-template",

        independentAgentExecution: false,

        separatelyTimed: false,

        briefsCount:
          hydrated.briefs.length,

        briefs:
          hydrated.briefs.map((brief) => ({
            platform: brief.platform,

            width: brief.width,

            height: brief.height,

            layout: brief.layout,

            copyHierarchy:
              brief.copy_hierarchy,
          })),
      },
    });


    /* ======================================
       8. APPROVAL PACKAGE RECORD
       ====================================== */

    steps.push({
      id: "queue-for-approval",

      title:
        "Prepare content package for human review",

      layer: "Portal",

      status: "done",

      durationMs: 0,

      evidence: {
        match_id:
          created.match.id,

        package_id:
          created.pkg.id,

        status:
          created.pkg.status,

        humanApprovalRequired: true,

        approvalCount:
          hydrated.approvals.length,

        publishCount:
          hydrated.publishLogs.length,

        rewriteRounds:
          created.pkg.rewrite_rounds,
      },
    });


    /* ======================================
       9. RETURN FALLBACK RESULT
       ====================================== */

    return NextResponse.json(
      {
        job_id: jobId,

        mode: "fallback",

        fallbackReason: liveRes.error,

        match_id:
          created.match.id,

        package_id:
          created.pkg.id,

        external_id:
          created.match.external_id,

        status:
          created.pkg.status,

        steps,

        hydratedPackage: hydrated,

        outboxEvent: outboxRes.event,
      },

      { status: 202 }
    );

  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : "Failed to process match intake",
      },

      { status: 500 }
    );
  }
}