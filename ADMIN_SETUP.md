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

## 2. Create the public image bucket
In Supabase → Storage, create a bucket named exactly `portfolio-project-images` and set it to **Public**. Set a 5 MB file size limit and allow only image/jpeg, image/png, and image/webp if the dashboard offers those controls.

Only upload images you have permission to publish. Do not upload confidential client drawings, private project documents, or personal data to this public bucket.

## 3. Create the database table and policies
Open Supabase SQL Editor and run all of `supabase/schema.sql`. The script adds the fields used by the enhanced dashboard and creates database and Storage policies. The image bucket must exist before you run the script.

## 4. Create and authorize the administrator
1. Disable public signups in Supabase Authentication settings.
2. Create/invite your own administrator user through the Supabase Dashboard.
3. In SQL Editor, assign the admin role to your account by replacing the email below with the exact email you used to sign up:

```sql
update auth.users
set raw_app_meta_data = coalesce(raw_app_meta_data, '{}'::jsonb)
  || '{"role":"admin"}'::jsonb
where email = 'YOUR_ADMIN_EMAIL';
```

4. Confirm the query updated exactly one user. Never assign this role through user-editable `user_metadata`.
5. Configure the Supabase Auth Site URL and allowed redirect URLs for your deployed portfolio domain.
6. Sign out and sign in again at `/admin.html` so the new role is included in the session token.

Never share passwords, service-role keys, or secret keys through GitHub or chat.

## 5. Deploy and test
Commit/push these files to the branch you intend to publish. GitHub Pages can serve the static admin files; ensure HTTPS is enabled.

Before production, test that anonymous visitors can read only published projects and public cover images, while non-admin users cannot create, edit, or delete records or upload files. Keep RLS enabled.

## Important
The public image bucket is intentionally readable by everyone. Project records are publicly readable only when `is_published = true`. Do not store confidential documents in the public bucket. Use a private bucket with separate access controls if confidential files are ever needed.