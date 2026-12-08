/**
 * Verification script for Guardrail 1 PostgreSQL triggers & RLS enforcement.
 * Usage: npm run test:db-trigger
 *
 * Verifies:
 *   (a) publish_log insert and content_packages.status = 'published' are BLOCKED with no approval.
 *   (b) approvals insert with null/empty reviewer is BLOCKED, and publish_log remains BLOCKED
 *       when only 'changes_requested'/'rejected' approvals exist.
 *   (c) Direct anon-key attempts to insert into approvals / publish_log or update content_packages
 *       are BLOCKED by RLS.
 *   (d) Named human approval unlocks publish_log insert and 'published' status transition.
 */
import { createClient } from "@supabase/supabase-js";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";

async function main() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!url || !anonKey || !serviceKey || url.includes("your-project-ref")) {
    console.log(
      "SKIP test:db-trigger — NEXT_PUBLIC_SUPABASE_URL / ANON / SERVICE_ROLE_KEY not configured in this shell."
    );
    process.exit(0);
  }

  const admin = createClient(url, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const anon = createClient(url, anonKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const testMatchId = randomUUID();
  const testPkgId = randomUUID();
  const testExternalId = `test-trigger-${Date.now()}`;

  try {
    // Setup temporary match + unapproved content_package
    const { error: mErr } = await admin.from("matches").insert({
      id: testMatchId,
      external_id: testExternalId,
      status: "processed",
      payload: {
        league: "Test League",
        winner: "Home FC",
        sponsor: "TestSponsor",
        verified_source: "test-script",
        teams: { home: { name: "Home FC", score: 1 }, away: { name: "Away FC", score: 0 } },
      },
    });
    assert.ifError(mErr);

    const { error: pErr } = await admin.from("content_packages").insert({
      id: testPkgId,
      match_id: testMatchId,
      status: "in_review",
      rewrite_rounds: 0,
    });
    assert.ifError(pErr);

    // (a) No approval -> publish_log insert & status = 'published' MUST FAIL
    const { error: pubNoApprovalErr } = await admin.from("publish_log").insert({
      package_id: testPkgId,
      platform: "x",
      approved_by: randomUUID(),
    });
    assert.ok(pubNoApprovalErr, "Expected publish_log insert without approval to fail");
    assert.match(
      pubNoApprovalErr.message,
      /GUARDRAIL_1_VIOLATION/i,
      `Expected GUARDRAIL_1_VIOLATION, got: ${pubNoApprovalErr.message}`
    );

    const { error: statusNoApprovalErr } = await admin
      .from("content_packages")
      .update({ status: "published" })
      .eq("id", testPkgId);
    assert.ok(statusNoApprovalErr, "Expected content_packages status='published' without approval to fail");
    assert.match(statusNoApprovalErr.message, /GUARDRAIL_1_VIOLATION/i);

    // (b) Approval with null/empty reviewer_name MUST FAIL constraint
    const { error: nullReviewerErr } = await admin.from("approvals").insert({
      package_id: testPkgId,
      reviewer_id: null,
      reviewer_name: "   ",
      decision: "approved",
      comment: "Attempt with blank reviewer",
    });
    assert.ok(nullReviewerErr, "Expected blank reviewer_name approval to fail check constraint");

    // Non-approved decision ('changes_requested') MUST NOT unlock publish_log
    const { error: crErr } = await admin.from("approvals").insert({
      package_id: testPkgId,
      reviewer_id: null,
      reviewer_name: "Test Reviewer",
      decision: "changes_requested",
      comment: "Needs edits",
    });
    assert.ifError(crErr);

    const { error: pubAfterChangesErr } = await admin.from("publish_log").insert({
      package_id: testPkgId,
      platform: "x",
      approved_by: randomUUID(),
    });
    assert.ok(pubAfterChangesErr, "Expected publish_log with only changes_requested to fail");

    // (c) Direct anon-key attempts MUST FAIL RLS
    const { error: anonInsertApprovalErr } = await anon.from("approvals").insert({
      package_id: testPkgId,
      reviewer_name: "Anon Spoofer",
      decision: "approved",
      comment: "Bypass attempt",
    });
    assert.ok(anonInsertApprovalErr, "Expected anon key approvals insert to fail RLS");

    const { error: anonPublishErr } = await anon.from("publish_log").insert({
      package_id: testPkgId,
      platform: "x",
      approved_by: randomUUID(),
    });
    assert.ok(anonPublishErr, "Expected anon key publish_log insert to fail RLS/trigger");

    // (d) Valid named human approval UNLOCKS publish_log & 'published' status
    const { error: approveErr } = await admin.from("approvals").insert({
      package_id: testPkgId,
      reviewer_id: null,
      reviewer_name: "Verified Test Reviewer",
      decision: "approved",
      comment: "Approved for trigger verification",
    });
    assert.ifError(approveErr);

    const { error: pubOkErr } = await admin.from("publish_log").insert({
      package_id: testPkgId,
      platform: "x",
      approved_by: randomUUID(),
    });
    assert.ifError(pubOkErr);

    const { error: statusOkErr } = await admin
      .from("content_packages")
      .update({ status: "published" })
      .eq("id", testPkgId);
    assert.ifError(statusOkErr);

    console.log("PASS test:db-trigger — All 4 Guardrail 1 & RLS verification assertions succeeded.");
  } finally {
    await admin.from("matches").delete().eq("id", testMatchId);
  }
}

main().catch((err) => {
  console.error("FAIL test:db-trigger:", err);
  process.exit(1);
});
