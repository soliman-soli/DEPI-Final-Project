import { NextResponse } from "next/server";
import { listOutboxEvents } from "@/lib/outbox/repository";

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const channel = searchParams.get("channel") || undefined;
    const type = searchParams.get("type") || undefined;
    const since = searchParams.get("since") || undefined;

    const data = await listOutboxEvents({ channel, type, since });
    return NextResponse.json(data);
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to load outbox events" },
      { status: 500 },
    );
  }
}
