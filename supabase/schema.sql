-- Run in Supabase SQL Editor. Safe to re-run.
-- Admin role must be assigned in auth.users.app_metadata by a trusted admin.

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

-- Additive migration for the enhanced dashboard.
alter table public.projects add column if not exists category text not null default 'Other';
alter table public.projects add column if not exists project_status text not null default 'Completed';
alter table public.projects add column if not exists image_url text;
alter table public.projects add column if not exists is_published boolean not null default true;
alter table public.projects add column if not exists is_featured boolean not null default false;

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

-- Public visitors can only see published records. Admins can also see drafts.
drop policy if exists "Public can read published projects" on public.projects;
create policy "Public can read published projects"
  on public.projects for select to anon, authenticated
  using (is_published = true);

-- Create a PUBLIC bucket named portfolio-project-images in Supabase Storage.
-- Store only approved portfolio photos here, never confidential plans or client data.
-- Run the policies below after creating the bucket in the Storage dashboard.
drop policy if exists "Public can view portfolio project images" on storage.objects;
create policy "Public can view portfolio project images"
  on storage.objects for select to anon, authenticated
  using (bucket_id = 'portfolio-project-images');

drop policy if exists "Admins can upload portfolio project images" on storage.objects;
create policy "Admins can upload portfolio project images"
  on storage.objects for insert to authenticated
  with check (bucket_id = 'portfolio-project-images'
    and (auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

drop policy if exists "Admins can update portfolio project images" on storage.objects;
create policy "Admins can update portfolio project images"
  on storage.objects for update to authenticated
  using (bucket_id = 'portfolio-project-images'
    and (auth.jwt() -> 'app_metadata' ->> 'role') = 'admin')
  with check (bucket_id = 'portfolio-project-images'
    and (auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

drop policy if exists "Admins can delete portfolio project images" on storage.objects;
create policy "Admins can delete portfolio project images"
  on storage.objects for delete to authenticated
  using (bucket_id = 'portfolio-project-images'
    and (auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

-- Disable public signups in Authentication settings. Never use user_metadata
-- for admin authorization. Never expose the service_role key in browser code.