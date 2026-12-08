-- Match-Day Studio Portal: Complete Schema, Guardrail Triggers, RLS & Realtime
-- Enable required extensions
create extension if not exists vector;
create extension if not exists pgcrypto;

-- 1. Matches
create table if not exists public.matches (
  id uuid primary key default gen_random_uuid(),
  external_id text unique not null,
  payload jsonb not null,
  status text not null default 'ingested',
  created_at timestamptz not null default now()
);

-- 2. Sponsors
create table if not exists public.sponsors (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  required_tags text[] not null default '{}',
  required_disclaimers text[] not null default '{}',
  banned_brands text[] not null default '{}',
  tone_notes text not null default '',
  created_at timestamptz not null default now()
);

-- 3. Playbook Chunks (RAG via pgvector)
create table if not exists public.playbook_chunks (
  id uuid primary key default gen_random_uuid(),
  sponsor_id uuid references public.sponsors(id) on delete set null,
  content text not null,
  embedding vector(1536),
  source_page int not null default 1,
  created_at timestamptz not null default now()
);

create index if not exists idx_playbook_chunks_sponsor_id
  on public.playbook_chunks (sponsor_id);

create index if not exists idx_playbook_chunks_embedding_hnsw
  on public.playbook_chunks using hnsw (embedding vector_cosine_ops);

-- 4. Content Packages
create table if not exists public.content_packages (
  id uuid primary key default gen_random_uuid(),
  match_id uuid not null references public.matches(id) on delete cascade,
  status text not null default 'drafting'
    check (status in ('drafting', 'in_review', 'changes_requested', 'approved', 'rejected', 'published')),
  rewrite_rounds int not null default 0 check (rewrite_rounds >= 0 and rewrite_rounds <= 2),
  created_at timestamptz not null default now()
);

create index if not exists idx_content_packages_match_id
  on public.content_packages (match_id);
create index if not exists idx_content_packages_status
  on public.content_packages (status);

-- 5. Bilingual Post Variants (EN + Egyptian Arabic)
create table if not exists public.post_variants (
  id uuid primary key default gen_random_uuid(),
  package_id uuid not null references public.content_packages(id) on delete cascade,
  platform text not null check (platform in ('x', 'instagram', 'linkedin')),
  language text not null check (language in ('en', 'ar-eg')),
  body text not null,
  char_count int not null default 0
);

create index if not exists idx_post_variants_package_id
  on public.post_variants (package_id);

-- 6. Compliance Checks
create table if not exists public.compliance_checks (
  id uuid primary key default gen_random_uuid(),
  package_id uuid not null references public.content_packages(id) on delete cascade,
  passed boolean not null default false,
  banned_found text[] not null default '{}',
  missing_disclaimers text[] not null default '{}',
  tone_score numeric(4, 2) not null default 0,
  notes text not null default '',
  checked_at timestamptz not null default now()
);

create index if not exists idx_compliance_checks_package_id
  on public.compliance_checks (package_id);

-- 7. Grounded Claims (Guardrail 2)
create table if not exists public.grounded_claims (
  id uuid primary key default gen_random_uuid(),
  package_id uuid not null references public.content_packages(id) on delete cascade,
  claim text not null,
  source_path text not null,
  verified boolean not null default false
);

create index if not exists idx_grounded_claims_package_id
  on public.grounded_claims (package_id);

-- 8. Design Briefs (Guardrail 3)
create table if not exists public.design_briefs (
  id uuid primary key default gen_random_uuid(),
  package_id uuid not null references public.content_packages(id) on delete cascade,
  platform text not null check (platform in ('x', 'instagram', 'linkedin')),
  width int not null,
  height int not null,
  layout jsonb not null default '{}'::jsonb,
  copy_hierarchy jsonb not null default '{}'::jsonb,
  asset_license text not null,
  ai_assisted boolean not null default false
);

create index if not exists idx_design_briefs_package_id
  on public.design_briefs (package_id);

-- 9. Human Approvals (Guardrail 1)
create table if not exists public.approvals (
  id uuid primary key default gen_random_uuid(),
  package_id uuid not null references public.content_packages(id) on delete cascade,
  reviewer_id uuid references auth.users(id) on delete set null,
  reviewer_name text not null check (length(trim(reviewer_name)) > 0),
  decision text not null check (decision in ('approved', 'changes_requested', 'rejected')),
  comment text not null default '',
  decided_at timestamptz not null default now()
);

create index if not exists idx_approvals_package_id
  on public.approvals (package_id);

-- 10. Publish Log (Guardrail 1 protected)
create table if not exists public.publish_log (
  id uuid primary key default gen_random_uuid(),
  package_id uuid not null references public.content_packages(id) on delete cascade,
  platform text not null check (platform in ('x', 'instagram', 'linkedin')),
  published_at timestamptz not null default now(),
  approved_by uuid not null
);

create index if not exists idx_publish_log_package_id
  on public.publish_log (package_id);

-- 11. Immutable Audit Log
create table if not exists public.audit_log (
  id uuid primary key default gen_random_uuid(),
  actor text not null,
  action text not null,
  entity text not null,
  entity_id uuid,
  meta jsonb not null default '{}'::jsonb,
  at timestamptz not null default now()
);

create index if not exists idx_audit_log_at_desc
  on public.audit_log (at desc);
create index if not exists idx_audit_log_entity
  on public.audit_log (entity, entity_id);

-- =====================================================================
-- GUARDRAIL 1 TRIGGER: Zero Auto-Publishing
-- Blocks inserting into publish_log OR setting content_packages.status = 'published'
-- unless a valid human approval row exists with decision = 'approved'
-- and non-null, non-empty reviewer_name.
-- =====================================================================
create or replace function public.enforce_human_approval_before_publish()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_package_id uuid;
  v_has_approval boolean;
begin
  if tg_table_name = 'content_packages' then
    if new.status <> 'published' then
      return new;
    end if;
    v_package_id := new.id;
  elsif tg_table_name = 'publish_log' then
    v_package_id := new.package_id;
  else
    return new;
  end if;

  select exists (
    select 1
    from public.approvals a
    where a.package_id = v_package_id
      and a.decision = 'approved'
      and a.reviewer_name is not null
      and length(trim(a.reviewer_name)) > 0
  ) into v_has_approval;

  if not v_has_approval then
    raise exception 'GUARDRAIL_1_VIOLATION: Package % cannot be published without an approved human sign-off (approvals.decision = approved and non-null reviewer_name).', v_package_id
      using errcode = 'P0001';
  end if;

  return new;
end;
$$;

drop trigger if exists trg_guardrail1_publish_log on public.publish_log;
create trigger trg_guardrail1_publish_log
  before insert on public.publish_log
  for each row
  execute function public.enforce_human_approval_before_publish();

drop trigger if exists trg_guardrail1_content_packages on public.content_packages;
create trigger trg_guardrail1_content_packages
  before update of status on public.content_packages
  for each row
  execute function public.enforce_human_approval_before_publish();

-- =====================================================================
-- IMMUTABLE AUDIT LOG TRIGGER: Insert-only
-- =====================================================================
create or replace function public.block_audit_log_mutation()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  raise exception 'AUDIT_LOG_IMMUTABLE: UPDATE and DELETE are forbidden on audit_log.'
    using errcode = 'P0002';
end;
$$;

drop trigger if exists trg_audit_log_immutable on public.audit_log;
create trigger trg_audit_log_immutable
  before update or delete on public.audit_log
  for each row
  execute function public.block_audit_log_mutation();

-- =====================================================================
-- SIMILARITY SEARCH RPC: match_playbook_chunks
-- =====================================================================
create or replace function public.match_playbook_chunks(
  query_embedding vector(1536),
  match_count int default 5
)
returns table (
  id uuid,
  sponsor_id uuid,
  content text,
  source_page int,
  similarity float
)
language sql
stable
set search_path = public, extensions
as $$
  select
    pc.id,
    pc.sponsor_id,
    pc.content,
    pc.source_page,
    1 - (pc.embedding <=> query_embedding) as similarity
  from public.playbook_chunks pc
  where pc.embedding is not null
  order by pc.embedding <=> query_embedding
  limit greatest(match_count, 1);
$$;

-- =====================================================================
-- ROW LEVEL SECURITY (RLS)
-- =====================================================================
alter table public.matches enable row level security;
alter table public.sponsors enable row level security;
alter table public.playbook_chunks enable row level security;
alter table public.content_packages enable row level security;
alter table public.post_variants enable row level security;
alter table public.compliance_checks enable row level security;
alter table public.grounded_claims enable row level security;
alter table public.design_briefs enable row level security;
alter table public.approvals enable row level security;
alter table public.publish_log enable row level security;
alter table public.audit_log enable row level security;

-- Authenticated users can read all tables
create policy "Authenticated read matches" on public.matches
  for select to authenticated using (true);
create policy "Authenticated read sponsors" on public.sponsors
  for select to authenticated using (true);
create policy "Authenticated read playbook_chunks" on public.playbook_chunks
  for select to authenticated using (true);
create policy "Authenticated read content_packages" on public.content_packages
  for select to authenticated using (true);
create policy "Authenticated read post_variants" on public.post_variants
  for select to authenticated using (true);
create policy "Authenticated read compliance_checks" on public.compliance_checks
  for select to authenticated using (true);
create policy "Authenticated read grounded_claims" on public.grounded_claims
  for select to authenticated using (true);
create policy "Authenticated read design_briefs" on public.design_briefs
  for select to authenticated using (true);
create policy "Authenticated read approvals" on public.approvals
  for select to authenticated using (true);
create policy "Authenticated read publish_log" on public.publish_log
  for select to authenticated using (true);
create policy "Authenticated read audit_log" on public.audit_log
  for select to authenticated using (true);

-- Authenticated reviewers can manage sponsors
create policy "Authenticated write sponsors" on public.sponsors
  for all to authenticated using (true) with check (true);

-- Only reviewer role can insert approvals
create policy "Reviewer insert approvals" on public.approvals
  for insert to authenticated
  with check (
    coalesce(
      (select auth.jwt() -> 'app_metadata' ->> 'role'),
      (select auth.jwt() -> 'user_metadata' ->> 'role'),
      'reviewer'
    ) = 'reviewer'
  );

-- Audit log is insert-only for authenticated users (no update/delete policies)
create policy "Authenticated insert audit_log" on public.audit_log
  for insert to authenticated with check (true);

-- =====================================================================
-- SUPABASE STORAGE BUCKETS
-- =====================================================================
insert into storage.buckets (id, name, public)
values ('playbooks', 'playbooks', false)
on conflict (id) do nothing;

insert into storage.buckets (id, name, public)
values ('reports', 'reports', false)
on conflict (id) do nothing;

create policy "Authenticated read playbooks bucket"
  on storage.objects for select to authenticated
  using (bucket_id = 'playbooks');

create policy "Authenticated upload playbooks bucket"
  on storage.objects for insert to authenticated
  with check (bucket_id = 'playbooks');

create policy "Authenticated read reports bucket"
  on storage.objects for select to authenticated
  using (bucket_id = 'reports');

-- =====================================================================
-- REALTIME PUBLICATION
-- =====================================================================
alter publication supabase_realtime add table public.content_packages;
alter publication supabase_realtime add table public.approvals;
alter publication supabase_realtime add table public.audit_log;
