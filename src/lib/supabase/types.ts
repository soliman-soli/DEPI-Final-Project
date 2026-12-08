export type PackageStatus =
  | "drafting"
  | "pending_review"
  | "in_review"
  | "changes_requested"
  | "needs_attention"
  | "approved"
  | "rejected"
  | "published";

export type Platform = "x" | "instagram" | "linkedin";
export type VariantLanguage = "en" | "ar-eg";
export type ApprovalDecision = "approved" | "changes_requested" | "rejected";

export interface FootballTeamEntry {
  id?: number | string;
  name: string;
  tag?: string;
  score?: number;
  logo?: string;
}

export interface FootballMatchEvent {
  id?: string | number;
  minute: number;
  extra?: number | null;
  type: string;
  detail: string;
  team: string;
  player: string;
  assist?: string | null;
}

export interface FootballMatchStatistics {
  possession?: { home: string | number; away: string | number };
  shots?: { home: number; away: number };
  shots_on_target?: { home: number; away: number };
  xg?: { home: string | number; away: string | number };
  [key: string]: { home: string | number; away: string | number } | undefined;
}

export interface FootballTopPlayer {
  name: string;
  team?: string;
  position?: string;
  rating?: string | number;
  goals?: number;
  assists?: number;
}

export interface MatchPayload {
  league: string;
  country?: string;
  season?: number | string;
  round?: string;
  format?: string;
  date?: string;
  venue?: string;
  referee?: string;
  teams: FootballTeamEntry[] | { home: FootballTeamEntry; away: FootballTeamEntry };
  score?: {
    ft?: { home: number; away: number };
    ht?: { home: number; away: number };
  };
  winner: string;
  mvp?: {
    player: string;
    role?: string;
    team?: string;
    rating?: string | number;
    goals?: number;
    assists?: number;
  };
  key_stats?: Record<string, string | number | undefined>;
  events?: FootballMatchEvent[];
  statistics?: FootballMatchStatistics;
  top_players?: FootballTopPlayer[];
  sponsor: string;
  verified_source: string;
  match_status?: string;
  is_historical?: boolean;
  fixture_id?: number | string;
}

export interface MatchRecord {
  id: string;
  external_id: string;
  payload: MatchPayload;
  status: string;
  created_at: string;
}

export interface PackageMomentRecord {
  id: string;
  package_id: string;
  match_id: string;
  kind: string;
  minute: number | null;
  title: string | null;
  importance: number | null;
  facts: Array<{ label?: string; claim?: string; source_path?: string } | string>;
  image_url: string | null;
  image_prompt: string | null;
  scheduled_for: string | null;
  moment: Record<string, unknown>;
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
  approved_by?: string | null;
  approved_at?: string | null;
  updated_at?: string;
  version?: number;
  created_at: string;
}

export interface PipelineRunRecord {
  id: string;
  match_id: string | null;
  external_id: string | null;
  workflow: string;
  status: "queued" | "running" | "succeeded" | "failed" | "needs_attention";
  current_step: string;
  moments_created: number;
  error: string | null;
  started_at: string;
  finished_at: string | null;
  updated_at: string;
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
  moment: PackageMomentRecord | null;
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
