import { NextResponse } from "next/server";
import { callN8nWebhook, isN8nUrlConfigured } from "@/lib/n8n/client";
import { publishApprovedServerPackages } from "@/lib/outbox/repository";

export async function POST() {
  try {
    const publisherUrl = process.env.N8N_PUBLISHER_WEBHOOK_URL;
    if (isN8nUrlConfigured(publisherUrl)) {
      const liveRes = await callN8nWebhook<{
        published?: number;
        message?: string;
      }>(
        publisherUrl,
        {
          event_type: "publish_now",
          triggered_at: new Date().toISOString(),
        },
        15000,
      );

      if (liveRes.ok && liveRes.data) {
        return NextResponse.json({
          ok: true,
          mode: "live",
          publishedCount: liveRes.data.published ?? 0,
          message: liveRes.data.message ?? "Publisher workflow triggered.",
          events: [],
        });
      }
    }

    const demoResult = await publishApprovedServerPackages();
    return NextResponse.json({
      ok: true,
      mode: demoResult.source === "supabase" ? "live" : "fallback",
      publishedCount: demoResult.publishedCount,
      events: demoResult.events,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to run publisher" },
      { status: 500 },
    );
  }
}
