-- One-time migration: import the three projects that were previously hardcoded in index.html.
-- Safe to run more than once: existing titles are skipped.
-- Existing image files remain in the GitHub repository and are referenced by their GitHub Pages URLs.

insert into public.projects
  (title, category, project_status, location, contract_value, description, project_url, image_url, is_published)
select
  v.title, v.category, 'Completed', v.location, v.contract_value,
  v.description, v.project_url, v.image_url, true
from (values
  (
    'Construction of Tagum Fish Market',
    'Building',
    'Tagum City, Davao del Norte, Philippines',
    '₱137 Million',
    'The Construction of the Tagum Fish Market involved the development of a modern public market designed to provide a clean, safe, and efficient trading environment.',
    'https://drive.google.com/drive/folders/1Fq4X-Lq5FELnvTpiNElVuP2yhm6GqEfz?usp=drive_link',
    'https://jimsonragas.github.io/jimson/project%201.png'
  ),
  (
    'Two-Storey 12-Classroom School Building',
    'Building',
    'Tagbina, Surigao del Sur, Philippines',
    '₱50 Million',
    'Construction of a comprehensive educational facility designed to provide a safe, functional, and modern learning environment. Included structural engineering, safety measures, and coordination with local stakeholders.',
    'https://drive.google.com/drive/folders/1hmarkZ-xnT20IDcmm_RgtCBkUsoYRFSN?usp=drive_link',
    'https://jimsonragas.github.io/jimson/project%202.png'
  ),
  (
    'Design & Construction of Multi-Purpose Building',
    'Building',
    'Santo Tomas, Davao del Norte, Philippines',
    '₱2.27 Million',
    'Modern commercial facility designed for warehousing, logistics, and retail operations. Project encompassed site development, structural design, and complete architectural coordination.',
    'https://drive.google.com/drive/folders/1gUEROHF4FoARd0IFHk6UIOKiojgiTsIt?usp=drive_link',
    'https://jimsonragas.github.io/jimson/project%203.png'
  )
) as v(title, category, location, contract_value, description, project_url, image_url)
where not exists (
  select 1 from public.projects p where lower(trim(p.title)) = lower(trim(v.title))
);
