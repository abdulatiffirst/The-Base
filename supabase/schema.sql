-- The Base Supabase schema
-- Run this file in Supabase Dashboard > SQL Editor.
-- Then create an administrator in Authentication > Users.

create extension if not exists pgcrypto;

create or replace function public.slugify(value text)
returns text
language sql
immutable
as $$
  select trim(both '-' from regexp_replace(lower(trim(value)), '[^a-z0-9]+', '-', 'g'));
$$;

create table if not exists public.resource_types (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text generated always as (public.slugify(name)) stored,
  icon text not null default 'bookmark',
  created_at timestamptz not null default now(),
  unique (slug)
);

create table if not exists public.tags (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text generated always as (public.slugify(name)) stored,
  created_at timestamptz not null default now(),
  unique (slug)
);

create table if not exists public.resources (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  url text not null check (url ~* '^https?://'),
  type_id uuid not null references public.resource_types(id) on delete restrict,
  image_path text,
  is_public boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.resource_tags (
  resource_id uuid not null references public.resources(id) on delete cascade,
  tag_id uuid not null references public.tags(id) on delete cascade,
  primary key (resource_id, tag_id)
);

create or replace function public.touch_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists resources_touch_updated_at on public.resources;
create trigger resources_touch_updated_at before update on public.resources
for each row execute function public.touch_updated_at();

insert into public.resource_types (name, icon) values
  ('YouTube Video', 'youtube'), ('YouTube Channel', 'youtube'), ('Website', 'globe'), ('File', 'file'), ('Person', 'user')
on conflict (slug) do nothing;

insert into public.tags (name) values
  ('Design'), ('Thinking'), ('Tools'), ('Writing'), ('Research'), ('Learning'), ('Creative practice'), ('Reference')
on conflict (slug) do nothing;

alter table public.resource_types enable row level security;
alter table public.tags enable row level security;
alter table public.resources enable row level security;
alter table public.resource_tags enable row level security;

drop policy if exists "Public can read resource types" on public.resource_types;
create policy "Public can read resource types" on public.resource_types for select using (true);
drop policy if exists "Admins manage resource types" on public.resource_types;
create policy "Admins manage resource types" on public.resource_types for all to authenticated using (true) with check (true);

drop policy if exists "Public can read tags" on public.tags;
create policy "Public can read tags" on public.tags for select using (true);
drop policy if exists "Admins manage tags" on public.tags;
create policy "Admins manage tags" on public.tags for all to authenticated using (true) with check (true);

drop policy if exists "Public can read public resources" on public.resources;
create policy "Public can read public resources" on public.resources for select using (is_public = true or auth.role() = 'authenticated');
drop policy if exists "Admins manage resources" on public.resources;
create policy "Admins manage resources" on public.resources for all to authenticated using (true) with check (true);

drop policy if exists "Public can read public resource tags" on public.resource_tags;
create policy "Public can read public resource tags" on public.resource_tags for select using (
  exists (select 1 from public.resources r where r.id = resource_id and (r.is_public = true or auth.role() = 'authenticated'))
);
drop policy if exists "Admins manage resource tags" on public.resource_tags;
create policy "Admins manage resource tags" on public.resource_tags for all to authenticated using (true) with check (true);

insert into storage.buckets (id, name, public) values ('resource-images', 'resource-images', true)
on conflict (id) do nothing;

drop policy if exists "Public can read resource images" on storage.objects;
create policy "Public can read resource images" on storage.objects for select using (bucket_id = 'resource-images');
drop policy if exists "Authenticated users upload resource images" on storage.objects;
create policy "Authenticated users upload resource images" on storage.objects for insert to authenticated with check (bucket_id = 'resource-images');
drop policy if exists "Authenticated users update resource images" on storage.objects;
create policy "Authenticated users update resource images" on storage.objects for update to authenticated using (bucket_id = 'resource-images');
drop policy if exists "Authenticated users delete resource images" on storage.objects;
create policy "Authenticated users delete resource images" on storage.objects for delete to authenticated using (bucket_id = 'resource-images');
