import { NextResponse } from "next/server";
import { z } from "zod";
import {
  listAllPackagesHydrated,
  recordApprovalDecision,
} from "@/lib/data/studio-repository";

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
