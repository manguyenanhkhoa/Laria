# Laria Real Estate

React + TypeScript + Vite frontend with Supabase Auth/Postgres foundation.

## Required services
Create a Supabase project. The application uses:
- Supabase Auth (email/password; no public sign-up).
- Postgres tables: `profiles`, `projects`, `public_listings`, `activity_logs`.
- Row Level Security for roles and permissions.
- Private Storage bucket: `laria-property-media`.

## Setup
1. In Supabase SQL Editor, run `supabase/schema.sql`.
2. In Supabase Authentication settings, disable public sign-ups. Create the first admin user manually in Authentication → Users.
3. Run the bootstrap SQL comments at the bottom of `supabase/schema.sql`, replacing `YOUR_ADMIN_EMAIL` with that user's email. This creates/activates the admin profile and grants all permissions.
4. Copy `.env.example` to `.env.local` and set:
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY` (publishable/anon key only; never put service_role key in the browser)
5. In Vercel → Project → Settings → Environment Variables, add the same two variables for Production, Preview and Development, then redeploy.
6. Install and build:
   ```bash
   npm install
   npm run build
   ```

## Permissions
The profile's `permissions` array supports:
- `projects.view`
- `projects.create`
- `projects.edit`
- `rooms.update`
- `public.manage`
- `accounts.manage`
- `internal.view`
- `drive.sync`

Admin role bypasses individual permission checks. New users must be created by an administrator in Supabase Auth and then receive an active profile row and explicit permissions. There is no public registration route.

## Current implementation status
- Login page and Supabase email/password authentication are wired.
- `/admin/*` and `/staff/*` are protected by authentication and the `projects.view` permission.
- RLS schema and private media bucket policies are included.
- Supabase credentials and database schema must be configured before login can work.
- The existing project editor still uses the current frontend project-state layer; migration of all project CRUD, permission-aware account management, public safe-data projection, audit logging and Drive/R2 media sync remains the next implementation phase. Do not treat the existing local project data as a shared production database yet.

## Routes
- `/` — public website
- `/login` — internal login
- `/staff` — sales workspace (requires login and `projects.view`)
- `/admin` — admin workspace (requires login and `projects.view`)

## Security
Never expose a Supabase `service_role` key in Vite environment variables. Never store owner phone numbers, HT labels, commissions, exact private addresses, or Drive links in public listing payloads. Publish only curated data through `public_listings.public_data`.
