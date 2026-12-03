-- Run once after portfolio-analytics.sql. Grants analytics reads to admin role only.
create policy "Admins can read portfolio analytics"
on public.portfolio_analytics_events
for select
to authenticated
using ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');
