import { NextResponse } from "next/server";
import { requireAuthorizedUser } from "@/lib/auth/server-reviewer";
import { enforceRateLimit } from "@/lib/security/rate-limit";
import { z } from "zod";
import { randomUUID } from "crypto";
import {
  ApprovalActionError,
  getPackageDetail,
  listAllPackagesHydrated,
  recordApprovalDecision,
} from "@/lib/data/studio-repository";
import { getStudioStore } from "@/lib/data/mock-store";
import { callN8nWebhook, resolveN8nWebhookUrl } from "@/lib/n8n/client";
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
    reviewerName: z.string().trim().min(2).optional(),
    decision: z.enum(["approved", "changes_requested", "rejected"]),
    comment: z.string().trim().optional().default(""),
    expectedVersion: z.number().int().positive().nullable().optional(),
    adminOverride: z.boolean().optional().default(false),
    overrideReason: z.string().trim().optional().nullable(),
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

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const matchFilter = searchParams.get("match") ?? undefined;
    const data = await listAllPackagesHydrated(matchFilter);
    return NextResponse.json(data);
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to load approvals queue" },
      { status: 500 },
    );
  }
}

export async function POST(req: Request) {
  const limited = enforceRateLimit(req, "approvals-post", 40, 60_000);
  if (limited) return limited;
  const steps: ExecutionTraceStep[] = [];
  const t0 = Date.now();
  try {
    const auth = await requireAuthorizedUser(["admin", "reviewer"]);
    if (!auth.ok) {
      return NextResponse.json({ error: auth.error }, { status: auth.status });
    }

    const body = await req.json().catch(() => null);
    if (!body || typeof body !== "object" || Array.isArray(body)) {
      return NextResponse.json(
        { error: "Invalid approval request" },
        { status: 400 },
      );
    }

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

    // Never trust client-sent reviewer identity when Supabase is configured; derive from verified session
    const reviewerId =
      auth.user.mode === "supabase" ? auth.user.id : (parsed.data.reviewerId ?? auth.user.id);
    const reviewerName =
      auth.user.mode === "supabase"
        ? auth.user.name
        : (parsed.data.reviewerName || auth.user.name);
    const reviewerRole = auth.user.role;

    const current = await getPackageDetail(parsed.data.packageId);
    if (!current.data) {
      return NextResponse.json({ error: "Package not found" }, { status: 404 });
    }

    const pkg = current.data.pkg;
    if (
      pkg.status === "approved" ||
      pkg.status === "published" ||
      pkg.status === "rejected"
    ) {
      const prior = current.data.approvals[0];
      const by = prior ? ` by ${prior.reviewer_name}` : "";
      return NextResponse.json(
        { error: `Package already decided (${pkg.status}${by})` },
        { status: 409 },
      );
    }

    if (
      parsed.data.decision === "changes_requested" &&
      (pkg.rewrite_rounds ?? 0) >= 2
    ) {
      return NextResponse.json(
        {
          error:
            "Maximum 2 automated rewrite rounds reached for this moment. Edit copy manually, reject, or escalate.",
        },
        { status: 409 },
      );
    }

    steps.push({
      id: "validate-decision",
      title: "Validate verified reviewer identity and transition rules",
      layer: "Portal",
      status: "done",
      durationMs: Math.max(1, Date.now() - t0),
      evidence: {
        packageId: parsed.data.packageId,
        reviewerName,
        reviewerRole,
        decision: parsed.data.decision,
        expectedVersion: parsed.data.expectedVersion ?? null,
      },
    });

    const dbStart = Date.now();
    const result = await recordApprovalDecision({
      packageId: parsed.data.packageId,
      reviewerId,
      reviewerName,
      reviewerRole,
      decision: parsed.data.decision,
      comment: parsed.data.comment,
      expectedVersion: parsed.data.expectedVersion ?? null,
      adminOverride: parsed.data.adminOverride,
      overrideReason: parsed.data.overrideReason ?? null,
    });
    const dbMs = Math.max(1, Date.now() - dbStart);

    const isLive = isSupabaseServerConfigured() && result.source === "supabase";

    let reviseDispatched = false;
    if (parsed.data.decision === "changes_requested") {
      const reviseUrl = resolveN8nWebhookUrl("moment-revise");
      const supabase = getSupabaseAdminClient();
      let runId: string | null = null;
      if (supabase && isSupabaseServerConfigured()) {
        const { data: runRow } = await supabase
          .from("pipeline_runs")
          .insert({
            match_id: current.data.match.id,
            external_id: current.data.match.external_id,
            workflow: "moment_revise",
            status: "running",
            current_step: "dispatching_moment_revise",
          })
          .select("id")
          .maybeSingle();
        runId = (runRow as { id?: string } | null)?.id ?? null;
      }

      if (reviseUrl) {
        reviseDispatched = true;
        void callN8nWebhook(
          reviseUrl,
          {
            event_type: "moment_revise",
            run_id: runId,
            package_id: parsed.data.packageId,
            match_id: current.data.match.id,
            external_id: current.data.match.external_id,
            rewrite_round: (pkg.rewrite_rounds ?? 0) + 1,
            comment: parsed.data.comment,
            reviewer_name: reviewerName,
          },
          5000,
        ).then(async (res) => {
          if (!res.ok && supabase && runId) {
            await supabase
              .from("pipeline_runs")
              .update({
                status: "failed",
                current_step: "moment_revise_failed",
                error: res.error ?? "Failed to dispatch moment-revise webhook",
                finished_at: new Date().toISOString(),
              })
              .eq("id", runId);
          }
        });
      }
    }

    steps.push({
      id: "record-approval",
      title: `Atomically record ${parsed.data.decision.replace("_", " ")} sign-off`,
      layer: "Database",
      status: "done",
      durationMs: dbMs,
      evidence: {
        approvalId: result.approval.id,
        reviewer: result.approval.reviewer_name,
        decision: result.approval.decision,
        previousStatus: result.previousStatus,
        newStatus: result.packageStatus,
        version: result.version,
        decidedAt: result.approval.decided_at,
      },
    });

    steps.push({
      id: "update-package-gate",
      title:
        parsed.data.decision === "approved"
          ? "Unlock publish gate trigger for human-approved package"
          : `Transition status ${result.previousStatus} → ${result.packageStatus}`,
      layer: isLive ? "Supabase DB trigger" : "Portal",
      status: parsed.data.decision === "rejected" ? "blocked" : "done",
      durationMs: 1,
      evidence: {
        packageId: parsed.data.packageId,
        newStatus: result.packageStatus,
        reviseDispatched,
      },
    });

    steps.push({
      id: "append-audit-log",
      title: "Append transition to immutable audit log",
      layer: "Database",
      status: "done",
      durationMs: 1,
      evidence: {
        actor: reviewerName,
        action: `approval.${parsed.data.decision}`,
        previous_status: result.previousStatus,
        new_status: result.packageStatus,
      },
    });

    return NextResponse.json({
      ...result,
      mode: isLive ? "live" : "fallback",
      steps,
    });
  } catch (err) {
    if (err instanceof ApprovalActionError) {
      return NextResponse.json(
        { error: err.message, code: err.code },
        { status: err.statusCode },
      );
    }
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to record decision" },
      { status: 500 },
    );
  }
}

export async function DELETE(req: Request) {
  try {
    const auth = await requireAuthorizedUser(["admin", "reviewer"]);
    if (!auth.ok) {
      return NextResponse.json({ error: auth.error }, { status: auth.status });
    }
    const reviewer = auth.user;

    const { searchParams } = new URL(req.url);
    const id = searchParams.get("id");
    const packageId = searchParams.get("packageId");
    const previousStatus = searchParams.get("previousStatus") ?? "in_review";

    if (!id || !packageId) {
      return NextResponse.json(
        { error: "Approval id and packageId are required" },
        { status: 400 },
      );
    }

    if (
      previousStatus !== "in_review" &&
      previousStatus !== "pending_review" &&
      previousStatus !== "changes_requested"
    ) {
      return NextResponse.json(
        { error: "Invalid previous package status" },
        { status: 400 },
      );
    }

    const restoredStatus = previousStatus as PackageStatus;
    const supabase = getSupabaseAdminClient();

    if (supabase && isSupabaseServerConfigured()) {
      const { data: pkg, error: packageError } = await supabase
        .from("content_packages")
        .select("id,status,version")
        .eq("id", packageId)
        .maybeSingle();

      if (packageError) throw packageError;
      if (!pkg) {
        return NextResponse.json({ error: "Package not found" }, { status: 404 });
      }
      if (pkg.status !== "approved") {
        return NextResponse.json(
          { error: "Package is no longer eligible for undo" },
          { status: 409 },
        );
      }

      const { data: approval, error: approvalError } = await supabase
        .from("approvals")
        .select("id,package_id,decision,reviewer_id")
        .eq("id", id)
        .eq("package_id", packageId)
        .maybeSingle();

      if (approvalError) throw approvalError;
      if (!approval || approval.decision !== "approved") {
        return NextResponse.json(
          { error: "Matching approval not found" },
          { status: 404 },
        );
      }

      if (approval.reviewer_id !== reviewer.id && reviewer.role !== "admin") {
        return NextResponse.json(
          { error: "Only the original reviewer or an admin can undo this approval" },
          { status: 403 },
        );
      }

      const { data: updated, error: updateError } = await supabase
        .from("content_packages")
        .update({
          status: restoredStatus,
          approved_by: null,
          approved_at: null,
          version: ((pkg as { version?: number }).version ?? 1) + 1,
        })
        .eq("id", packageId)
        .eq("status", "approved")
        .select("id")
        .maybeSingle();

      if (updateError) throw updateError;
      if (!updated) {
        return NextResponse.json(
          { error: "Package status changed during undo" },
          { status: 409 },
        );
      }

      const { data: deleted, error: deleteError } = await supabase
        .from("approvals")
        .delete()
        .eq("id", id)
        .eq("package_id", packageId)
        .eq("decision", "approved")
        .select("id")
        .maybeSingle();

      if (deleteError || !deleted) {
        return NextResponse.json(
          { error: "Undo partially completed; reconciliation required", partial: true },
          { status: 500 },
        );
      }

      await supabase.from("audit_log").insert({
        actor: reviewer.name,
        action: "approval.reverted",
        entity: "content_packages",
        entity_id: packageId,
        meta: {
          approval_id: id,
          previous_status: "approved",
          new_status: restoredStatus,
          restored_status: restoredStatus,
        },
      });

      return NextResponse.json({ ok: true, mode: "supabase" });
    }

    const store = getStudioStore();
    const pkg = store.packages.find((item) => item.id === packageId);
    if (!pkg) {
      return NextResponse.json({ error: "Package not found" }, { status: 404 });
    }
    if (pkg.status !== "approved") {
      return NextResponse.json(
        { error: "Package is no longer eligible for undo" },
        { status: 409 },
      );
    }

    const approval = store.approvals.find(
      (item) =>
        item.id === id &&
        item.package_id === packageId &&
        item.decision === "approved",
    );
    if (!approval) {
      return NextResponse.json(
        { error: "Matching approval not found" },
        { status: 404 },
      );
    }

    store.approvals = store.approvals.filter(
      (item) => !(item.id === id && item.package_id === packageId),
    );
    pkg.status = restoredStatus;
    pkg.approved_by = null;
    pkg.approved_at = null;
    pkg.version = (pkg.version ?? 1) + 1;

    store.auditLogs.unshift({
      id: randomUUID(),
      actor: reviewer.name,
      action: "approval.reverted",
      entity: "content_packages",
      entity_id: packageId,
      meta: {
        approval_id: id,
        previous_status: "approved",
        new_status: restoredStatus,
        restored_status: restoredStatus,
      },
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
