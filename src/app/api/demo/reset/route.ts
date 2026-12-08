import { NextResponse } from "next/server";
import { requireAuthorizedUser } from "@/lib/auth/server-reviewer";
import { cloneInitialStore } from "@/lib/data/mock-store";

export async function POST() {
  const auth = await requireAuthorizedUser(["admin"]);
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }
  globalThis.__matchDayStudioStore = cloneInitialStore();
  return NextResponse.json({ ok: true });
}
