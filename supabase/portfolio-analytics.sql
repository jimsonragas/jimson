-- Optional lightweight portfolio analytics. Run once in Supabase SQL Editor.
create table if not exists public.portfolio_analytics_events (
  id bigint generated always as identity primary key,
  event_name text not null check (event_name in ('page_view','project_interaction')),
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
alter table public.portfolio_analytics_events enable row level security;
grant insert on public.portfolio_analytics_events to anon, authenticated;
grant usage, select on sequence public.portfolio_analytics_events_id_seq to anon, authenticated;
drop policy if exists "Anyone can record portfolio analytics" on public.portfolio_analytics_events;
create policy "Anyone can record portfolio analytics"
on public.portfolio_analytics_events for insert to anon, authenticated
with check (
  event_name in ('page_view','project_interaction')
  and jsonb_typeof(details) = 'object'
);
