-- Apply in Supabase SQL Editor before using the additional-photo gallery.
-- Stores public URLs for supplementary project images; the existing image_url remains the cover.
alter table public.projects
  add column if not exists gallery_images text[] not null default '{}';

comment on column public.projects.gallery_images is
  'Optional ordered list of public URLs for additional project gallery images.';
