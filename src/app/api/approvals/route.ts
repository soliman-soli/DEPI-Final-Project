import { NextResponse } from "next/server";
import { z } from "zod";
import { randomUUID } from "crypto";
import {
  listAllPackagesHydrated,
  recordApprovalDecision,
} from "@/lib/data/studio-repository";
import { getStudioStore } from "@/lib/data/mock-store";
import {
  getSupabaseAdminClient,
  isSupabaseServerConfigured,
} from "@/lib/supabase/server";
import type { PackageStatus } from "@/lib/supabase/types";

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
      { status: 500 }
    );
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const parsed = ApprovalInputSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: parsed.error.issues[0]?.message ?? "Invalid approval request",
          details: parsed.error.flatten(),
        },
        { status: 400 }
      );
    }

    const result = await recordApprovalDecision({
      packageId: parsed.data.packageId,
      reviewerId: parsed.data.reviewerId ?? null,
      reviewerName: parsed.data.reviewerName,
      decision: parsed.data.decision,
      comment: parsed.data.comment,
    });

    return NextResponse.json(result);
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to record decision" },
      { status: 500 }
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
        { status: 400 }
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
      { status: 500 }
    );
  }
}
