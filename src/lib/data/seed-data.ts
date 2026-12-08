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

export const SEED_SPONSORS: SponsorRecord[] = [
  {
    id: "11111111-1111-4111-8111-111111111101",
    name: "Vortex Energy",
    required_tags: ["#FuelTheMatch", "@VortexFootball"],
    required_disclaimers: ["Powered by Vortex Energy — Official Hydration Partner"],
    banned_brands: ["Red Bull", "Monster Energy", "Gatorade", "Powerade"],
    tone_notes:
      "Energetic, sportsmanlike football commentary. Never disparage opposing clubs or invent unverified injury/match stats.",
  },
  {
    id: "11111111-1111-4111-8111-111111111102",
    name: "HyperPulse Performance",
    required_tags: ["#HyperPulse90", "@HyperPulseFooty"],
    required_disclaimers: ["Presented by HyperPulse Performance"],
    banned_brands: ["Nike", "Adidas", "Puma", "New Balance"],
    tone_notes:
      "Data-driven tactical tone grounded strictly in verified match telemetry and official competition feeds.",
  },
];

export const SEED_CHUNKS: PlaybookChunkRecord[] = [
  {
    id: "22222222-2222-4222-8222-222222222201",
    sponsor_id: "11111111-1111-4111-8111-111111111101",
    content:
      'Section 2.1 Mandatory Tagging: Every match recap and goal moment must include #FuelTheMatch and @VortexFootball alongside "Powered by Vortex Energy — Official Hydration Partner".',
    source_page: 3,
  },
  {
    id: "22222222-2222-4222-8222-222222222202",
    sponsor_id: "11111111-1111-4111-8111-111111111101",
    content:
      "Section 4.3 Competitor Exclusion: Never mention Red Bull, Monster Energy, Gatorade, or Powerade in copy, hashtags, or visual prompts.",
    source_page: 7,
  },
  {
    id: "22222222-2222-4222-8222-222222222203",
    sponsor_id: "11111111-1111-4111-8111-111111111102",
    content:
      "Section 3.2 Bilingual Arabic Guidelines: Egyptian Arabic match captions must retain English hashtags (#HyperPulse90) and keep tactical football phrasing natural.",
    source_page: 5,
  },
  {
    id: "22222222-2222-4222-8222-222222222204",
    sponsor_id: "11111111-1111-4111-8111-111111111102",
    content:
      "Section 6.1 AI Illustration & IP Policy: AI-generated moment illustrations must avoid trademarked club crests/kit logos and display the AI-generated illustration disclosure label.",
    source_page: 11,
  },
];

// Zero invented match or post data — everything comes from real API-Football imports via n8n/Supabase
export const SEED_MATCHES: MatchRecord[] = [];
export const SEED_PACKAGES: ContentPackageRecord[] = [];
export const SEED_MOMENTS: PackageMomentRecord[] = [];
export const SEED_VARIANTS: PostVariantRecord[] = [];
export const SEED_COMPLIANCE: ComplianceCheckRecord[] = [];
export const SEED_CLAIMS: GroundedClaimRecord[] = [];
export const SEED_BRIEFS: DesignBriefRecord[] = [];
export const SEED_APPROVALS: ApprovalRecord[] = [];
export const SEED_PUBLISH_LOGS: PublishLogRecord[] = [];
export const SEED_AUDIT_LOGS: AuditLogRecord[] = [];
export const SEED_REPORTS: WeeklyReportItem[] = [];
