import { NextResponse } from "next/server";
import { randomUUID } from "crypto";
import { z } from "zod";
import { callN8nWebhook } from "@/lib/n8n/client";
import { createDemoMatchPackage } from "@/lib/data/studio-repository";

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
  try {
    const body = await req.json();
    const parsed = MatchIntakeSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid match payload", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const jobId = randomUUID();
    const externalId =
      parsed.data.external_id ??
      `LCK-DEMO-${new Date().toISOString().slice(11, 19).replace(/:/g, "")}`;

    // Return quickly (202 Accepted) when n8n webhook acknowledges within 8s
    const liveRes = await callN8nWebhook<{
      match_id?: string;
      package_id?: string;
      status?: string;
    }>(
      process.env.N8N_INTAKE_WEBHOOK_URL,
      {
        job_id: jobId,
        external_id: externalId,
        payload: parsed.data.payload,
      },
      8000
    );

    if (liveRes.ok && liveRes.data) {
      return NextResponse.json(
        {
          job_id: jobId,
          mode: "live",
          external_id: externalId,
          status: liveRes.data.status ?? "queued",
          ...liveRes.data,
        },
        { status: 202 }
      );
    }

    const created = await createDemoMatchPackage(parsed.data.payload, externalId);
    return NextResponse.json(
      {
        job_id: jobId,
        mode: "fallback",
        fallbackReason: liveRes.error,
        match_id: created.match.id,
        package_id: created.pkg.id,
        external_id: created.match.external_id,
        status: created.pkg.status,
        hydratedPackage: created.hydratedPackage,
      },
      { status: 202 }
    );
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to process match intake" },
      { status: 500 }
    );
  }
}
