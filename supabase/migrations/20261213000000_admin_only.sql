-- Restrict writes to an admin allow-list instead of "any signed-in user".
-- 1) EDIT the email below, 2) run in Supabase SQL Editor (or `supabase db push`).
-- Also turn OFF "Allow new users to sign up" in Authentication > Sign In / Providers.

create table if not exists public.admins (user_id uuid primary key references auth.users(id) on delete cascade);
alter table public.admins enable row level security;  -- no policies: not readable through the API

create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.admins where user_id = (select auth.uid()))
$$;

insert into public.admins (user_id) select id from auth.users where email = 'abdulatifabdunazirov@gmail.com' on conflict do nothing;

drop policy if exists "Admins manage resource types" on public.resource_types;
create policy "Admins manage resource types" on public.resource_types for all to authenticated using (public.is_admin()) with check (public.is_admin());
drop policy if exists "Admins manage tags" on public.tags;
create policy "Admins manage tags" on public.tags for all to authenticated using (public.is_admin()) with check (public.is_admin());
drop policy if exists "Admins manage resources" on public.resources;
create policy "Admins manage resources" on public.resources for all to authenticated using (public.is_admin()) with check (public.is_admin());
drop policy if exists "Admins manage resource tags" on public.resource_tags;
create policy "Admins manage resource tags" on public.resource_tags for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- reads of private rows: admins only
drop policy if exists "Public can read public resources" on public.resources;
create policy "Public can read public resources" on public.resources for select using (is_public = true or public.is_admin());
drop policy if exists "Public can read public resource tags" on public.resource_tags;
create policy "Public can read public resource tags" on public.resource_tags for select using (
  exists (select 1 from public.resources r where r.id = resource_id and (r.is_public = true or public.is_admin())));

drop policy if exists "Authenticated users upload resource images" on storage.objects;
create policy "Admins upload resource images" on storage.objects for insert to authenticated with check (bucket_id = 'resource-images' and public.is_admin());
drop policy if exists "Authenticated users update resource images" on storage.objects;
create policy "Admins update resource images" on storage.objects for update to authenticated using (bucket_id = 'resource-images' and public.is_admin());
drop policy if exists "Authenticated users delete resource images" on storage.objects;
create policy "Admins delete resource images" on storage.objects for delete to authenticated using (bucket_id = 'resource-images' and public.is_admin());
