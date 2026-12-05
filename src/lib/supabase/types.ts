export type PackageStatus =
  | "drafting"
  | "in_review"
  | "changes_requested"
  | "approved"
  | "rejected"
  | "published";

export type Platform = "x" | "instagram" | "linkedin";
export type VariantLanguage = "en" | "ar-eg";
export type ApprovalDecision = "approved" | "changes_requested" | "rejected";

export interface MatchPayload {
  league: string;
  format: string;
  teams: {
    home: { name: string; tag: string; score: number };
    away: { name: string; tag: string; score: number };
  };
  winner: string;
  mvp: {
    player: string;
    role: string;
    kda: string;
    damage_share: string;
  };
  key_stats: {
    game3_duration?: string;
    game2_duration?: string;
    gold_diff_at_25: string;
    barons_secured: number;
  };
  sponsor: string;
  verified_source: string;
}

export interface MatchRecord {
  id: string;
  external_id: string;
  payload: MatchPayload;
  status: string;
  created_at: string;
}

export interface SponsorRecord {
  id: string;
  name: string;
  required_tags: string[];
  required_disclaimers: string[];
  banned_brands: string[];
  tone_notes: string;
}

export interface PlaybookChunkRecord {
  id: string;
  sponsor_id: string | null;
  content: string;
  source_page: number;
  similarity?: number;
}

export interface ContentPackageRecord {
  id: string;
  match_id: string;
  status: PackageStatus;
  rewrite_rounds: number;
  created_at: string;
}

export interface PostVariantRecord {
  id: string;
  package_id: string;
  platform: Platform;
  language: VariantLanguage;
  body: string;
  char_count: number;
}

export interface ComplianceCheckRecord {
  id: string;
  package_id: string;
  passed: boolean;
  banned_found: string[];
  missing_disclaimers: string[];
  tone_score: number;
  notes: string;
}

export interface GroundedClaimRecord {
  id: string;
  package_id: string;
  claim: string;
  source_path: string;
  verified: boolean;
}

export interface DesignBriefRecord {
  id: string;
  package_id: string;
  platform: Platform;
  width: number;
  height: number;
  layout: Record<string, string>;
  copy_hierarchy: Record<string, string>;
  asset_license: string;
  ai_assisted: boolean;
}

export interface ApprovalRecord {
  id: string;
  package_id: string;
  reviewer_id: string | null;
  reviewer_name: string;
  decision: ApprovalDecision;
  comment: string;
  decided_at: string;
}

export interface PublishLogRecord {
  id: string;
  package_id: string;
  platform: Platform;
  published_at: string;
  approved_by: string;
}

export interface AuditLogRecord {
  id: string;
  actor: string;
  action: string;
  entity: string;
  entity_id: string | null;
  meta: Record<string, unknown>;
  at: string;
}

export interface HydratedPackage {
  pkg: ContentPackageRecord;
  match: MatchRecord;
  variants: PostVariantRecord[];
  compliance: ComplianceCheckRecord | null;
  claims: GroundedClaimRecord[];
  briefs: DesignBriefRecord[];
  approvals: ApprovalRecord[];
  publishLogs: PublishLogRecord[];
}

export interface WeeklyReportItem {
  id: string;
  filename: string;
  week_label: string;
  generated_at: string;
  size_kb: number;
  total_posts: number;
  sponsors_covered: string[];
  storage_path: string;
  summary_markdown: string;
}
