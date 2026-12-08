import { NextResponse } from "next/server";
import { cloneInitialStore } from "@/lib/data/mock-store";

export async function POST() {
  globalThis.__matchDayStudioStore = cloneInitialStore();
  return NextResponse.json({ ok: true });
}
