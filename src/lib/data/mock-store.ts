import {
  SEED_APPROVALS,
  SEED_AUDIT_LOGS,
  SEED_BRIEFS,
  SEED_CHUNKS,
  SEED_CLAIMS,
  SEED_COMPLIANCE,
  SEED_MATCHES,
  SEED_MOMENTS,
  SEED_PACKAGES,
  SEED_PUBLISH_LOGS,
  SEED_REPORTS,
  SEED_SPONSORS,
  SEED_VARIANTS,
} from "@/lib/data/seed-data";
import type {
  ApprovalRecord,
  AuditLogRecord,
  ComplianceCheckRecord,
  ContentPackageRecord,
  DesignBriefRecord,
  GroundedClaimRecord,
  MatchRecord,
  PackageMomentRecord,
  PlaybookChunkRecord,
  PostVariantRecord,
  PublishLogRecord,
  SponsorRecord,
  WeeklyReportItem,
} from "@/lib/supabase/types";
import type { OutboxEventRecord } from "@/lib/outbox/types";

export interface StudioMemoryStore {
  matches: MatchRecord[];
  sponsors: SponsorRecord[];
  chunks: PlaybookChunkRecord[];
  packages: ContentPackageRecord[];
  moments: PackageMomentRecord[];
  variants: PostVariantRecord[];
  compliance: ComplianceCheckRecord[];
  claims: GroundedClaimRecord[];
  briefs: DesignBriefRecord[];
  approvals: ApprovalRecord[];
  publishLogs: PublishLogRecord[];
  auditLogs: AuditLogRecord[];
  reports: WeeklyReportItem[];
  outboxEvents: OutboxEventRecord[];
}

declare global {
  var __matchDayStudioStore: StudioMemoryStore | undefined;
}

export function cloneInitialStore(): StudioMemoryStore {
  return {
    matches: structuredClone(SEED_MATCHES),
    sponsors: structuredClone(SEED_SPONSORS),
    chunks: structuredClone(SEED_CHUNKS),
    packages: structuredClone(SEED_PACKAGES),
    moments: structuredClone(SEED_MOMENTS),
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
}

export function getStudioStore(): StudioMemoryStore {
  if (!globalThis.__matchDayStudioStore) {
    globalThis.__matchDayStudioStore = cloneInitialStore();
  }
  return globalThis.__matchDayStudioStore;
}
