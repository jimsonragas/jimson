-- Run once in Supabase SQL Editor to enable the Featured Project toggle.
alter table public.projects
  add column if not exists is_featured boolean not null default false;
