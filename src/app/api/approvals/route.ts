import { NextResponse } from "next/server";
import { getVerifiedReviewer } from "@/lib/auth/server-reviewer";
import { z } from "zod";
import { randomUUID } from "crypto";
import {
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

    if (isSupabaseServerConfigured()) {

      const reviewer = await getVerifiedReviewer();

      if (!reviewer) {
        return NextResponse.json(
          { error: "Authenticated reviewer required" },
          { status: 401 }
        );
      }

      if (
        !body ||
        typeof body !== "object" ||
        Array.isArray(body)
      ) {
        return NextResponse.json(
          { error: "Invalid approval request" },
          { status: 400 }
        );
      }

      body.reviewerId = reviewer.id;
      body.reviewerName = reviewer.name;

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
      const reviseUrl = resolveN8nWebhookUrl("moment-revise");
      if (reviseUrl) {
        void callN8nWebhook(
          reviseUrl,
          {
            event_type: "moment_revise",
            package_id: parsed.data.packageId,
            comment: parsed.data.comment,
            reviewer_name: parsed.data.reviewerName,
          },
          5000,
        );
      }
    }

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

// SAFE APPROVAL UNDO V2

export async function DELETE(req: Request) {
  try {

    const reviewer = isSupabaseServerConfigured()
      ? await getVerifiedReviewer()
      : null;

    if (
      isSupabaseServerConfigured() &&
      !reviewer
    ) {
      return NextResponse.json(
        { error: "Authenticated reviewer required" },
        { status: 401 }
      );
    }
    const { searchParams } = new URL(req.url);

    const id = searchParams.get("id");
    const packageId = searchParams.get("packageId");

    const previousStatus =
      searchParams.get("previousStatus") ?? "in_review";

    if (!id || !packageId) {
      return NextResponse.json(
        { error: "Approval id and packageId are required" },
        { status: 400 }
      );
    }

    // Never allow undo to set a final decision status.

    if (
      previousStatus !== "in_review" &&
      previousStatus !== "changes_requested"
    ) {
      return NextResponse.json(
        { error: "Invalid previous package status" },
        { status: 400 }
      );
    }

    const restoredStatus = previousStatus as PackageStatus;

    const supabase = getSupabaseAdminClient();

    // ==========================================
    // SUPABASE MODE
    // ==========================================

    if (supabase && isSupabaseServerConfigured()) {

      const {
        data: pkg,
        error: packageError,
      } = await supabase
        .from("content_packages")
        .select("id,status")
        .eq("id", packageId)
        .maybeSingle();

      if (packageError) throw packageError;

      if (!pkg) {
        return NextResponse.json(
          { error: "Package not found" },
          { status: 404 }
        );
      }

      if (pkg.status !== "approved") {
        return NextResponse.json(
          { error: "Package is no longer eligible for undo" },
          { status: 409 }
        );
      }

      const {
        data: approval,
        error: approvalError,
      } = await supabase
        .from("approvals")
        .select("id,package_id,decision,reviewer_id")
        .eq("id", id)
        .eq("package_id", packageId)
        .maybeSingle();

      if (approvalError) throw approvalError;

      if (!approval || approval.decision !== "approved") {
        return NextResponse.json(
          { error: "Matching approval not found" },
          { status: 404 }
        );
      }

      if (
        !reviewer ||
        approval.reviewer_id !== reviewer.id
      ) {
        return NextResponse.json(
          { error: "Only the original reviewer can undo this approval" },
          { status: 403 }
        );
      }

      // Conditional update prevents reverting a package
      // that has already changed to published.

      const {
        data: updated,
        error: updateError,
      } = await supabase
        .from("content_packages")
        .update({ status: restoredStatus })
        .eq("id", packageId)
        .eq("status", "approved")
        .select("id")
        .maybeSingle();

      if (updateError) throw updateError;

      if (!updated) {
        return NextResponse.json(
          { error: "Package status changed during undo" },
          { status: 409 }
        );
      }

      const {
        data: deleted,
        error: deleteError,
      } = await supabase
        .from("approvals")
        .delete()
        .eq("id", id)
        .eq("package_id", packageId)
        .eq("decision", "approved")
        .select("id")
        .maybeSingle();

      if (deleteError || !deleted) {
        console.error(
          "Approval undo partially completed",
          { packageId, approvalId: id, deleteError }
        );

        return NextResponse.json(
          {
            error: "Undo partially completed; reconciliation required",
            partial: true,
          },
          { status: 500 }
        );
      }

      const { error: auditError } = await supabase
        .from("audit_log")
        .insert({
          actor: reviewer?.name ?? "Reviewer Undo",
          action: "approval.reverted",
          entity: "content_packages",
          entity_id: packageId,
          meta: {
            approval_id: id,
            restored_status: restoredStatus,
          },
        });

      if (auditError) {
        console.error("Undo audit write failed", auditError);

        return NextResponse.json({
          ok: true,
          mode: "supabase",
          warning: "Undo completed but audit logging failed",
        });
      }

      return NextResponse.json({
        ok: true,
        mode: "supabase",
      });
    }

    // ==========================================
    // DEMO STORE MODE
    // ==========================================

    const store = getStudioStore();

    const pkg = store.packages.find(
      (item) => item.id === packageId
    );

    if (!pkg) {
      return NextResponse.json(
        { error: "Package not found" },
        { status: 404 }
      );
    }

    if (pkg.status !== "approved") {
      return NextResponse.json(
        { error: "Package is no longer eligible for undo" },
        { status: 409 }
      );
    }

    const approval = store.approvals.find(
      (item) =>
        item.id === id &&
        item.package_id === packageId &&
        item.decision === "approved"
    );

    if (!approval) {
      return NextResponse.json(
        { error: "Matching approval not found" },
        { status: 404 }
      );
    }

    store.approvals = store.approvals.filter(
      (item) =>
        !(
          item.id === id &&
          item.package_id === packageId
        )
    );

    pkg.status = restoredStatus;

    store.auditLogs.unshift({
      id: randomUUID(),
      actor: "Reviewer Undo",
      action: "approval.reverted",
      entity: "content_packages",
      entity_id: packageId,
      meta: {
        approval_id: id,
        restored_status: restoredStatus,
      },
      at: new Date().toISOString(),
    });

    return NextResponse.json({
      ok: true,
      mode: "demo",
    });

  } catch (err) {

    console.error("Approval undo failed", err);

    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : "Failed to undo decision",
      },
      { status: 500 }
    );
  }
}
