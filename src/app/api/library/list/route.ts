import { NextResponse } from "next/server";
import { z } from "zod";
import { callN8nWebhook, resolveN8nWebhookUrl } from "@/lib/n8n/client";
import { listMatchesWithPackages } from "@/lib/data/studio-repository";
import { checkOutboxRateLimit } from "@/lib/outbox/validation";

const LibraryListSchema = z.object({
  league_id: z.number().int().positive(),
  season: z.union([z.literal(2022), z.literal(2023), z.literal(2024)]),
  team_id: z.number().int().positive().optional(),
});

export interface LibraryFixtureItem {
  fixture_id: number | string;
  external_id: string;
  date: string;
  round: string;
  league: string;
  home_team: string;
  away_team: string;
  home_score: number | null;
  away_score: number | null;
  venue?: string;
  imported?: boolean;
  match_id?: string;
}

export async function POST(req: Request) {
  const clientIp = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "library";
  const rate = checkOutboxRateLimit(`library-list:${clientIp}`, 30, 60_000);
  if (!rate.allowed) {
    return NextResponse.json(
      { error: "Rate limit exceeded" },
      { status: 429, headers: { "Retry-After": String(rate.retryAfterSec) } },
    );
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const parsed = LibraryListSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid league or season filter (allowed seasons: 2022, 2023, 2024)", details: parsed.error.flatten() },
      { status: 400 },
    );
  }

  const importedRes = await listMatchesWithPackages();
  const importedByExternalId = new Map(
    importedRes.items.map((i) => [i.match.external_id, i.match.id]),
  );

  const url = resolveN8nWebhookUrl("match-library");
  if (!url) {
    return NextResponse.json(
      {
        error: "N8N_INTAKE_WEBHOOK_URL is not configured. Configure it on the server to query API-Football fixtures.",
        fixtures: [],
      },
      { status: 503 },
    );
  }

  type RawN8nFixture = Partial<LibraryFixtureItem> & {
    fixture_id: number | string;
    home?: string;
    away?: string;
    home_goals?: number | null;
    away_goals?: number | null;
  };

  const liveRes = await callN8nWebhook<{
    fixtures?: RawN8nFixture[];
    warnings?: string[];
  }>(
    url,
    {
      event_type: "match_library",
      action: "list",
      league_id: parsed.data.league_id,
      season: parsed.data.season,
      team_id: parsed.data.team_id,
    },
    12000,
  );

  if (!liveRes.ok || !liveRes.data) {
    return NextResponse.json(
      { error: liveRes.error || "Failed to fetch fixtures from n8n Match Library", fixtures: [] },
      { status: 502 },
    );
  }

  const fixtures: LibraryFixtureItem[] = (liveRes.data.fixtures ?? []).map((f) => {
    const extId = f.external_id || `af-${f.fixture_id}`;
    const existingMatchId = importedByExternalId.get(extId);
    return {
      fixture_id: f.fixture_id,
      external_id: extId,
      date: f.date ?? "",
      round: f.round ?? "",
      league: f.league ?? "",
      home_team: f.home_team ?? f.home ?? "Home",
      away_team: f.away_team ?? f.away ?? "Away",
      home_score: f.home_score ?? f.home_goals ?? null,
      away_score: f.away_score ?? f.away_goals ?? null,
      venue: f.venue,
      imported: Boolean(f.imported || existingMatchId),
      match_id: f.match_id ?? existingMatchId,
    };
  });

  // Sort imported fixtures first, then by date descending
  fixtures.sort((a, b) => {
    if (Boolean(a.imported) !== Boolean(b.imported)) {
      return a.imported ? -1 : 1;
    }
    return (b.date ?? "").localeCompare(a.date ?? "");
  });

  return NextResponse.json({
    ok: true,
    fixtures,
    warnings: liveRes.data.warnings ?? [],
  });
}
