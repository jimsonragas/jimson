-- Grant authenticated users table-level SELECT permission.
-- RLS still restricts which authenticated users can read rows to admins only.
grant select on table public.portfolio_analytics_events to authenticated;
