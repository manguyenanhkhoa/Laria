-- Laria production foundation (Supabase Postgres + Auth + Storage)
create extension if not exists pgcrypto;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null,
  display_name text not null default '',
  role text not null default 'sale' check (role in ('admin','staff','sale')),
  permissions text[] not null default '{}',
  active boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create or replace function public.is_laria_admin()
returns boolean language sql stable security definer set search_path=public
as $$ select exists(select 1 from public.profiles p where p.id=auth.uid() and p.active and p.role='admin') $$;

create or replace function public.has_laria_permission(required_permission text)
returns boolean language sql stable security definer set search_path=public
as $$ select exists(select 1 from public.profiles p where p.id=auth.uid() and p.active and (p.role='admin' or required_permission=any(p.permissions))) $$;

alter table public.profiles enable row level security;
drop policy if exists "profile read self or admin" on public.profiles;
create policy "profile read self or admin" on public.profiles for select to authenticated
using (id=auth.uid() or public.is_laria_admin());
drop policy if exists "admin update profiles" on public.profiles;
create policy "admin update profiles" on public.profiles for update to authenticated
using (public.is_laria_admin()) with check (public.is_laria_admin());

create table if not exists public.projects (
  id text primary key,
  data jsonb not null,
  is_public boolean not null default false,
  updated_by uuid references auth.users(id),
  updated_at timestamptz not null default now()
);
alter table public.projects enable row level security;
drop policy if exists "staff read projects" on public.projects;
create policy "staff read projects" on public.projects for select to authenticated
using (public.has_laria_permission('projects.view'));
drop policy if exists "staff create projects" on public.projects;
create policy "staff create projects" on public.projects for insert to authenticated
with check (public.has_laria_permission('projects.create'));
drop policy if exists "staff update projects" on public.projects;
create policy "staff update projects" on public.projects for update to authenticated
using (public.has_laria_permission('projects.edit') or public.has_laria_permission('rooms.update') or public.has_laria_permission('public.manage'))
with check (public.has_laria_permission('projects.edit') or public.has_laria_permission('rooms.update') or public.has_laria_permission('public.manage'));

-- Public endpoint exposes only an explicitly curated public_data payload.
create table if not exists public.public_listings (
  project_id text primary key references public.projects(id) on delete cascade,
  public_data jsonb not null,
  published boolean not null default false,
  updated_at timestamptz not null default now()
);
alter table public.public_listings enable row level security;
drop policy if exists "anyone read published listings" on public.public_listings;
create policy "anyone read published listings" on public.public_listings for select to anon, authenticated
using (published=true);

create table if not exists public.activity_logs (
  id bigint generated always as identity primary key,
  actor_id uuid references auth.users(id),
  action text not null,
  entity_type text not null,
  entity_id text,
  details jsonb not null default '{}',
  created_at timestamptz not null default now()
);
alter table public.activity_logs enable row level security;
drop policy if exists "staff read activity" on public.activity_logs;
create policy "staff read activity" on public.activity_logs for select to authenticated
using (public.has_laria_permission('accounts.manage') or public.has_laria_permission('projects.view'));
drop policy if exists "authenticated insert activity" on public.activity_logs;
create policy "authenticated insert activity" on public.activity_logs for insert to authenticated
with check (actor_id=auth.uid());

insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values ('laria-property-media','laria-property-media',false,20971520,array['image/jpeg','image/png','image/webp','image/avif','video/mp4','video/quicktime'])
on conflict (id) do nothing;

drop policy if exists "staff read property media" on storage.objects;
create policy "staff read property media" on storage.objects for select to authenticated
using (bucket_id='laria-property-media' and public.has_laria_permission('projects.view'));
drop policy if exists "staff upload property media" on storage.objects;
create policy "staff upload property media" on storage.objects for insert to authenticated
with check (bucket_id='laria-property-media' and public.has_laria_permission('projects.edit'));
drop policy if exists "staff update property media" on storage.objects;
create policy "staff update property media" on storage.objects for update to authenticated
using (bucket_id='laria-property-media' and public.has_laria_permission('projects.edit'))
with check (bucket_id='laria-property-media' and public.has_laria_permission('projects.edit'));

-- Bootstrap: create the first Auth user in Supabase Dashboard, then run:
-- update public.profiles set active=true, role='admin',
-- permissions=array['projects.view','projects.create','projects.edit','rooms.update','public.manage','accounts.manage','internal.view','drive.sync']
-- where email='YOUR_ADMIN_EMAIL';
-- New Auth users need a profile row. Insert it manually in SQL editor:
-- insert into public.profiles(id,email,display_name,role,permissions,active)
-- select id,email,'Admin đầu tiên','admin',array['projects.view','projects.create','projects.edit','rooms.update','public.manage','accounts.manage','internal.view','drive.sync'],true
-- from auth.users where email='YOUR_ADMIN_EMAIL'
-- on conflict(id) do update set role='admin',active=true,permissions=excluded.permissions;

-- Public, watermarked derivatives only. Keep original photos in private laria-property-media.
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values ('laria-public-media','laria-public-media',true,12582912,array['image/jpeg','image/png','image/webp','image/avif'])
on conflict (id) do update set public=true,file_size_limit=excluded.file_size_limit,allowed_mime_types=excluded.allowed_mime_types;

drop policy if exists "laria staff upload public derivatives" on storage.objects;
create policy "laria staff upload public derivatives" on storage.objects for insert to authenticated
with check (bucket_id='laria-public-media' and public.has_laria_permission('projects.edit'));
drop policy if exists "laria staff update public derivatives" on storage.objects;
create policy "laria staff update public derivatives" on storage.objects for update to authenticated
using (bucket_id='laria-public-media' and public.has_laria_permission('projects.edit'))
with check (bucket_id='laria-public-media' and public.has_laria_permission('projects.edit'));
drop policy if exists "laria staff delete public derivatives" on storage.objects;
create policy "laria staff delete public derivatives" on storage.objects for delete to authenticated
using (bucket_id='laria-public-media' and public.has_laria_permission('projects.edit'));
