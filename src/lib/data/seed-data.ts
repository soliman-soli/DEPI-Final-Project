import type {
  ApprovalRecord,
  AuditLogRecord,
  ComplianceCheckRecord,
  ContentPackageRecord,
  DesignBriefRecord,
  GroundedClaimRecord,
  MatchRecord,
  PlaybookChunkRecord,
  PostVariantRecord,
  PublishLogRecord,
  SponsorRecord,
  WeeklyReportItem,
} from "@/lib/supabase/types";

const now = Date.now();
const hoursAgo = (h: number) => new Date(now - h * 3600 * 1000).toISOString();

export const SEED_SPONSORS: SponsorRecord[] = [
  {
    id: "11111111-1111-4111-8111-111111111101",
    name: "Vortex Energy",
    required_tags: ["#FuelTheClutch", "@VortexEnergyGG"],
    required_disclaimers: ["Powered by Vortex Energy — Official Hydration Partner"],
    banned_brands: ["Red Bull", "Monster Energy", "G Fuel", "Prime Hydration"],
    tone_notes:
      "High-energy, clutch-focused, sportsmanlike. Never disparage opposing rosters or reference unverified medical claims.",
  },
  {
    id: "11111111-1111-4111-8111-111111111102",
    name: "HyperPulse Gear",
    required_tags: ["#HyperPulsePro", "@HyperPulseGear"],
    required_disclaimers: ["Built with HyperPulse Gear Peripherals"],
    banned_brands: ["Logitech G", "Razer", "SteelSeries", "Corsair"],
    tone_notes:
      "Precision-engineering tone, clean technical stats, respectful of tournament referees and broadcast partners.",
  },
];

export const SEED_CHUNKS: PlaybookChunkRecord[] = [
  {
    id: "22222222-2222-4222-8222-222222222201",
    sponsor_id: "11111111-1111-4111-8111-111111111101",
    content:
      'Section 2.1 Mandatory Tagging: Every post-match recap and MVP spotlight must include #FuelTheClutch and @VortexEnergyGG alongside the disclaimer "Powered by Vortex Energy — Official Hydration Partner".',
    source_page: 3,
  },
  {
    id: "22222222-2222-4222-8222-222222222202",
    sponsor_id: "11111111-1111-4111-8111-111111111101",
    content:
      "Section 4.3 Competitor Exclusion: Never mention Red Bull, Monster Energy, G Fuel, or Prime Hydration in copy, hashtags, or background graphic callouts.",
    source_page: 7,
  },
  {
    id: "22222222-2222-4222-8222-222222222203",
    sponsor_id: "11111111-1111-4111-8111-111111111102",
    content:
      "Section 3.2 Bilingual Arabic Guidelines: Egyptian Arabic posts must preserve English brand hashtags (#HyperPulsePro) and translate the tagline naturally without slang profanity.",
    source_page: 5,
  },
  {
    id: "22222222-2222-4222-8222-222222222204",
    sponsor_id: "11111111-1111-4111-8111-111111111102",
    content:
      "Section 6.1 AI & Asset Licensing: Any AI-assisted match artwork must carry an explicit AI-assisted disclosure label in the designer brief and omit unlicensed fanart.",
    source_page: 11,
  },
];

export const SEED_MATCHES: MatchRecord[] = [
  {
    id: "33333333-3333-4333-8333-333333333301",
    external_id: "LCK-2026-W7-T1-GEN",
    status: "processed",
    created_at: hoursAgo(48),
    payload: {
      league: "LCK Spring",
      format: "Bo3",
      teams: {
        home: { name: "T1", tag: "T1", score: 2 },
        away: { name: "Gen.G", tag: "GEN", score: 1 },
      },
      winner: "T1",
      mvp: { player: "Faker", role: "MID", kda: "11/2/19", damage_share: "32.4%" },
      key_stats: { game3_duration: "31:42", gold_diff_at_25: "+5.4k", barons_secured: 3 },
      sponsor: "Vortex Energy",
      verified_source: "LCK Official Feed v2.4",
    },
  },
  {
    id: "33333333-3333-4333-8333-333333333302",
    external_id: "LEC-2026-PO-G2-FNC",
    status: "processed",
    created_at: hoursAgo(22),
    payload: {
      league: "LEC Playoffs",
      format: "Bo3",
      teams: {
        home: { name: "G2 Esports", tag: "G2", score: 2 },
        away: { name: "Fnatic", tag: "FNC", score: 0 },
      },
      winner: "G2 Esports",
      mvp: { player: "Caps", role: "MID", kda: "14/1/16", damage_share: "34.1%" },
      key_stats: { game2_duration: "27:18", gold_diff_at_25: "+7.2k", barons_secured: 2 },
      sponsor: "HyperPulse Gear",
      verified_source: "LEC Official Feed v2.4",
    },
  },
  {
    id: "33333333-3333-4333-8333-333333333303",
    external_id: "AL-2026-F-FLC-GKY",
    status: "processed",
    created_at: hoursAgo(4),
    payload: {
      league: "Arabian League Finals",
      format: "Bo3",
      teams: {
        home: { name: "Team Falcons", tag: "FLC", score: 1 },
        away: { name: "Geekay Esports", tag: "GKY", score: 2 },
      },
      winner: "Geekay Esports",
      mvp: { player: "Giyuu", role: "JGL", kda: "9/3/21", damage_share: "26.8%" },
      key_stats: { game3_duration: "35:09", gold_diff_at_25: "+3.1k", barons_secured: 2 },
      sponsor: "Vortex Energy",
      verified_source: "AL Broadcast Telemetry v1.9",
    },
  },
];

export const SEED_PACKAGES: ContentPackageRecord[] = [
  {
    id: "44444444-4444-4444-8444-444444444401",
    match_id: "33333333-3333-4333-8333-333333333301",
    status: "published",
    rewrite_rounds: 0,
    created_at: hoursAgo(46),
  },
  {
    id: "44444444-4444-4444-8444-444444444402",
    match_id: "33333333-3333-4333-8333-333333333302",
    status: "in_review",
    rewrite_rounds: 1,
    created_at: hoursAgo(20),
  },
  {
    id: "44444444-4444-4444-8444-444444444403",
    match_id: "33333333-3333-4333-8333-333333333303",
    status: "changes_requested",
    rewrite_rounds: 2,
    created_at: hoursAgo(3),
  },
];

export const SEED_VARIANTS: PostVariantRecord[] = [
  {
    id: "55555555-5555-4555-8555-555555555501",
    package_id: "44444444-4444-4444-8444-444444444401",
    platform: "x",
    language: "en",
    body: "T1 closes out Gen.G 2-1 in a razor-sharp Bo3! Faker takes MVP (11/2/19, 32.4% DMG) with a +5.4k gold lead at 25m. Powered by Vortex Energy — Official Hydration Partner #FuelTheClutch @VortexEnergyGG",
    char_count: 197,
  },
  {
    id: "55555555-5555-4555-8555-555555555502",
    package_id: "44444444-4444-4444-8444-444444444401",
    platform: "x",
    language: "ar-eg",
    body: "T1 يحسم السلسلة 2-1 قدام Gen.G! فيكر نجم المباراة بـ KDA 11/2/19 وفارق ذهب +5.4k عند الدقيقة 25. بدعم Vortex Energy — شريك الترطيب الرسمي #FuelTheClutch @VortexEnergyGG",
    char_count: 171,
  },
  {
    id: "55555555-5555-4555-8555-555555555503",
    package_id: "44444444-4444-4444-8444-444444444401",
    platform: "instagram",
    language: "en",
    body: "Clutch Game 3 execution in 31:42 as T1 secures 3 Barons to take the series 2-1 over Gen.G. Faker leads the rift with 32.4% damage share. Powered by Vortex Energy — Official Hydration Partner. #FuelTheClutch @VortexEnergyGG",
    char_count: 222,
  },
  {
    id: "55555555-5555-4555-8555-555555555504",
    package_id: "44444444-4444-4444-8444-444444444401",
    platform: "instagram",
    language: "ar-eg",
    body: "حسم في الجيم التالت في 31:42 بعد سيطرة كاملة و3 بارون! T1 يفوز 2-1 على Gen.G وتألق تاريخي من Faker بنسبة ضرر 32.4%. بدعم Vortex Energy — شريك الترطيب الرسمي #FuelTheClutch @VortexEnergyGG",
    char_count: 195,
  },
  {
    id: "55555555-5555-4555-8555-555555555505",
    package_id: "44444444-4444-4444-8444-444444444401",
    platform: "linkedin",
    language: "en",
    body: "T1 vs Gen.G Match Report: A 2-1 Bo3 victory anchored by disciplined mid-lane control (Faker 11/2/19, +5.4k gold @25m). Official broadcast recap Powered by Vortex Energy — Official Hydration Partner. #FuelTheClutch @VortexEnergyGG",
    char_count: 230,
  },
  {
    id: "55555555-5555-4555-8555-555555555506",
    package_id: "44444444-4444-4444-8444-444444444401",
    platform: "linkedin",
    language: "ar-eg",
    body: "ملخص مباراة T1 وGen.G: فوز 2-1 في سلسلة Bo3 مع أداء استثنائي من Faker (11/2/19) وتفوق اقتصادي +5.4k عند الدقيقة 25. بدعم Vortex Energy — شريك الترطيب الرسمي #FuelTheClutch @VortexEnergyGG",
    char_count: 192,
  },
  {
    id: "55555555-5555-4555-8555-555555555507",
    package_id: "44444444-4444-4444-8444-444444444402",
    platform: "x",
    language: "en",
    body: "Clean 2-0 sweep for G2 Esports over Fnatic in LEC Playoffs! Caps posts 14/1/16 KDA (34.1% DMG) and +7.2k gold at 25m. Built with HyperPulse Gear Peripherals #HyperPulsePro @HyperPulseGear",
    char_count: 189,
  },
  {
    id: "55555555-5555-4555-8555-555555555508",
    package_id: "44444444-4444-4444-8444-444444444402",
    platform: "x",
    language: "ar-eg",
    body: "فوز نظيف 2-0 لفريق G2 Esports على Fnatic في بلاي أوف LEC! كابس يقدّم أداء أسطوري بـ 14/1/16 وفارق ذهب +7.2k. بأجهزة HyperPulse Gear #HyperPulsePro @HyperPulseGear",
    char_count: 171,
  },
  {
    id: "55555555-5555-4555-8555-555555555509",
    package_id: "44444444-4444-4444-8444-444444444402",
    platform: "instagram",
    language: "en",
    body: "27:18 Game 2 closeout seals a 2-0 sweep for G2 Esports! Caps delivers 34.1% damage share with 2 Barons secured. Built with HyperPulse Gear Peripherals. #HyperPulsePro @HyperPulseGear",
    char_count: 183,
  },
  {
    id: "55555555-5555-4555-8555-555555555510",
    package_id: "44444444-4444-4444-8444-444444444402",
    platform: "instagram",
    language: "ar-eg",
    body: "اكتساح 2-0 لفريق G2 Esports قدام Fnatic في 27:18 بس في الجيم التاني! كابس بنسبة ضرر 34.1% مع تأمين 2 بارون. بأجهزة HyperPulse Gear #HyperPulsePro @HyperPulseGear",
    char_count: 168,
  },
  {
    id: "55555555-5555-4555-8555-555555555511",
    package_id: "44444444-4444-4444-8444-444444444402",
    platform: "linkedin",
    language: "en",
    body: "LEC Playoffs Analytics: G2 Esports swept Fnatic 2-0, driven by +7.2k gold lead at 25m and Caps' 14/1/16 MVP series. Built with HyperPulse Gear Peripherals #HyperPulsePro @HyperPulseGear",
    char_count: 186,
  },
  {
    id: "55555555-5555-4555-8555-555555555512",
    package_id: "44444444-4444-4444-8444-444444444402",
    platform: "linkedin",
    language: "ar-eg",
    body: "تحليل بلاي أوف LEC: اكتساح G2 Esports بنتيجة 2-0 بفضل فارق ذهب +7.2k عند الدقيقة 25 وأداء Caps (14/1/16). بأجهزة HyperPulse Gear #HyperPulsePro @HyperPulseGear",
    char_count: 164,
  },
  {
    id: "55555555-5555-4555-8555-555555555513",
    package_id: "44444444-4444-4444-8444-444444444403",
    platform: "x",
    language: "en",
    body: "Geekay Esports reverses the Bo3 2-1 against Team Falcons! Giyuu earns MVP with 9/3/21 KDA across a 35:09 Game 3 battle. Powered by Vortex Energy — Official Hydration Partner #FuelTheClutch @VortexEnergyGG",
    char_count: 203,
  },
  {
    id: "55555555-5555-4555-8555-555555555514",
    package_id: "44444444-4444-4444-8444-444444444403",
    platform: "x",
    language: "ar-eg",
    body: "ريمونتادا قوية من Geekay Esports وفوز 2-1 على Team Falcons! جيو أفضل لاعب بـ 9/3/21 في مباراة استمرت 35:09. بدعم Vortex Energy — شريك الترطيب الرسمي #FuelTheClutch @VortexEnergyGG",
    char_count: 189,
  },
];

export const SEED_COMPLIANCE: ComplianceCheckRecord[] = [
  {
    id: "66666666-6666-4666-8666-666666666601",
    package_id: "44444444-4444-4444-8444-444444444401",
    passed: true,
    banned_found: [],
    missing_disclaimers: [],
    tone_score: 0.96,
    notes: "All Vortex Energy tags and official hydration disclaimer verified across EN & AR-EG.",
  },
  {
    id: "66666666-6666-4666-8666-666666666602",
    package_id: "44444444-4444-4444-8444-444444444402",
    passed: true,
    banned_found: [],
    missing_disclaimers: [],
    tone_score: 0.93,
    notes: "Rewrite round 1 resolved missing @HyperPulseGear handle on LinkedIn variant.",
  },
  {
    id: "66666666-6666-4666-8666-666666666603",
    package_id: "44444444-4444-4444-8444-444444444403",
    passed: false,
    banned_found: [],
    missing_disclaimers: ["LinkedIn Arabic CTA disclaimer"],
    tone_score: 0.84,
    notes: "Human reviewer requested punchier Egyptian Arabic headline and LinkedIn disclaimer before sign-off.",
  },
];

export const SEED_CLAIMS: GroundedClaimRecord[] = [
  {
    id: "77777777-7777-4777-8777-777777777701",
    package_id: "44444444-4444-4444-8444-444444444401",
    claim: "T1 defeated Gen.G 2-1",
    source_path: "teams.home.score & teams.away.score",
    verified: true,
  },
  {
    id: "77777777-7777-4777-8777-777777777702",
    package_id: "44444444-4444-4444-8444-444444444401",
    claim: "Faker MVP 11/2/19 KDA, 32.4% damage share",
    source_path: "mvp.kda & mvp.damage_share",
    verified: true,
  },
  {
    id: "77777777-7777-4777-8777-777777777703",
    package_id: "44444444-4444-4444-8444-444444444401",
    claim: "+5.4k gold lead at 25m and 3 Barons secured",
    source_path: "key_stats.gold_diff_at_25 & key_stats.barons_secured",
    verified: true,
  },
  {
    id: "77777777-7777-4777-8777-777777777704",
    package_id: "44444444-4444-4444-8444-444444444402",
    claim: "G2 Esports swept Fnatic 2-0",
    source_path: "teams.home.score & teams.away.score",
    verified: true,
  },
  {
    id: "77777777-7777-4777-8777-777777777705",
    package_id: "44444444-4444-4444-8444-444444444402",
    claim: "Caps 14/1/16 KDA, +7.2k gold @25",
    source_path: "mvp.kda & key_stats.gold_diff_at_25",
    verified: true,
  },
  {
    id: "77777777-7777-4777-8777-777777777706",
    package_id: "44444444-4444-4444-8444-444444444403",
    claim: "Geekay Esports won 2-1 in 35:09 Game 3",
    source_path: "teams.away.score & key_stats.game3_duration",
    verified: true,
  },
];

export const SEED_BRIEFS: DesignBriefRecord[] = [
  {
    id: "88888888-8888-4888-8888-888888888801",
    package_id: "44444444-4444-4444-8444-444444444401",
    platform: "x",
    width: 1600,
    height: 900,
    layout: {
      grid: "Split Hero 60/40",
      theme: "Emerald-Obsidian",
      sponsor_lockup: "Bottom-End Safe Zone",
    },
    copy_hierarchy: {
      eyebrow: "LCK SPRING • BO3 FINAL",
      headline: "T1 2 — 1 GEN.G",
      subline: "MVP: FAKER (11/2/19 • 32.4% DMG)",
      footer: "Powered by Vortex Energy",
    },
    asset_license: "Official League Broadcast License #LCK-2026-088",
    ai_assisted: false,
  },
  {
    id: "88888888-8888-4888-8888-888888888802",
    package_id: "44444444-4444-4444-8444-444444444402",
    platform: "instagram",
    width: 1080,
    height: 1350,
    layout: {
      grid: "Centered Portrait Card",
      theme: "Emerald Neon",
      sponsor_lockup: "Top Ribbon",
    },
    copy_hierarchy: {
      eyebrow: "LEC PLAYOFFS SWEEP",
      headline: "G2 2 — 0 FNC",
      subline: "CAPS 14/1/16 • 34.1% DMG",
      footer: "Built with HyperPulse Gear",
    },
    asset_license: "Studio Commercial License + Generative Backdrop (Disclosed)",
    ai_assisted: true,
  },
  {
    id: "88888888-8888-4888-8888-888888888803",
    package_id: "44444444-4444-4444-8444-444444444403",
    platform: "x",
    width: 1600,
    height: 900,
    layout: {
      grid: "Asymmetric Match Card",
      theme: "Teal Broadcast",
      sponsor_lockup: "Lower Bar",
    },
    copy_hierarchy: {
      eyebrow: "ARABIAN LEAGUE FINALS",
      headline: "GKY 2 — 1 FLC",
      subline: "MVP: GIYUU (9/3/21)",
      footer: "Powered by Vortex Energy",
    },
    asset_license: "AL Official Press Kit License #AL-2026-014",
    ai_assisted: false,
  },
];

export const SEED_APPROVALS: ApprovalRecord[] = [
  {
    id: "99999999-9999-4999-8999-999999999901",
    package_id: "44444444-4444-4444-8444-444444444401",
    reviewer_id: null,
    reviewer_name: "Nadia Mansour",
    decision: "approved",
    comment: "Stats verified against LCK official feed and Vortex tags present.",
    decided_at: hoursAgo(45),
  },
  {
    id: "99999999-9999-4999-8999-999999999902",
    package_id: "44444444-4444-4444-8444-444444444403",
    reviewer_id: null,
    reviewer_name: "Karim El-Sayed",
    decision: "changes_requested",
    comment: "Add Arabic disclaimer on LinkedIn card and tighten headline.",
    decided_at: hoursAgo(2),
  },
];

export const SEED_PUBLISH_LOGS: PublishLogRecord[] = [
  {
    id: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa01",
    package_id: "44444444-4444-4444-8444-444444444401",
    platform: "x",
    published_at: hoursAgo(44),
    approved_by: "11111111-0000-4000-8000-000000000001",
  },
];

export const SEED_AUDIT_LOGS: AuditLogRecord[] = [
  {
    id: "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbb01",
    actor: "WF1: Match Intake",
    action: "match.ingested",
    entity: "matches",
    entity_id: "33333333-3333-4333-8333-333333333301",
    meta: { external_id: "LCK-2026-W7-T1-GEN" },
    at: hoursAgo(48),
  },
  {
    id: "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbb02",
    actor: "WF2: Compliance Editor",
    action: "compliance.passed",
    entity: "content_packages",
    entity_id: "44444444-4444-4444-8444-444444444401",
    meta: { tone_score: 0.96 },
    at: hoursAgo(46),
  },
  {
    id: "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbb03",
    actor: "Nadia Mansour",
    action: "approval.approved",
    entity: "content_packages",
    entity_id: "44444444-4444-4444-8444-444444444401",
    meta: { channel: "Slack Media Desk" },
    at: hoursAgo(45),
  },
  {
    id: "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbb04",
    actor: "WF4: Scheduled Publisher",
    action: "package.published",
    entity: "publish_log",
    entity_id: "44444444-4444-4444-8444-444444444401",
    meta: { platform: "x" },
    at: hoursAgo(44),
  },
  {
    id: "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbb05",
    actor: "WF2: Code Validator",
    action: "validator.rewrite_triggered",
    entity: "content_packages",
    entity_id: "44444444-4444-4444-8444-444444444402",
    meta: { round: 1, reason: "Missing @HyperPulseGear" },
    at: hoursAgo(20),
  },
  {
    id: "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbb06",
    actor: "Karim El-Sayed",
    action: "approval.changes_requested",
    entity: "content_packages",
    entity_id: "44444444-4444-4444-8444-444444444403",
    meta: { comment: "Tighten AR-EG headline" },
    at: hoursAgo(2),
  },
];

export const SEED_REPORTS: WeeklyReportItem[] = [
  {
    id: "rep-2026-w49",
    filename: "sponsor-deliverables-proof-2026-W49.pdf",
    week_label: "Week 49 • Dec 2026",
    generated_at: hoursAgo(18),
    size_kb: 412,
    total_posts: 14,
    sponsors_covered: ["Vortex Energy", "HyperPulse Gear"],
    storage_path: "reports/2026-W49/sponsor-deliverables-proof-2026-W49.pdf",
    summary_markdown:
      "Verified proof compilation of 14 published bilingual posts across X, Instagram, and LinkedIn. 100% human-approved before scheduled publish.",
  },
  {
    id: "rep-2026-w48",
    filename: "sponsor-deliverables-proof-2026-W48.pdf",
    week_label: "Week 48 • Nov 2026",
    generated_at: hoursAgo(186),
    size_kb: 389,
    total_posts: 11,
    sponsors_covered: ["Vortex Energy", "HyperPulse Gear"],
    storage_path: "reports/2026-W48/sponsor-deliverables-proof-2026-W48.pdf",
    summary_markdown:
      "Verified proof compilation of 11 published bilingual posts. Zero sponsor contract breaches; 2 automated rewrite rounds logged.",
  },
];
