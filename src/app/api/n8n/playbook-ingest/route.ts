import { NextResponse } from "next/server";
import { callN8nWebhook } from "@/lib/n8n/client";
import { addIngestedPlaybookChunks } from "@/lib/data/studio-repository";
import { getSupabaseAdminClient, isSupabaseServerConfigured } from "@/lib/supabase/server";

export const maxDuration = 60;

export async function POST(req: Request) {
  try {
    const formData = await req.formData();
    const file = formData.get("file");
    const sponsorIdRaw = formData.get("sponsor_id");
    const sponsorId =
      typeof sponsorIdRaw === "string" && sponsorIdRaw && sponsorIdRaw !== "none"
        ? sponsorIdRaw
        : null;

    if (!(file instanceof File)) {
      return NextResponse.json({ error: "PDF file is required" }, { status: 400 });
    }

    const bytes = new Uint8Array(await file.arrayBuffer());
    const header = new TextDecoder("ascii").decode(bytes.slice(0, 5));
    if (header !== "%PDF-") {
      return NextResponse.json(
        { error: "Invalid file signature: expected a valid %PDF- document" },
        { status: 400 }
      );
    }

    if (bytes.byteLength > 10 * 1024 * 1024) {
      return NextResponse.json(
        { error: "File exceeds 10 MB limit" },
        { status: 400 }
      );
    }

    const storagePath = `playbooks/${Date.now()}-${file.name.replace(/[^a-zA-Z0-9._-]/g, "_")}`;
    const supabase = getSupabaseAdminClient();
    if (supabase && isSupabaseServerConfigured()) {
      await supabase.storage
        .from("playbooks")
        .upload(storagePath, bytes, { contentType: "application/pdf", upsert: true });
    }

    const liveRes = await callN8nWebhook<{ chunks_added?: number }>(
      process.env.N8N_PLAYBOOK_INGEST_URL,
      {
        storage_path: storagePath,
        filename: file.name,
        sponsor_id: sponsorId,
      }
    );

    if (liveRes.ok && liveRes.data) {
      return NextResponse.json({
        mode: "live",
        storage_path: storagePath,
        chunks_added: liveRes.data.chunks_added ?? 0,
      });
    }

    const simulatedChunks = [
      {
        sponsor_id: sponsorId,
        content: `[${file.name}] Section 1.1 Brand Lockup & Mandatory Hashtags: All match-day recaps must retain the official sponsor tag and localized disclaimer in both EN and AR-EG.`,
        source_page: 1,
      },
      {
        sponsor_id: sponsorId,
        content: `[${file.name}] Section 2.4 Competitor Guardrail & AI Disclosure: Rival brands are strictly prohibited; any generative background artwork requires explicit AI-assisted labeling.`,
        source_page: 2,
      },
    ];

    const created = await addIngestedPlaybookChunks(simulatedChunks, file.name);
    return NextResponse.json({
      mode: "fallback",
      fallbackReason: liveRes.error,
      storage_path: storagePath,
      chunks_added: created.length,
      chunks: created,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Playbook ingestion failed" },
      { status: 500 }
    );
  }
}
