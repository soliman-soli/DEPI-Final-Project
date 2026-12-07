import { NextResponse } from "next/server";
import {
  SEED_APPROVALS,
  SEED_AUDIT_LOGS,
  SEED_BRIEFS,
  SEED_CHUNKS,
  SEED_CLAIMS,
  SEED_COMPLIANCE,
  SEED_MATCHES,
  SEED_PACKAGES,
  SEED_PUBLISH_LOGS,
  SEED_REPORTS,
  SEED_SPONSORS,
  SEED_VARIANTS,
} from "@/lib/data/seed-data";

export async function POST() {
  globalThis.__matchDayStudioStore = {
    matches: structuredClone(SEED_MATCHES),
    sponsors: structuredClone(SEED_SPONSORS),
    chunks: structuredClone(SEED_CHUNKS),
    packages: structuredClone(SEED_PACKAGES),
    variants: structuredClone(SEED_VARIANTS),
    compliance: structuredClone(SEED_COMPLIANCE),
    claims: structuredClone(SEED_CLAIMS),
    briefs: structuredClone(SEED_BRIEFS),
    approvals: structuredClone(SEED_APPROVALS),
    publishLogs: structuredClone(SEED_PUBLISH_LOGS),
    auditLogs: structuredClone(SEED_AUDIT_LOGS),
    reports: structuredClone(SEED_REPORTS),
    outboxEvents: [],
  };

  return NextResponse.json({ ok: true });
}
