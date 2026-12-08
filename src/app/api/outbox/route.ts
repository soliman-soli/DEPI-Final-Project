import { NextResponse } from "next/server";
import { listOutboxEvents } from "@/lib/outbox/repository";

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const type = searchParams.get("type") || undefined;
    const thread_id = searchParams.get("thread_id") || undefined;
    const package_id = searchParams.get("package_id") || undefined;
    const since = searchParams.get("since") || undefined;

    const data = await listOutboxEvents({ type, thread_id, package_id, since });
    return NextResponse.json(data);
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to load outbox events" },
      { status: 500 },
    );
  }
}
