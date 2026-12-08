import { NextResponse } from "next/server";
import { z } from "zod";
import { requireAuthorizedUser } from "@/lib/auth/server-reviewer";
import { callN8nWebhook, resolveN8nWebhookUrl } from "@/lib/n8n/client";
import { checkOutboxRateLimit, stripHtml } from "@/lib/outbox/validation";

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

  const clientIp = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "library-import";
  const rate = checkOutboxRateLimit(`library-import:${clientIp}`, 20, 60_000);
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

  const parsed = LibraryImportSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid fixture import payload", details: parsed.error.flatten() },
      { status: 400 },
    );
  }

  const url = resolveN8nWebhookUrl("match-library");
  if (!url) {
    return NextResponse.json(
      { error: "N8N_INTAKE_WEBHOOK_URL is not configured on the server." },
      { status: 503 },
    );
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
      fixture_id: parsed.data.fixture_id,
      sponsor: parsed.data.sponsor || undefined,
    },
    12000,
  );

  if (!liveRes.ok || !liveRes.data) {
    return NextResponse.json(
      { error: liveRes.error || "n8n Match Library import failed" },
      { status: 502 },
    );
  }

  return NextResponse.json(
    {
      ok: true,
      external_id: liveRes.data.external_id ?? `af-${parsed.data.fixture_id}`,
      match_id: liveRes.data.match_id ?? null,
      summary: liveRes.data.summary ?? null,
      warnings: liveRes.data.warnings ?? [],
    },
    { status: 202 },
  );
}
