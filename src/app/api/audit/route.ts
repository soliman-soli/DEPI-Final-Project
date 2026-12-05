import { NextResponse } from "next/server";
import { listAuditLogs } from "@/lib/data/studio-repository";

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const actor = searchParams.get("actor") ?? undefined;
    const entity = searchParams.get("entity") ?? undefined;
    const data = await listAuditLogs({ actor, entity });
    return NextResponse.json(data);
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to load audit log" },
      { status: 500 }
    );
  }
}
