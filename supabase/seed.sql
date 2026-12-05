-- Seed data for Match-Day Studio Portal (3 matches, 2 sponsors, bilingual packages, compliance, grounding, briefs, approvals, audit)
begin;

-- 2 Sponsors
insert into public.sponsors (id, name, required_tags, required_disclaimers, banned_brands, tone_notes)
values
  (
    '11111111-1111-4111-8111-111111111101',
    'Vortex Energy',
    array['#FuelTheClutch', '@VortexEnergyGG'],
    array['Powered by Vortex Energy — Official Hydration Partner'],
    array['Red Bull', 'Monster Energy', 'G Fuel', 'Prime Hydration'],
    'High-energy, clutch-focused, sportsmanlike. Never disparage opposing rosters or reference unverified medical claims.'
  ),
  (
    '11111111-1111-4111-8111-111111111102',
    'HyperPulse Gear',
    array['#HyperPulsePro', '@HyperPulseGear'],
    array['Built with HyperPulse Gear Peripherals'],
    array['Logitech G', 'Razer', 'SteelSeries', 'Corsair'],
    'Precision-engineering tone, clean technical stats, respectful of tournament referees and broadcast partners.'
  )
on conflict (id) do nothing;

-- Playbook Chunks
insert into public.playbook_chunks (id, sponsor_id, content, source_page)
values
  (
    '22222222-2222-4222-8222-222222222201',
    '11111111-1111-4111-8111-111111111101',
    'Section 2.1 Mandatory Tagging: Every post-match recap and MVP spotlight must include #FuelTheClutch and @VortexEnergyGG alongside the disclaimer "Powered by Vortex Energy — Official Hydration Partner".',
    3
  ),
  (
    '22222222-2222-4222-8222-222222222202',
    '11111111-1111-4111-8111-111111111101',
    'Section 4.3 Competitor Exclusion: Never mention Red Bull, Monster Energy, G Fuel, or Prime Hydration in copy, hashtags, or background graphic callouts.',
    7
  ),
  (
    '22222222-2222-4222-8222-222222222203',
    '11111111-1111-4111-8111-111111111102',
    'Section 3.2 Bilingual Arabic Guidelines: Egyptian Arabic posts must preserve English brand hashtags (#HyperPulsePro) and translate the tagline naturally without slang profanity.',
    5
  ),
  (
    '22222222-2222-4222-8222-222222222204',
    '11111111-1111-4111-8111-111111111102',
    'Section 6.1 AI & Asset Licensing: Any AI-assisted match artwork must carry an explicit AI-assisted disclosure label in the designer brief and omit unlicensed fanart.',
    11
  )
on conflict (id) do nothing;

-- 3 Matches
insert into public.matches (id, external_id, payload, status, created_at)
values
  (
    '33333333-3333-4333-8333-333333333301',
    'LCK-2026-W7-T1-GEN',
    '{
      "league": "LCK Spring",
      "format": "Bo3",
      "teams": {
        "home": { "name": "T1", "tag": "T1", "score": 2 },
        "away": { "name": "Gen.G", "tag": "GEN", "score": 1 }
      },
      "winner": "T1",
      "mvp": { "player": "Faker", "role": "MID", "kda": "11/2/19", "damage_share": "32.4%" },
      "key_stats": { "game3_duration": "31:42", "gold_diff_at_25": "+5.4k", "barons_secured": 3 },
      "sponsor": "Vortex Energy",
      "verified_source": "LCK Official Feed v2.4"
    }'::jsonb,
    'processed',
    now() - interval '2 days'
  ),
  (
    '33333333-3333-4333-8333-333333333302',
    'LEC-2026-PO-G2-FNC',
    '{
      "league": "LEC Playoffs",
      "format": "Bo3",
      "teams": {
        "home": { "name": "G2 Esports", "tag": "G2", "score": 2 },
        "away": { "name": "Fnatic", "tag": "FNC", "score": 0 }
      },
      "winner": "G2 Esports",
      "mvp": { "player": "Caps", "role": "MID", "kda": "14/1/16", "damage_share": "34.1%" },
      "key_stats": { "game2_duration": "27:18", "gold_diff_at_25": "+7.2k", "barons_secured": 2 },
      "sponsor": "HyperPulse Gear",
      "verified_source": "LEC Official Feed v2.4"
    }'::jsonb,
    'processed',
    now() - interval '1 day'
  ),
  (
    '33333333-3333-4333-8333-333333333303',
    'AL-2026-F-FLC-GKY',
    '{
      "league": "Arabian League Finals",
      "format": "Bo3",
      "teams": {
        "home": { "name": "Team Falcons", "tag": "FLC", "score": 1 },
        "away": { "name": "Geekay Esports", "tag": "GKY", "score": 2 }
      },
      "winner": "Geekay Esports",
      "mvp": { "player": "Giyuu", "role": "JGL", "kda": "9/3/21", "damage_share": "26.8%" },
      "key_stats": { "game3_duration": "35:09", "gold_diff_at_25": "+3.1k", "barons_secured": 2 },
      "sponsor": "Vortex Energy",
      "verified_source": "AL Broadcast Telemetry v1.9"
    }'::jsonb,
    'processed',
    now() - interval '4 hours'
  )
on conflict (id) do nothing;

-- Content Packages across states
insert into public.content_packages (id, match_id, status, rewrite_rounds, created_at)
values
  ('44444444-4444-4444-8444-444444444401', '33333333-3333-4333-8333-333333333301', 'published', 0, now() - interval '46 hours'),
  ('44444444-4444-4444-8444-444444444402', '33333333-3333-4333-8333-333333333302', 'in_review', 1, now() - interval '20 hours'),
  ('44444444-4444-4444-8444-444444444403', '33333333-3333-4333-8333-333333333303', 'changes_requested', 2, now() - interval '3 hours')
on conflict (id) do nothing;

-- Post Variants
insert into public.post_variants (id, package_id, platform, language, body, char_count)
values
  ('55555555-5555-4555-8555-555555555501', '44444444-4444-4444-8444-444444444401', 'x', 'en', 'T1 closes out Gen.G 2-1 in a razor-sharp Bo3! Faker takes MVP (11/2/19, 32.4% DMG) with a +5.4k gold lead at 25m. Powered by Vortex Energy — Official Hydration Partner #FuelTheClutch @VortexEnergyGG', 197),
  ('55555555-5555-4555-8555-555555555502', '44444444-4444-4444-8444-444444444401', 'x', 'ar-eg', 'تير وان يحسم السلسلة 2-1 قدام Gen.G! فيكر نجم المباراة بـ KDA 11/2/19 وفارق ذهب +5.4k عند الدقيقة 25. بدعم Vortex Energy — شريك الترطيب الرسمي #FuelTheClutch @VortexEnergyGG', 175),
  ('55555555-5555-4555-8555-555555555503', '44444444-4444-4444-8444-444444444401', 'instagram', 'en', 'Clutch Game 3 execution in 31:42 as T1 secures 3 Barons to take the series 2-1 over Gen.G. Faker leads the rift with 32.4% damage share. Powered by Vortex Energy — Official Hydration Partner. #FuelTheClutch @VortexEnergyGG', 222),
  ('55555555-5555-4555-8555-555555555504', '44444444-4444-4444-8444-444444444401', 'instagram', 'ar-eg', 'حسم في الجيم التالت في 31:42 بعد سيطرة كاملة و3 بارون! T1 يفوز 2-1 على Gen.G وتألق تاريخي من Faker بنسبة ضرر 32.4%. بدعم Vortex Energy — شريك الترطيب الرسمي #FuelTheClutch @VortexEnergyGG', 195),
  ('55555555-5555-4555-8555-555555555505', '44444444-4444-4444-8444-444444444402', 'x', 'en', 'Clean 2-0 sweep for G2 Esports over Fnatic in LEC Playoffs! Caps posts 14/1/16 KDA (34.1% DMG) and +7.2k gold at 25m. Built with HyperPulse Gear Peripherals #HyperPulsePro @HyperPulseGear', 189),
  ('55555555-5555-4555-8555-555555555506', '44444444-4444-4444-8444-444444444402', 'x', 'ar-eg', 'فوز نظيف 2-0 لفريق G2 Esports على Fnatic في بلاي أوف LEC! كابس يقدّم أداء أسطوري بـ 14/1/16 وفارق ذهب +7.2k. بأجهزة HyperPulse Gear #HyperPulsePro @HyperPulseGear', 171),
  ('55555555-5555-4555-8555-555555555507', '44444444-4444-4444-8444-444444444403', 'x', 'en', 'Geekay Esports reverses the Bo3 2-1 against Team Falcons! Giyuu earns MVP with 9/3/21 KDA across a 35:09 Game 3 battle. Powered by Vortex Energy — Official Hydration Partner #FuelTheClutch @VortexEnergyGG', 203),
  ('55555555-5555-4555-8555-555555555508', '44444444-4444-4444-8444-444444444403', 'x', 'ar-eg', 'ريمونتادا قوية من Geekay Esports وفوز 2-1 على Team Falcons! جيو أفضل لاعب بـ 9/3/21 في مباراة استمرت 35:09. بدعم Vortex Energy — شريك الترطيب الرسمي #FuelTheClutch @VortexEnergyGG', 189)
on conflict (id) do nothing;

-- Compliance Checks
insert into public.compliance_checks (id, package_id, passed, banned_found, missing_disclaimers, tone_score, notes)
values
  ('66666666-6666-4666-8666-666666666601', '44444444-4444-4444-8444-444444444401', true, '{}', '{}', 0.96, 'All Vortex Energy tags and official hydration disclaimer verified across EN & AR-EG.'),
  ('66666666-6666-4666-8666-666666666602', '44444444-4444-4444-8444-444444444402', true, '{}', '{}', 0.93, 'Rewrite round 1 resolved missing @HyperPulseGear handle on LinkedIn variant.'),
  ('66666666-6666-4666-8666-666666666603', '44444444-4444-4444-8444-444444444403', false, '{}', array['LinkedIn Arabic CTA disclaimer'], 0.84, 'Human reviewer requested punchier Egyptian Arabic headline before sign-off.')
on conflict (id) do nothing;

-- Grounded Claims
insert into public.grounded_claims (id, package_id, claim, source_path, verified)
values
  ('77777777-7777-4777-8777-777777777701', '44444444-4444-4444-8444-444444444401', 'T1 defeated Gen.G 2-1', 'teams.home.score & teams.away.score', true),
  ('77777777-7777-4777-8777-777777777702', '44444444-4444-4444-8444-444444444401', 'Faker KDA 11/2/19 (32.4% DMG)', 'mvp.kda & mvp.damage_share', true),
  ('77777777-7777-4777-8777-777777777703', '44444444-4444-4444-8444-444444444402', 'G2 swept Fnatic 2-0', 'teams.home.score & teams.away.score', true),
  ('77777777-7777-4777-8777-777777777704', '44444444-4444-4444-8444-444444444402', 'Caps 14/1/16 KDA, +7.2k gold @25', 'mvp.kda & key_stats.gold_diff_at_25', true),
  ('77777777-7777-4777-8777-777777777705', '44444444-4444-4444-8444-444444444403', 'Geekay won 2-1 in 35:09 Game 3', 'teams.away.score & key_stats.game3_duration', true)
on conflict (id) do nothing;

-- Design Briefs
insert into public.design_briefs (id, package_id, platform, width, height, layout, copy_hierarchy, asset_license, ai_assisted)
values
  (
    '88888888-8888-4888-8888-888888888801',
    '44444444-4444-4444-8444-444444444401',
    'x',
    1600,
    900,
    '{"grid": "Split Hero 60/40", "theme": "Emerald-Obsidian", "sponsor_lockup": "Bottom-End Safe Zone"}'::jsonb,
    '{"eyebrow": "LCK SPRING • BO3 FINAL", "headline": "T1 2 — 1 GEN.G", "subline": "MVP: FAKER (11/2/19)", "footer": "Powered by Vortex Energy"}'::jsonb,
    'Official League Broadcast License #LCK-2026-088',
    false
  ),
  (
    '88888888-8888-4888-8888-888888888802',
    '44444444-4444-4444-8444-444444444402',
    'instagram',
    1080,
    1350,
    '{"grid": "Centered Portrait Card", "theme": "Emerald Neon", "sponsor_lockup": "Top Ribbon"}'::jsonb,
    '{"eyebrow": "LEC PLAYOFFS SWEEP", "headline": "G2 2 — 0 FNC", "subline": "CAPS 14/1/16 • 34.1% DMG", "footer": "Built with HyperPulse Gear"}'::jsonb,
    'Studio Commercial License + Generative Backdrop (Disclosed)',
    true
  )
on conflict (id) do nothing;

-- Approval for the published package (satisfies Guardrail 1 trigger)
insert into public.approvals (id, package_id, reviewer_id, reviewer_name, decision, comment, decided_at)
values
  ('99999999-9999-4999-8999-999999999901', '44444444-4444-4444-8444-444444444401', null, 'Nadia Mansour', 'approved', 'Stats verified against LCK official feed and Vortex tags present.', now() - interval '45 hours'),
  ('99999999-9999-4999-8999-999999999902', '44444444-4444-4444-8444-444444444403', null, 'Karim El-Sayed', 'changes_requested', 'Add Arabic disclaimer on LinkedIn card and tighten headline.', now() - interval '2 hours')
on conflict (id) do nothing;

-- Publish log for package 01 (now allowed because approval exists)
insert into public.publish_log (id, package_id, platform, published_at, approved_by)
values
  ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa01', '44444444-4444-4444-8444-444444444401', 'x', now() - interval '44 hours', '11111111-0000-4000-8000-000000000001')
on conflict (id) do nothing;

-- Audit Log
insert into public.audit_log (id, actor, action, entity, entity_id, meta, at)
values
  ('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbb01', 'WF1: Match Intake', 'match.ingested', 'matches', '33333333-3333-4333-8333-333333333301', '{"external_id": "LCK-2026-W7-T1-GEN"}'::jsonb, now() - interval '48 hours'),
  ('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbb02', 'WF2: Compliance Editor', 'compliance.passed', 'content_packages', '44444444-4444-4444-8444-444444444401', '{"tone_score": 0.96}'::jsonb, now() - interval '46 hours'),
  ('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbb03', 'Nadia Mansour', 'approval.approved', 'content_packages', '44444444-4444-4444-8444-444444444401', '{"channel": "Slack Media Desk"}'::jsonb, now() - interval '45 hours'),
  ('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbb04', 'WF4: Scheduled Publisher', 'package.published', 'publish_log', '44444444-4444-4444-8444-444444444401', '{"platform": "x"}'::jsonb, now() - interval '44 hours'),
  ('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbb05', 'WF2: Code Validator', 'validator.rewrite_triggered', 'content_packages', '44444444-4444-4444-8444-444444444402', '{"round": 1, "reason": "Missing @HyperPulseGear"}'::jsonb, now() - interval '20 hours'),
  ('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbb06', 'Karim El-Sayed', 'approval.changes_requested', 'content_packages', '44444444-4444-4444-8444-444444444403', '{"comment": "Tighten AR-EG headline"}'::jsonb, now() - interval '2 hours')
on conflict (id) do nothing;

commit;
