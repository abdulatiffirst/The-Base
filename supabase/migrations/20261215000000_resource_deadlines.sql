-- Optional date-only deadline for resources.
-- Public resources remain visible through the deadline date and are hidden starting the next day.
-- Admins retain access to expired resources so they can edit or clear deadlines.

alter table public.resources add column if not exists deadline date;

drop policy if exists "Public can read public resources" on public.resources;
create policy "Public can read public resources" on public.resources for select using (
  (is_public = true and (deadline is null or deadline >= current_date))
  or public.is_admin()
);

drop policy if exists "Public can read public resource tags" on public.resource_tags;
create policy "Public can read public resource tags" on public.resource_tags for select using (
  exists (select 1 from public.resources r where r.id = resource_id and ((r.is_public = true and (r.deadline is null or r.deadline >= current_date)) or public.is_admin()))
);
