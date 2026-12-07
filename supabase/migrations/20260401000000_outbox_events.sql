-- Append-only outbox events for Team Chat (Slack preview) and Social Preview (X / Instagram / LinkedIn)
create table if not exists public.outbox_events (
  id uuid primary key default gen_random_uuid(),
  type text not null check (type in ('slack.message', 'slack.update', 'slack.thread_reply', 'social.post')),
  channel text,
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

-- Read access for authenticated reviewers and anon demo preview; inserts restricted to service_role (bypasses RLS)
create policy "Public demo and authenticated read outbox_events"
  on public.outbox_events
  for select
  to authenticated, anon
  using (true);

-- Explicitly block client-side updates and deletes to keep outbox_events strictly append-only
alter publication supabase_realtime add table public.outbox_events;
