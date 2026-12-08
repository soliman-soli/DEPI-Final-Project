import { NextResponse } from "next/server";
import { requireAuthorizedUser } from "@/lib/auth/server-reviewer";
import { enforceRateLimit } from "@/lib/security/rate-limit";
import { callN8nWebhook, resolveN8nWebhookUrl } from "@/lib/n8n/client";
import { addIngestedPlaybookChunks } from "@/lib/data/studio-repository";
import { getSupabaseAdminClient, isSupabaseServerConfigured } from "@/lib/supabase/server";
import type { ExecutionTraceStep } from "@/lib/trace/types";

export const maxDuration = 60;

export async function POST(req: Request) {
  const limited = enforceRateLimit(req, "playbook-ingest", 15, 60_000);
  if (limited) return limited;
  const auth = await requireAuthorizedUser(["admin", "reviewer"]);
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const steps: ExecutionTraceStep[] = [];
  const t0 = Date.now();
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
        { status: 400 },
      );
    }

    if (bytes.byteLength > 10 * 1024 * 1024) {
      return NextResponse.json(
        { error: "File exceeds 10 MB limit" },
        { status: 400 },
      );
    }

    steps.push({
      id: "validate-pdf",
      title: "Verify %PDF- signature and 10 MB size limit",
      layer: "Portal",
      status: "done",
      durationMs: Math.max(1, Date.now() - t0),
      evidence: {
        filename: file.name,
        bytes: bytes.byteLength,
        sponsor_id: sponsorId,
      },
    });

    const storagePath = `playbooks/${Date.now()}-${file.name.replace(/[^a-zA-Z0-9._-]/g, "_")}`;
    const storageStart = Date.now();
    const supabase = getSupabaseAdminClient();
    const supabaseConfigured = Boolean(supabase && isSupabaseServerConfigured());
    if (supabase && supabaseConfigured) {
      await supabase.storage
        .from("playbooks")
        .upload(storagePath, bytes, { contentType: "application/pdf", upsert: true });
    }

    steps.push({
      id: "stage-pdf-storage",
      title: supabaseConfigured
        ? "Upload PDF to Supabase Storage playbooks bucket"
        : "Prepare PDF payload path in local demo workspace",
      layer: "Storage",
      status: "done",
      durationMs: Math.max(1, Date.now() - storageStart),
      evidence: { storage_path: storagePath, uploadedToSupabase: supabaseConfigured },
    });

    const webhookStart = Date.now();
    const liveRes = await callN8nWebhook<{
      chunks_added?: number;
      steps?: ExecutionTraceStep[];
    }>(resolveN8nWebhookUrl("playbook-ingest"), {
      event_type: "playbook_ingest",
      storage_path: storagePath,
      filename: file.name,
      sponsor_id: sponsorId,
    });

    if (liveRes.ok && liveRes.data) {
      const liveSteps: ExecutionTraceStep[] =
        Array.isArray(liveRes.data.steps) && liveRes.data.steps.length > 0
          ? liveRes.data.steps
          : [
              ...steps,
              {
                id: "n8n-ingest-webhook",
                title: "Chunk and embed PDF via n8n Playbook Ingestion workflow",
                layer: "n8n workflow",
                status: "done",
                durationMs: Math.max(1, Date.now() - webhookStart),
                evidence: {
                  chunks_added: liveRes.data.chunks_added ?? 0,
                  storage_path: storagePath,
                },
              },
            ];
      return NextResponse.json({
        mode: "live",
        storage_path: storagePath,
        chunks_added: liveRes.data.chunks_added ?? 0,
        steps: liveSteps,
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

    const chunkStart = Date.now();
    const created = await addIngestedPlaybookChunks(simulatedChunks, file.name);
    steps.push({
      id: "index-rule-chunks",
      title: "Index rule chunks for playbook retrieval",
      layer: "Database",
      status: "done",
      durationMs: Math.max(1, Date.now() - chunkStart),
      evidence: {
        chunks_added: created.length,
        chunkIds: created.map((c) => c.id),
      },
    });

    return NextResponse.json({
      mode: "fallback",
      fallbackReason: liveRes.error,
      storage_path: storagePath,
      chunks_added: created.length,
      chunks: created,
      steps,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Playbook ingestion failed" },
      { status: 500 },
    );
  }
}
