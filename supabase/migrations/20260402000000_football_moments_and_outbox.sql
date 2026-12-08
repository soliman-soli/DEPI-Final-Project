-- Real Past Football Moments + Portal-Only Outbox Events + moment-images Storage Bucket
create table if not exists public.package_moments (
  id uuid primary key default gen_random_uuid(),
  package_id uuid not null references public.content_packages(id) on delete cascade,
  match_id uuid not null references public.matches(id) on delete cascade,
  kind text not null,
  minute int,
  title text,
  importance int,
  facts jsonb not null default '[]'::jsonb,
  image_url text,
  image_prompt text,
  scheduled_for timestamptz,
  moment jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists idx_package_moments_package_id
  on public.package_moments (package_id);

create index if not exists idx_package_moments_match_scheduled
  on public.package_moments (match_id, scheduled_for);

alter table public.package_moments enable row level security;

create policy "Portal read package_moments"
  on public.package_moments
  for select
  to authenticated, anon
  using (true);

create table if not exists public.outbox_events (
  id uuid primary key default gen_random_uuid(),
  type text not null check (type in ('social.post', 'alert', 'agent.reply')),
  thread_id text,
  package_id text,
  payload jsonb not null,
  simulated boolean not null default true,
  created_at timestamptz not null default now()
);

create index if not exists idx_outbox_events_created_at
  on public.outbox_events (created_at desc);

create index if not exists idx_outbox_events_package_id
  on public.outbox_events (package_id);

create index if not exists idx_outbox_events_type
  on public.outbox_events (type);

alter table public.outbox_events enable row level security;

create policy "Portal read outbox_events"
  on public.outbox_events
  for select
  to authenticated, anon
  using (true);

-- Storage bucket for AI-generated moment illustrations (public-read, service-role write)
insert into storage.buckets (id, name, public)
values ('moment-images', 'moment-images', true)
on conflict (id) do update set public = true;

drop policy if exists "Public read moment-images bucket" on storage.objects;
create policy "Public read moment-images bucket"
  on storage.objects
  for select
  to anon, authenticated
  using (bucket_id = 'moment-images');

alter publication supabase_realtime add table public.package_moments;
alter publication supabase_realtime add table public.outbox_events;
