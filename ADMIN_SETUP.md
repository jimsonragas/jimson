# Admin dashboard setup

The portfolio admin area is available at `/admin.html` and uses Supabase Auth, Database, and Storage.

## Features
- Administrator email/password login; the signed-in user's JWT `app_metadata.role` must equal `admin`.
- Create, edit, list, publish, unpublish, and delete project records.
- Project categories, status, location, contract value, description, and external project-file link.
- Upload a JPG, PNG, or WebP cover image (maximum 5 MB) to Supabase Storage.
- Public portfolio displays only projects marked as published.

## 1. Create and configure Supabase
Create a project at https://supabase.com/dashboard. Copy the Project URL and publishable key (or legacy anon key) from Project Settings → API, then set them in `supabase-config.js`.

The publishable/anon key is intended for browser use. Never put a service_role or secret key in this repository.

## 2. Create the database table and policies
Open Supabase SQL Editor and run all of `supabase/schema.sql`. The script adds the fields used by the enhanced dashboard and creates Row Level Security policies.

## 3. Create the image bucket
In Supabase → Storage, create a bucket named exactly `portfolio-project-images` and set it to **Public**. Set a 5 MB file size limit and allow only image/jpeg, image/png, and image/webp if the dashboard offers those controls.

Then run the Storage policy statements in `supabase/schema.sql` (they are included at the bottom). Public read access is intentional for portfolio cover images; uploads, updates, and deletes require the admin role.

Only upload images you have permission to publish. Do not upload confidential client drawings, private project documents, or personal data to this public bucket. Use an appropriately secured private storage solution for confidential files.

## 4. Create and authorize the administrator
1. Disable public signups in Supabase Authentication settings.
2. Create/invite your own administrator user through the Supabase Dashboard.
3. Assign `role: admin` to the user's **app_metadata** using a trusted administrative mechanism. Do not use user-editable `user_metadata` for authorization.
4. Configure the Supabase Auth Site URL and allowed redirect URLs for your deployed portfolio domain.
5. Sign in at `/admin.html`.

Never share passwords, service-role keys, or secret keys through GitHub or chat.

## 5. Deploy and test
Commit/push these files to the branch you intend to publish. GitHub Pages can serve the static admin files; ensure HTTPS is enabled.

Before production, test that anonymous visitors can read only published projects and public cover images, while non-admin users cannot create, edit, or delete records or upload files. Keep RLS enabled.