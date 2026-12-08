-- Nexus Studio / Match-Day Studio Portal V2 Migration
-- Covers:
--   1. Real Supabase Auth profiles & role-based access control ('admin' | 'reviewer' | 'viewer')
--   2. Strict RLS policies across all workspace tables (viewers are read-only)
--   3. Transactional approvals RPC with optimistic locking, compliance override gate & audit log
--   4. Pipeline run tracking table (pipeline_runs) and package statuses ('pending_review', 'needs_attention')

-- =====================================================================
-- 1. PROFILES & RBAC
-- =====================================================================
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null default '',
  role text not null default 'viewer'
    check (role in ('admin', 'reviewer', 'viewer')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_profiles_role on public.profiles (role);

create or replace function public.set_updated_at_timestamp()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists trg_profiles_updated_at on public.profiles;
create trigger trg_profiles_updated_at
  before update on public.profiles
  for each row
  execute function public.set_updated_at_timestamp();

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_name text;
begin
  v_name := coalesce(
    nullif(trim(new.raw_user_meta_data ->> 'full_name'), ''),
    nullif(trim(new.raw_user_meta_data ->> 'name'), ''),
    nullif(split_part(coalesce(new.email, ''), '@', 1), ''),
    'Studio User'
  );

  insert into public.profiles (id, display_name, role)
  values (new.id, v_name, 'viewer')
  on conflict (id) do nothing;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row
  execute function public.handle_new_user();

-- Backfill any pre-existing auth.users rows safely (defaulting to viewer unless promoted by admin/SQL)
insert into public.profiles (id, display_name, role)
select
  u.id,
  coalesce(
    nullif(trim(u.raw_user_meta_data ->> 'full_name'), ''),
    nullif(split_part(coalesce(u.email, ''), '@', 1), ''),
    'Studio User'
  ),
  'viewer'
from auth.users u
on conflict (id) do nothing;

create or replace function public.current_user_role()
returns text
language sql
stable
security definer
set search_path = public
as $$
  select p.role
  from public.profiles p
  where p.id = auth.uid();
$$;

alter table public.profiles enable row level security;

drop policy if exists "profiles_select_self_or_admin" on public.profiles;
create policy "profiles_select_self_or_admin"
  on public.profiles
  for select
  to authenticated
  using ((select auth.uid()) = id or public.current_user_role() = 'admin');

drop policy if exists "profiles_update_self_display_name" on public.profiles;
create policy "profiles_update_self_display_name"
  on public.profiles
  for update
  to authenticated
  using ((select auth.uid()) = id)
  with check (
    (select auth.uid()) = id
    and role = (select p.role from public.profiles p where p.id = (select auth.uid()))
  );

drop policy if exists "profiles_admin_manage" on public.profiles;
create policy "profiles_admin_manage"
  on public.profiles
  for all
  to authenticated
  using (public.current_user_role() = 'admin')
  with check (public.current_user_role() = 'admin');

-- =====================================================================
-- 2. CONTENT PACKAGES SCHEMA UPGRADE (APPROVAL METADATA + STATUSES + OPTIMISTIC LOCKING)
-- =====================================================================
alter table public.content_packages
  add column if not exists approved_by uuid references auth.users(id) on delete set null,
  add column if not exists approved_at timestamptz,
  add column if not exists updated_at timestamptz not null default now(),
  add column if not exists version integer not null default 1;

create index if not exists idx_content_packages_approved_by
  on public.content_packages (approved_by);
create index if not exists idx_approvals_reviewer_id
  on public.approvals (reviewer_id);

drop trigger if exists trg_content_packages_updated_at on public.content_packages;
create trigger trg_content_packages_updated_at
  before update on public.content_packages
  for each row
  execute function public.set_updated_at_timestamp();

-- Replace inline status CHECK constraint with expanded status list
do $$
declare
  v_constraint record;
begin
  for v_constraint in
    select c.conname
    from pg_constraint c
    join pg_class t on t.oid = c.conrelid
    join pg_namespace n on n.oid = t.relnamespace
    where n.nspname = 'public'
      and t.relname = 'content_packages'
      and c.contype = 'c'
      and pg_get_constraintdef(c.oid) ilike '%status%'
  loop
    execute format('alter table public.content_packages drop constraint %I', v_constraint.conname);
  end loop;
end $$;

alter table public.content_packages
  add constraint content_packages_status_check
  check (
    status in (
      'drafting',
      'pending_review',
      'in_review',
      'changes_requested',
      'needs_attention',
      'approved',
      'rejected',
      'published'
    )
  );

-- =====================================================================
-- 3. PIPELINE RUNS TRACKING TABLE
-- =====================================================================
create table if not exists public.pipeline_runs (
  id uuid primary key default gen_random_uuid(),
  match_id uuid references public.matches(id) on delete set null,
  external_id text,
  workflow text not null,
  status text not null default 'queued'
    check (status in ('queued', 'running', 'succeeded', 'failed', 'needs_attention')),
  current_step text not null default 'queued',
  moments_created integer not null default 0,
  error text,
  started_at timestamptz not null default now(),
  finished_at timestamptz,
  updated_at timestamptz not null default now()
);

create index if not exists idx_pipeline_runs_match_id
  on public.pipeline_runs (match_id);
create index if not exists idx_pipeline_runs_external_id
  on public.pipeline_runs (external_id);
create index if not exists idx_pipeline_runs_started_at_desc
  on public.pipeline_runs (started_at desc);

drop trigger if exists trg_pipeline_runs_updated_at on public.pipeline_runs;
create trigger trg_pipeline_runs_updated_at
  before update on public.pipeline_runs
  for each row
  execute function public.set_updated_at_timestamp();

alter table public.pipeline_runs enable row level security;

drop policy if exists "Authenticated read pipeline_runs" on public.pipeline_runs;
create policy "Authenticated read pipeline_runs"
  on public.pipeline_runs
  for select
  to authenticated
  using (true);

drop policy if exists "Reviewer write pipeline_runs" on public.pipeline_runs;
create policy "Reviewer write pipeline_runs"
  on public.pipeline_runs
  for all
  to authenticated
  using (public.current_user_role() in ('admin', 'reviewer'))
  with check (public.current_user_role() in ('admin', 'reviewer'));

do $$
begin
  if not exists (
    select 1
    from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'pipeline_runs'
  ) then
    alter publication supabase_realtime add table public.pipeline_runs;
  end if;
end $$;

-- =====================================================================
-- 4. ENSURE RLS ENABLED ON EVERY TABLE & STRICT RBAC POLICIES
-- =====================================================================
alter table public.matches enable row level security;
alter table public.sponsors enable row level security;
alter table public.playbook_chunks enable row level security;
alter table public.content_packages enable row level security;
alter table public.package_moments enable row level security;
alter table public.post_variants enable row level security;
alter table public.compliance_checks enable row level security;
alter table public.grounded_claims enable row level security;
alter table public.design_briefs enable row level security;
alter table public.approvals enable row level security;
alter table public.publish_log enable row level security;
alter table public.audit_log enable row level security;
alter table public.outbox_events enable row level security;
alter table public.profiles enable row level security;
alter table public.pipeline_runs enable row level security;

-- Drop unsafe/permissive policies from v1
drop policy if exists "Reviewer insert approvals" on public.approvals;
drop policy if exists "approvals_reviewer_insert" on public.approvals;
drop policy if exists "approvals_reviewer_update" on public.approvals;
drop policy if exists "approvals_reviewer_delete" on public.approvals;
drop policy if exists "Authenticated write sponsors" on public.sponsors;
drop policy if exists "Authenticated insert audit_log" on public.audit_log;

-- Approvals: only admin/reviewer can insert/update/delete; viewers are read-only
create policy "approvals_reviewer_insert"
  on public.approvals
  for insert
  to authenticated
  with check (
    public.current_user_role() in ('admin', 'reviewer')
    and (reviewer_id is null or reviewer_id = (select auth.uid()))
  );

create policy "approvals_reviewer_update"
  on public.approvals
  for update
  to authenticated
  using (public.current_user_role() in ('admin', 'reviewer'))
  with check (public.current_user_role() in ('admin', 'reviewer'));

create policy "approvals_reviewer_delete"
  on public.approvals
  for delete
  to authenticated
  using (
    public.current_user_role() = 'admin'
    or (
      public.current_user_role() = 'reviewer'
      and reviewer_id = (select auth.uid())
    )
  );

-- Content packages & post variants: only admin/reviewer can update
drop policy if exists "content_packages_reviewer_update" on public.content_packages;
create policy "content_packages_reviewer_update"
  on public.content_packages
  for update
  to authenticated
  using (public.current_user_role() in ('admin', 'reviewer'))
  with check (public.current_user_role() in ('admin', 'reviewer'));

drop policy if exists "post_variants_reviewer_update" on public.post_variants;
create policy "post_variants_reviewer_update"
  on public.post_variants
  for update
  to authenticated
  using (public.current_user_role() in ('admin', 'reviewer'))
  with check (public.current_user_role() in ('admin', 'reviewer'));

-- Sponsors: only admin/reviewer can write; authenticated can read
drop policy if exists "sponsors_reviewer_insert" on public.sponsors;
create policy "sponsors_reviewer_insert"
  on public.sponsors
  for insert
  to authenticated
  with check (public.current_user_role() in ('admin', 'reviewer'));

drop policy if exists "sponsors_reviewer_update" on public.sponsors;
create policy "sponsors_reviewer_update"
  on public.sponsors
  for update
  to authenticated
  using (public.current_user_role() in ('admin', 'reviewer'))
  with check (public.current_user_role() in ('admin', 'reviewer'));

drop policy if exists "sponsors_reviewer_delete" on public.sponsors;
create policy "sponsors_reviewer_delete"
  on public.sponsors
  for delete
  to authenticated
  using (public.current_user_role() in ('admin', 'reviewer'));

-- Audit log: insert only by admin/reviewer (or service_role)
drop policy if exists "audit_log_reviewer_insert" on public.audit_log;
create policy "audit_log_reviewer_insert"
  on public.audit_log
  for insert
  to authenticated
  with check (public.current_user_role() in ('admin', 'reviewer'));

-- Publish log: only admin/reviewer (plus existing DB trigger requiring named human approval)
drop policy if exists "publish_log_reviewer_insert" on public.publish_log;
create policy "publish_log_reviewer_insert"
  on public.publish_log
  for insert
  to authenticated
  with check (public.current_user_role() in ('admin', 'reviewer'));

-- Ensure privilege grants work cleanly without bypassing RLS
grant select on all tables in schema public to authenticated;
grant insert, update, delete on public.approvals, public.content_packages, public.post_variants, public.sponsors, public.pipeline_runs, public.publish_log, public.profiles to authenticated;
grant insert on public.audit_log to authenticated;
grant all on all tables in schema public to service_role;

-- =====================================================================
-- 5. TRANSACTIONAL APPROVAL DECISION RPC (WITH OPTIMISTIC LOCKING)
-- =====================================================================
create or replace function public.decide_content_package(
  p_package_id uuid,
  p_decision text,
  p_reviewer_id uuid,
  p_reviewer_name text,
  p_reviewer_role text,
  p_comment text default '',
  p_expected_version integer default null,
  p_admin_override boolean default false,
  p_override_reason text default null
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_pkg public.content_packages%rowtype;
  v_compliance_passed boolean;
  v_prev_status text;
  v_new_status text;
  v_new_version integer;
  v_now timestamptz := now();
  v_approval public.approvals%rowtype;
  v_effective_comment text := trim(coalesce(p_comment, ''));
begin
  if p_reviewer_role not in ('admin', 'reviewer') then
    raise exception 'FORBIDDEN_ROLE: Only reviewer or admin accounts can decide packages.'
      using errcode = '42501';
  end if;

  if p_reviewer_name is null or length(trim(p_reviewer_name)) < 2 then
    raise exception 'INVALID_REVIEWER: Named reviewer is required.'
      using errcode = '22023';
  end if;

  if p_decision not in ('approved', 'changes_requested', 'rejected') then
    raise exception 'INVALID_DECISION: Unknown decision %', p_decision
      using errcode = '22023';
  end if;

  if p_decision in ('changes_requested', 'rejected') and length(v_effective_comment) < 3 then
    raise exception 'COMMENT_REQUIRED: A comment or reason of at least 3 characters is required.'
      using errcode = '22023';
  end if;

  select *
  into v_pkg
  from public.content_packages
  where id = p_package_id
  for update;

  if not found then
    raise exception 'NOT_FOUND: Content package % does not exist.', p_package_id
      using errcode = 'P0002';
  end if;

  v_prev_status := v_pkg.status;

  if p_expected_version is not null and v_pkg.version <> p_expected_version then
    raise exception 'OPTIMISTIC_LOCK_CONFLICT: Package was already updated by another reviewer (expected v%, actual v%).',
      p_expected_version, v_pkg.version
      using errcode = '40001';
  end if;

  if v_prev_status in ('approved', 'published', 'rejected') then
    raise exception 'INVALID_TRANSITION: Package is already finalized in status %.', v_prev_status
      using errcode = 'P0001';
  end if;

  if p_decision = 'approved' then
    select cc.passed
    into v_compliance_passed
    from public.compliance_checks cc
    where cc.package_id = p_package_id
    order by cc.checked_at desc
    limit 1;

    if v_compliance_passed is false then
      if not (
        p_reviewer_role = 'admin'
        and p_admin_override is true
        and length(trim(coalesce(p_override_reason, ''))) >= 5
      ) then
        raise exception 'COMPLIANCE_FAILED: Package failed compliance checks; an admin override with a recorded reason (min 5 chars) is required.'
          using errcode = 'P0001';
      end if;
      v_effective_comment := format(
        '[ADMIN OVERRIDE: %s] %s',
        trim(p_override_reason),
        coalesce(nullif(v_effective_comment, ''), 'Approved via admin override')
      );
    elsif v_effective_comment = '' then
      v_effective_comment := 'Approved in Portal';
    end if;
  end if;

  v_new_status := case p_decision
    when 'approved' then 'approved'
    when 'changes_requested' then 'changes_requested'
    else 'rejected'
  end;

  v_new_version := v_pkg.version + 1;

  insert into public.approvals (
    package_id,
    reviewer_id,
    reviewer_name,
    decision,
    comment,
    decided_at
  )
  values (
    p_package_id,
    p_reviewer_id,
    trim(p_reviewer_name),
    p_decision,
    v_effective_comment,
    v_now
  )
  returning * into v_approval;

  update public.content_packages
  set
    status = v_new_status,
    version = v_new_version,
    updated_at = v_now,
    approved_by = case when p_decision = 'approved' then p_reviewer_id else approved_by end,
    approved_at = case when p_decision = 'approved' then v_now else approved_at end
  where id = p_package_id;

  insert into public.audit_log (
    actor,
    action,
    entity,
    entity_id,
    meta,
    at
  )
  values (
    trim(p_reviewer_name),
    'approval.' || p_decision,
    'content_packages',
    p_package_id,
    jsonb_build_object(
      'reviewer_id', p_reviewer_id,
      'reviewer_role', p_reviewer_role,
      'previous_status', v_prev_status,
      'new_status', v_new_status,
      'version', v_new_version,
      'comment', v_effective_comment,
      'admin_override', p_admin_override,
      'override_reason', nullif(trim(coalesce(p_override_reason, '')), ''),
      'channel', 'Nexus Studio Portal'
    ),
    v_now
  );

  return jsonb_build_object(
    'approval', to_jsonb(v_approval),
    'previousStatus', v_prev_status,
    'packageStatus', v_new_status,
    'version', v_new_version,
    'approvedBy', case when p_decision = 'approved' then p_reviewer_id else v_pkg.approved_by end,
    'approvedAt', case when p_decision = 'approved' then v_now else v_pkg.approved_at end
  );
end;
$$;

grant execute on function public.decide_content_package(uuid, text, uuid, text, text, text, integer, boolean, text)
  to authenticated, service_role;
