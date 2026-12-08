import { NextResponse } from "next/server";
import { z } from "zod";
import { requireAuthorizedUser } from "@/lib/auth/server-reviewer";
import { enforceRateLimit } from "@/lib/security/rate-limit";
import {
  deleteSponsor,
  listSponsors,
  upsertSponsor,
} from "@/lib/data/studio-repository";

const SponsorSchema = z.object({
  id: z.string().optional(),
  name: z.string().trim().min(2),
  required_tags: z.array(z.string()).default([]),
  required_disclaimers: z.array(z.string()).default([]),
  banned_brands: z.array(z.string()).default([]),
  tone_notes: z.string().default(""),
});

export async function GET() {
  try {
    const res = await listSponsors();
    return NextResponse.json(res);
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to load sponsors" },
      { status: 500 }
    );
  }
}

export async function POST(req: Request) {
  try {
    const limited = enforceRateLimit(req, "sponsors-write", 30, 60_000);
    if (limited) return limited;
    const auth = await requireAuthorizedUser(["admin", "reviewer"]);
    if (!auth.ok) {
      return NextResponse.json({ error: auth.error }, { status: auth.status });
    }
    const body = await req.json();
    const parsed = SponsorSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid sponsor data", details: parsed.error.flatten() },
        { status: 400 }
      );
    }
    const result = await upsertSponsor(parsed.data);
    return NextResponse.json(result);
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to save sponsor" },
      { status: 500 }
    );
  }
}

export async function DELETE(req: Request) {
  try {
    const auth = await requireAuthorizedUser(["admin", "reviewer"]);
    if (!auth.ok) {
      return NextResponse.json({ error: auth.error }, { status: auth.status });
    }
    const { searchParams } = new URL(req.url);
    const id = searchParams.get("id");
    if (!id) {
      return NextResponse.json({ error: "Sponsor id is required" }, { status: 400 });
    }
    await deleteSponsor(id);
    return NextResponse.json({ ok: true });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to delete sponsor" },
      { status: 500 }
    );
  }
}
