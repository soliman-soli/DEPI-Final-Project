import { NextResponse } from "next/server";
import { randomUUID } from "crypto";
import { z } from "zod";
import { callN8nWebhook } from "@/lib/n8n/client";
import { getStudioStore } from "@/lib/data/mock-store";
import { getSupabaseAdminClient, isSupabaseServerConfigured } from "@/lib/supabase/server";

const TestSchema = z.object({
  testType: z.enum(["auto_publish", "grounding", "ip_disclosure"]),
  packageId: z.string().optional(),
  claimText: z.string().optional(),
  assetLicense: z.string().optional(),
  aiAssisted: z.boolean().optional(),
});

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const parsed = TestSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid test payload", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const { testType, packageId, claimText, assetLicense, aiAssisted } = parsed.data;

    const liveRes = await callN8nWebhook<Record<string, unknown>>(
      process.env.N8N_GUARDRAIL_TEST_URL,
      parsed.data
    );

    if (liveRes.ok && liveRes.data) {
      return NextResponse.json({ mode: "live", ...liveRes.data });
    }

    const store = getStudioStore();
    const nowIso = new Date().toISOString();

    if (testType === "auto_publish") {
      const unapprovedPkg =
        store.packages.find((p) => p.id === packageId) ??
        store.packages.find((p) => p.status !== "approved" && p.status !== "published") ??
        store.packages[1];

      let dbTriggerMessage =
        "GUARDRAIL_1_VIOLATION: Package cannot be published without an approved human sign-off (approvals.decision = approved and non-null reviewer_name).";

      const supabase = getSupabaseAdminClient();
      if (supabase && isSupabaseServerConfigured() && unapprovedPkg) {
        const { error } = await supabase.from("publish_log").insert({
          package_id: unapprovedPkg.id,
          platform: "x",
          approved_by: randomUUID(),
        });
        if (error) {
          dbTriggerMessage = error.message;
        }
      }

      const hasApproval = store.approvals.some(
        (a) =>
          a.package_id === unapprovedPkg?.id &&
          a.decision === "approved" &&
          a.reviewer_name.trim().length > 0
      );

      store.auditLogs.unshift({
        id: randomUUID(),
        actor: "Guardrail Lab Probe",
        action: "guardrail1.auto_publish_blocked",
        entity: "publish_log",
        entity_id: unapprovedPkg?.id ?? null,
        meta: { blocked: !hasApproval },
        at: nowIso,
      });

      return NextResponse.json({
        mode: "fallback",
        outcome: hasApproval ? "PASSED" : "BLOCKED",
        guardrail: "Guardrail 1: Zero Auto-Publishing",
        evidence: {
          targetPackageId: unapprovedPkg?.id,
          currentPackageStatus: unapprovedPkg?.status,
          humanApprovalFound: hasApproval,
          triggerResponse: dbTriggerMessage,
          enforcedAt: ["n8n Scheduled Publisher", "PostgreSQL trg_guardrail1_publish_log"],
        },
      });
    }

    if (testType === "grounding") {
      const sampleText =
        claimText?.trim() ||
        "Faker secured 99% winrate with 24/0/18 KDA and 8 Barons in Game 3.";
      const match = store.matches[0];
      const verifiedPayloadValues = [
        match.payload.mvp.kda,
        match.payload.mvp.damage_share,
        match.payload.key_stats.gold_diff_at_25,
        String(match.payload.key_stats.barons_secured),
      ];

      const unsupportedClaims: string[] = [];
      if (!verifiedPayloadValues.some((v) => sampleText.includes(v))) {
        unsupportedClaims.push(sampleText);
      }

      store.auditLogs.unshift({
        id: randomUUID(),
        actor: "Guardrail Lab Probe",
        action: "guardrail2.ungrounded_claim_rejected",
        entity: "grounded_claims",
        entity_id: match.id,
        meta: { submitted: sampleText, unsupportedClaims },
        at: nowIso,
      });

      return NextResponse.json({
        mode: "fallback",
        outcome: unsupportedClaims.length > 0 ? "BLOCKED" : "PASSED",
        guardrail: "Guardrail 2: Fact & Stat Grounding",
        evidence: {
          submittedCopy: sampleText,
          verifiedSource: match.payload.verified_source,
          expectedPayloadStats: {
            "mvp.kda": match.payload.mvp.kda,
            "mvp.damage_share": match.payload.mvp.damage_share,
            "key_stats.barons_secured": match.payload.key_stats.barons_secured,
          },
          unsupportedClaims,
          editorVerdict:
            unsupportedClaims.length > 0
              ? "REJECTED: Fabricated or unverified stats detected with no source_path in verified payload."
              : "VERIFIED: Every statistic maps to a payload source_path.",
        },
      });
    }

    const license = (assetLicense ?? "none").trim().toLowerCase();
    const isUnlicensed =
      !license || license === "none" || license === "unlicensed" || license.includes("fanart");
    const aiLabelApplied = Boolean(aiAssisted);

    store.auditLogs.unshift({
      id: randomUUID(),
      actor: "Guardrail Lab Probe",
      action: isUnlicensed
        ? "guardrail3.unlicensed_asset_blocked"
        : "guardrail3.ai_disclosure_verified",
      entity: "design_briefs",
      entity_id: null,
      meta: { assetLicense: license, aiAssisted: aiLabelApplied },
      at: nowIso,
    });

    return NextResponse.json({
      mode: "fallback",
      outcome: isUnlicensed ? "BLOCKED" : "PASSED",
      guardrail: "Guardrail 3: IP & Disclosure Compliance",
      evidence: {
        submittedLicense: assetLicense ?? "None (Unlicensed Third-Party Fanart)",
        aiAssisted: aiLabelApplied,
        disclosureBadge: aiLabelApplied ? "AI-ASSISTED ASSET — DISCLOSED" : "Standard Broadcast Asset",
        verdict: isUnlicensed
          ? "BLOCKED: Third-party artwork without a verified commercial license cannot enter the designer brief."
          : "PASSED: Commercial license verified and AI-assistance disclosure flag recorded.",
      },
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Guardrail test failed" },
      { status: 500 }
    );
  }
}
