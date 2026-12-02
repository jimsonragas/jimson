# Admin dashboard setup

This repository now includes a Supabase-backed admin area at `/admin.html`.

## What it does
- Authenticates an existing administrator using Supabase Auth email/password.
- Requires the signed-in user's JWT `app_metadata.role` to equal `admin`.
- Supports creating, editing, listing, and deleting portfolio project records.
- Uses Supabase Row Level Security (RLS) as the actual database authorization boundary.

## 1. Create a Supabase project
Create a project at https://supabase.com/dashboard. In Project Settings → API, copy the Project URL and the publishable key (or legacy anon key).

Edit `supabase-config.js`:
- Set `url` to your project URL.
- Set `anonKey` to the publishable/anon key.

The publishable/anon key is designed to be used in a browser. It is not an admin credential. **Never place a service_role or secret key in this repository.**

## 2. Create the database table and policies
Open Supabase SQL Editor and run the contents of `supabase/schema.sql`.

RLS must remain enabled. Do not add permissive policies such as unrestricted access to anon or authenticated users.

## 3. Create and authorize the administrator
1. In Supabase Authentication settings, disable public signups.
2. Create/invite your own administrator user through the Supabase Dashboard.
3. Assign `role: admin` to that user's **app_metadata** using a trusted administrative mechanism. Do not use user-editable `user_metadata` for authorization.
4. Sign in at your deployed site's `/admin.html`.

Do not send passwords, service-role keys, or secret keys through GitHub issues, commits, or chat.

## 4. Deploy
Commit/push these files to the branch you intend to publish. GitHub Pages can serve the static admin files. Ensure HTTPS is enabled.

## Important limitations
- The dashboard currently manages project records in Supabase; it does not yet update the existing hard-coded project cards in `index.html`.
- The current Formspree contact form is unchanged. Contact submissions are not yet imported into the dashboard.
- The optional private storage bucket is not created automatically. Create it as a private bucket in Supabase Storage and add appropriately scoped policies before uploading confidential documents.
- Do not store confidential client drawings or personal data in a public bucket or public Git repository.
- A browser-only app cannot safely use the Supabase service-role key. All sensitive authorization must be enforced by RLS or trusted server-side code.

## Before production
- Configure the Supabase Auth site URL and allowed redirect URLs for your GitHub Pages domain.
- Set password and email confirmation policies appropriate to your use.
- Review Auth rate limits and enable MFA for the administrator if available.
- Test that anonymous users and authenticated non-admin users cannot read or modify `public.projects`.
- Review your Formspree spam settings separately.
