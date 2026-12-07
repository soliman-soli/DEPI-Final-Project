import { NextResponse } from "next/server";
import { z } from "zod";
import { randomUUID } from "crypto";
import {
  getPackageDetail,
  listAllPackagesHydrated,
  recordApprovalDecision,
} from "@/lib/data/studio-repository";
import { getStudioStore } from "@/lib/data/mock-store";
import { callN8nWebhook, isN8nUrlConfigured } from "@/lib/n8n/client";
import { buildSlackUpdateEvent } from "@/lib/outbox/helpers";
import { insertOutboxEvent } from "@/lib/outbox/repository";
import {
  getSupabaseAdminClient,
  isSupabaseServerConfigured,
} from "@/lib/supabase/server";
import type { PackageStatus } from "@/lib/supabase/types";
import type { ExecutionTraceStep } from "@/lib/trace/types";

const ApprovalInputSchema = z
  .object({
    packageId: z.string().min(1),
    reviewerId: z.string().nullable().optional(),
    reviewerName: z.string().trim().min(2, "Signed-in reviewer name is required"),
    decision: z.enum(["approved", "changes_requested", "rejected"]),
    comment: z.string().trim().optional().default(""),
  })
  .superRefine((val, ctx) => {
    if (
      (val.decision === "changes_requested" || val.decision === "rejected") &&
      val.comment.trim().length < 3
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Comment or reason is required for Request Changes and Reject",
        path: ["comment"],
      });
    }
  });

export async function GET() {
  try {
    const data = await listAllPackagesHydrated();
    return NextResponse.json(data);
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to load approvals queue" },
      { status: 500 },
    );
  }
}

export async function POST(req: Request) {
  const steps: ExecutionTraceStep[] = [];
  const t0 = Date.now();
  try {
    const body = await req.json();
    const parsed = ApprovalInputSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: parsed.error.issues[0]?.message ?? "Invalid approval request",
          details: parsed.error.flatten(),
        },
        { status: 400 },
      );
    }

    const current = await getPackageDetail(parsed.data.packageId);
    if (
      current.data &&
      (current.data.pkg.status === "approved" ||
        current.data.pkg.status === "published" ||
        current.data.pkg.status === "rejected")
    ) {
      const prior = current.data.approvals[0];
      const by = prior ? ` by ${prior.reviewer_name}` : "";
      return NextResponse.json(
        { error: `Package already decided (${current.data.pkg.status}${by})` },
        { status: 409 },
      );
    }

    steps.push({
      id: "validate-decision",
      title: "Validate named reviewer identity and decision payload",
      layer: "Portal",
      status: "done",
      durationMs: Math.max(1, Date.now() - t0),
      evidence: {
        packageId: parsed.data.packageId,
        reviewerName: parsed.data.reviewerName,
        decision: parsed.data.decision,
      },
    });

    const dbStart = Date.now();
    const result = await recordApprovalDecision({
      packageId: parsed.data.packageId,
      reviewerId: parsed.data.reviewerId ?? null,
      reviewerName: parsed.data.reviewerName,
      decision: parsed.data.decision,
      comment: parsed.data.comment,
    });
    const dbMs = Math.max(1, Date.now() - dbStart);

    const isLive = isSupabaseServerConfigured() && result.source === "supabase";

    if (parsed.data.decision === "changes_requested") {
      const reviseUrl =
        process.env.N8N_REVISE_WEBHOOK_URL || process.env.N8N_INTAKE_WEBHOOK_URL;
      if (isN8nUrlConfigured(reviseUrl)) {
        void callN8nWebhook(
          reviseUrl,
          {
            event_type: "match_revise",
            package_id: parsed.data.packageId,
            reviewer_name: parsed.data.reviewerName,
            comment: parsed.data.comment,
          },
          5000,
        );
      }
    }

    const slackUpd = buildSlackUpdateEvent({
      packageId: parsed.data.packageId,
      decision: parsed.data.decision,
      reviewerName: parsed.data.reviewerName,
      comment: parsed.data.comment,
      channel: "#media-desk",
      via: "portal",
      simulated: !isLive,
    });
    const outboxRes = await insertOutboxEvent({
      id: slackUpd.id,
      type: slackUpd.type,
      channel: slackUpd.channel,
      thread_id: slackUpd.thread_id,
      package_id: slackUpd.package_id,
      payload: slackUpd.payload,
      simulated: slackUpd.simulated,
      created_at: slackUpd.created_at,
    });

    steps.push({
      id: "record-approval",
      title: `Record ${parsed.data.decision.replace("_", " ")} sign-off`,
      layer: "Database",
      status: "done",
      durationMs: dbMs,
      evidence: {
        approvalId: result.approval.id,
        reviewer: result.approval.reviewer_name,
        decision: result.approval.decision,
        decidedAt: result.approval.decided_at,
      },
    });

    steps.push({
      id: "update-package-gate",
      title:
        parsed.data.decision === "approved"
          ? "Unlock publish gate trigger for human-approved package"
          : `Set package status to ${result.packageStatus}`,
      layer: isLive ? "Supabase DB trigger" : "Portal",
      status: parsed.data.decision === "rejected" ? "blocked" : "done",
      durationMs: 1,
      evidence: {
        packageId: parsed.data.packageId,
        newStatus: result.packageStatus,
      },
    });

    steps.push({
      id: "append-audit-log",
      title: "Append decision to immutable audit log",
      layer: "Database",
      status: "done",
      durationMs: 1,
      evidence: {
        actor: parsed.data.reviewerName,
        action: `approval.${parsed.data.decision}`,
        entity: "approvals",
      },
    });

    return NextResponse.json({
      ...result,
      outboxEvent: outboxRes.event,
      mode: isLive ? "live" : "fallback",
      steps,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to record decision" },
      { status: 500 },
    );
  }
}

export async function DELETE(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const id = searchParams.get("id");
    const packageId = searchParams.get("packageId");
    const previousStatus = (searchParams.get("previousStatus") ?? "in_review") as PackageStatus;

    if (!id || !packageId) {
      return NextResponse.json(
        { error: "Approval id and packageId are required" },
        { status: 400 },
      );
    }

    const supabase = getSupabaseAdminClient();
    if (supabase && isSupabaseServerConfigured()) {
      await supabase.from("approvals").delete().eq("id", id);
      await supabase
        .from("content_packages")
        .update({ status: previousStatus })
        .eq("id", packageId);
      await supabase.from("audit_log").insert({
        actor: "Reviewer Undo",
        action: "approval.reverted",
        entity: "content_packages",
        entity_id: packageId,
        meta: { restored_status: previousStatus },
      });
      return NextResponse.json({ ok: true, mode: "supabase" });
    }

    const store = getStudioStore();
    store.approvals = store.approvals.filter((a) => a.id !== id);
    const pkg = store.packages.find((p) => p.id === packageId);
    if (pkg) {
      pkg.status = previousStatus;
    }
    store.auditLogs.unshift({
      id: randomUUID(),
      actor: "Reviewer Undo",
      action: "approval.reverted",
      entity: "content_packages",
      entity_id: packageId,
      meta: { restored_status: previousStatus },
      at: new Date().toISOString(),
    });

    return NextResponse.json({ ok: true, mode: "demo" });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to undo decision" },
      { status: 500 },
    );
  }
}
