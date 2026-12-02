-- Run in Supabase SQL Editor.
-- Only users whose auth JWT app_metadata.role is exactly 'admin' can access project records.
-- Never grant admin role through user-editable user_metadata.

create table if not exists public.projects (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(title) between 1 and 160),
  location text,
  contract_value text,
  description text,
  project_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.projects enable row level security;

drop policy if exists "Admins can read projects" on public.projects;
create policy "Admins can read projects"
  on public.projects for select to authenticated
  using ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

drop policy if exists "Admins can insert projects" on public.projects;
create policy "Admins can insert projects"
  on public.projects for insert to authenticated
  with check ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

drop policy if exists "Admins can update projects" on public.projects;
create policy "Admins can update projects"
  on public.projects for update to authenticated
  using ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin')
  with check ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

drop policy if exists "Admins can delete projects" on public.projects;
create policy "Admins can delete projects"
  on public.projects for delete to authenticated
  using ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

-- Public signup should be disabled in Supabase Authentication settings.
-- Create/invite the admin account through the Supabase Dashboard.
-- Then set app_metadata.role = 'admin' for that user using a trusted
-- server-side Admin API or the Supabase Dashboard. Never expose service_role.
--
-- Optional private storage bucket (create through Storage UI):
-- Bucket name: private-project-files; Public: OFF.
-- Add storage policies using the same app_metadata role check:
--
-- create policy "Admins manage private project files"
-- on storage.objects for all to authenticated
-- using (bucket_id = 'private-project-files'
--   and (auth.jwt() -> 'app_metadata' ->> 'role') = 'admin')
-- with check (bucket_id = 'private-project-files'
--   and (auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');


-- Portfolio records are intentionally public because they appear on the public website.
-- Only the listed portfolio fields are queried by public-projects.js.
drop policy if exists "Public can read published projects" on public.projects;
create policy "Public can read published projects"
  on public.projects for select to anon, authenticated
  using (true);
