import { NextResponse } from "next/server";
import { requireAuthorizedUser } from "@/lib/auth/server-reviewer";
import { enforceRateLimit } from "@/lib/security/rate-limit";
import { cloneInitialStore } from "@/lib/data/mock-store";

export async function POST(req: Request) {
  const limited = enforceRateLimit(req, "demo-reset", 10, 60_000);
  if (limited) return limited;
  const auth = await requireAuthorizedUser(["admin"]);
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }
  globalThis.__matchDayStudioStore = cloneInitialStore();
  return NextResponse.json({ ok: true });
}
