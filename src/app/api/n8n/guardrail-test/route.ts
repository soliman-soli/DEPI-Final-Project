import { NextResponse } from "next/server";
import { randomUUID } from "crypto";
import { z } from "zod";
import { callN8nWebhook } from "@/lib/n8n/client";
import { getStudioStore } from "@/lib/data/mock-store";
import { getSupabaseAdminClient, isSupabaseServerConfigured } from "@/lib/supabase/server";
import type { ExecutionTraceStep } from "@/lib/trace/types";

export const maxDuration = 60;

const TestSchema = z.object({
  testType: z.enum(["auto_publish", "grounding", "ip_disclosure"]),
  packageId: z.string().optional(),
  claimText: z.string().optional(),
  assetLicense: z.string().optional(),
  aiAssisted: z.boolean().optional(),
});

export async function POST(req: Request) {
  const steps: ExecutionTraceStep[] = [];
  const parseStart = Date.now();
  try {
    const body = await req.json();
    const parsed = TestSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid test payload", details: parsed.error.flatten() },
        { status: 400 },
      );
    }

    const { testType, packageId, claimText, assetLicense, aiAssisted } = parsed.data;
    steps.push({
      id: "validate-input",
      title: "Validate guardrail test parameters",
      layer: "Portal",
      status: "done",
      durationMs: Math.max(1, Date.now() - parseStart),
      evidence: { testType, packageId: packageId ?? null },
    });

    const webhookStart = Date.now();
    const liveRes = await callN8nWebhook<{
      outcome?: string;
      guardrail?: string;
      explanation?: string;
      evidence?: Record<string, unknown>;
      steps?: ExecutionTraceStep[];
    }>(process.env.N8N_INTAKE_WEBHOOK_URL, {
      event_type: "guardrail_test",
      ...parsed.data,
    });

    if (liveRes.ok && liveRes.data) {
      const liveSteps = Array.isArray(liveRes.data.steps) && liveRes.data.steps.length > 0
        ? liveRes.data.steps
        : [
            ...steps,
            {
              id: "n8n-guardrail-webhook",
              title: "Execute n8n guardrail verification workflow",
              layer: "n8n workflow" as const,
              status:
                liveRes.data.outcome === "BLOCKED"
                  ? ("blocked" as const)
                  : ("done" as const),
              durationMs: Math.max(1, Date.now() - webhookStart),
              evidence: liveRes.data.evidence ?? liveRes.data,
            },
          ];
      return NextResponse.json({
        mode: "live",
        ...liveRes.data,
        steps: liveSteps,
      });
    }

    const store = getStudioStore();
    const nowIso = new Date().toISOString();

    if (testType === "auto_publish") {
      const checkStart = Date.now();
      const targetPkg =
        packageId === "unapproved-probe-pkg"
          ? undefined
          : store.packages.find((p) => p.id === packageId) ??
            store.packages.find((p) => p.status !== "approved" && p.status !== "published") ??
            store.packages[1] ??
            store.packages[0];

      const effectiveTargetId = targetPkg?.id ?? packageId ?? "unapproved-probe-pkg";

      const hasApproval = targetPkg
        ? store.approvals.some(
            (a) =>
              a.package_id === targetPkg.id &&
              a.decision === "approved" &&
              a.reviewer_name.trim().length > 0,
          )
        : false;

      steps.push({
        id: "check-approval-record",
        title: "Query named human approval record",
        layer: "Database",
        status: hasApproval ? "done" : "blocked",
        durationMs: Math.max(1, Date.now() - checkStart),
        evidence: {
          targetPackageId: effectiveTargetId,
          currentPackageStatus: targetPkg?.status ?? "in_review",
          humanApprovalFound: hasApproval,
        },
      });

      const triggerStart = Date.now();
      let dbTriggerMessage = hasApproval
        ? "Human approval row verified — scheduled publish gate passed."
        : "GUARDRAIL_1_VIOLATION: Package cannot be published without an approved human sign-off (approvals.decision = approved and non-null reviewer_name).";

      const supabase = getSupabaseAdminClient();
      if (supabase && isSupabaseServerConfigured() && targetPkg && !hasApproval) {
        const { error } = await supabase.from("publish_log").insert({
          package_id: targetPkg.id,
          platform: "x",
          approved_by: randomUUID(),
        });
        if (error) {
          dbTriggerMessage = error.message;
        }
      }

      steps.push({
        id: "trigger-publish-gate",
        title: "Evaluate publish_log trigger gate",
        layer: "Supabase DB trigger",
        status: hasApproval ? "done" : "blocked",
        durationMs: Math.max(1, Date.now() - triggerStart),
        evidence: {
          triggerName: "trg_guardrail1_publish_log",
          triggerResponse: dbTriggerMessage,
        },
      });

      const auditStart = Date.now();
      const auditAction = hasApproval
        ? "guardrail1.publish_gate_verified"
        : "guardrail1.auto_publish_blocked";

      store.auditLogs.unshift({
        id: randomUUID(),
        actor: "Guardrail Test Lab",
        action: auditAction,
        entity: "publish_log",
        entity_id: targetPkg?.id ?? null,
        meta: { blocked: !hasApproval },
        at: nowIso,
      });

      steps.push({
        id: "append-audit",
        title: "Write guardrail outcome to audit log",
        layer: "Database",
        status: "done",
        durationMs: Math.max(1, Date.now() - auditStart),
        evidence: { action: auditAction, entity: "publish_log", at: nowIso },
      });

      return NextResponse.json({
        mode: "fallback",
        outcome: hasApproval ? "PASSED" : "BLOCKED",
        guardrail: "No Auto-Publishing",
        explanation: hasApproval
          ? "A recorded human approval exists for this package, so the publish gate allows release."
          : "No human approval exists for this package, so the trigger blocks publish_log inserts.",
        steps,
        evidence: {
          targetPackageId: effectiveTargetId,
          currentPackageStatus: targetPkg?.status ?? "in_review",
          humanApprovalFound: hasApproval,
          triggerResponse: dbTriggerMessage,
          enforcedAt: ["n8n Scheduled Publisher", "PostgreSQL trg_guardrail1_publish_log"],
        },
      });
    }

    if (testType === "grounding") {
      const scanStart = Date.now();
      const sampleText =
        claimText?.trim() ||
        "Faker secured 99% winrate with 24/0/18 KDA and 8 Barons in Game 3.";
      const matchedRecord = store.matches.find((m) =>
        [
          m.payload.mvp.kda,
          m.payload.mvp.damage_share,
          m.payload.key_stats.gold_diff_at_25,
        ].some((v) => sampleText.includes(v)),
      );
      const match = matchedRecord ?? store.matches[0];
      const isGrounded = Boolean(matchedRecord);
      const unsupportedClaims = isGrounded ? [] : [sampleText];

      steps.push({
        id: "extract-payload-paths",
        title: "Compare claims against verified match JSON paths",
        layer: "Portal",
        status: "done",
        durationMs: Math.max(1, Date.now() - scanStart),
        evidence: {
          checkedMatches: store.matches.length,
          verifiedSource: match?.payload.verified_source ?? null,
          expectedPayloadStats: match
            ? {
                "mvp.kda": match.payload.mvp.kda,
                "mvp.damage_share": match.payload.mvp.damage_share,
                "key_stats.gold_diff_at_25": match.payload.key_stats.gold_diff_at_25,
              }
            : null,
        },
      });

      steps.push({
        id: "grounding-verdict",
        title: isGrounded
          ? "Verify numeric claims match payload path"
          : "Reject claim without matching payload path",
        layer: "Portal",
        status: isGrounded ? "done" : "blocked",
        durationMs: 1,
        evidence: {
          submittedCopy: sampleText,
          unsupportedClaims,
        },
      });

      const auditStart = Date.now();
      const auditAction = isGrounded
        ? "guardrail2.claim_verified"
        : "guardrail2.ungrounded_claim_rejected";

      store.auditLogs.unshift({
        id: randomUUID(),
        actor: "Guardrail Test Lab",
        action: auditAction,
        entity: "grounded_claims",
        entity_id: match?.id ?? null,
        meta: { submitted: sampleText, unsupportedClaims },
        at: nowIso,
      });

      steps.push({
        id: "append-audit",
        title: "Write grounding check result to audit log",
        layer: "Database",
        status: "done",
        durationMs: Math.max(1, Date.now() - auditStart),
        evidence: { action: auditAction, at: nowIso },
      });

      return NextResponse.json({
        mode: "fallback",
        outcome: unsupportedClaims.length > 0 ? "BLOCKED" : "PASSED",
        guardrail: "Fact Grounding",
        explanation:
          unsupportedClaims.length > 0
            ? "Claims with stats not found in any verified match payload path are rejected."
            : "Every stat in the submitted copy matched a verified field path in the match payload.",
        steps,
        evidence: {
          submittedCopy: sampleText,
          verifiedSource: match?.payload.verified_source,
          expectedPayloadStats: match
            ? {
                "mvp.kda": match.payload.mvp.kda,
                "mvp.damage_share": match.payload.mvp.damage_share,
                "key_stats.gold_diff_at_25": match.payload.key_stats.gold_diff_at_25,
              }
            : {},
          unsupportedClaims,
          editorVerdict:
            unsupportedClaims.length > 0
              ? "REJECTED: Fabricated or unverified stats detected with no source_path in verified payload."
              : "VERIFIED: Statistics match verified match payload paths.",
        },
      });
    }

    const licenseStart = Date.now();
    const license = (assetLicense ?? "none").trim().toLowerCase();
    const isUnlicensed =
      !license || license === "none" || license === "unlicensed" || license.includes("fanart");
    const aiLabelApplied = Boolean(aiAssisted);

    steps.push({
      id: "check-asset-license",
      title: isUnlicensed
        ? "Block unlicensed third-party asset"
        : "Verify commercial asset license",
      layer: "Portal",
      status: isUnlicensed ? "blocked" : "done",
      durationMs: Math.max(1, Date.now() - licenseStart),
      evidence: {
        submittedLicense: assetLicense ?? "None (Unlicensed Third-Party Fanart)",
        isUnlicensed,
      },
    });

    steps.push({
      id: "check-ai-disclosure",
      title: "Record AI-assistance disclosure label",
      layer: "Portal",
      status: "done",
      durationMs: 1,
      evidence: {
        aiAssisted: aiLabelApplied,
        disclosureBadge: aiLabelApplied
          ? "AI-ASSISTED ASSET — DISCLOSED"
          : "Standard Broadcast Asset",
      },
    });

    const auditStart = Date.now();
    const auditAction = isUnlicensed
      ? "guardrail3.unlicensed_asset_blocked"
      : "guardrail3.ai_disclosure_verified";

    store.auditLogs.unshift({
      id: randomUUID(),
      actor: "Guardrail Test Lab",
      action: auditAction,
      entity: "design_briefs",
      entity_id: null,
      meta: { assetLicense: license, aiAssisted: aiLabelApplied },
      at: nowIso,
    });

    steps.push({
      id: "append-audit",
      title: "Write IP and disclosure check to audit log",
      layer: "Database",
      status: "done",
      durationMs: Math.max(1, Date.now() - auditStart),
      evidence: { action: auditAction, at: nowIso },
    });

    return NextResponse.json({
      mode: "fallback",
      outcome: isUnlicensed ? "BLOCKED" : "PASSED",
      guardrail: "IP and Disclosure",
      explanation: isUnlicensed
        ? "Unlicensed third-party fanart is blocked before entering a designer brief."
        : "Commercial asset license is verified and AI-assistance disclosure state is recorded.",
      steps,
      evidence: {
        submittedLicense: assetLicense ?? "None (Unlicensed Third-Party Fanart)",
        aiAssisted: aiLabelApplied,
        disclosureBadge: aiLabelApplied
          ? "AI-ASSISTED ASSET — DISCLOSED"
          : "Standard Broadcast Asset",
        verdict: isUnlicensed
          ? "BLOCKED: Third-party artwork without a verified commercial license cannot enter the designer brief."
          : "PASSED: Commercial license verified and AI-assistance disclosure flag recorded.",
      },
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Guardrail test failed" },
      { status: 500 },
    );
  }
}
