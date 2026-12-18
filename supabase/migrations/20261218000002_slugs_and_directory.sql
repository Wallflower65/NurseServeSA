-- =====================================================================
-- Migration 4: readable URLs (slugs) + the directory view for the home page
-- =====================================================================

-- 1. Turn a name into a URL-safe slug: "Groote Schuur Hospital" -> "groote-schuur-hospital"
create function public.slugify(t text) returns text
language sql immutable set search_path = '' as $$
  select btrim(regexp_replace(lower(coalesce(t, '')), '[^a-z0-9]+', '-', 'g'), '-');
$$;

alter table public.facilities add column slug text;

-- 2. Auto-generate a unique slug when none is supplied.
--    Duplicate names get the province appended, then a number as a last resort.
create function public.facilities_set_slug() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  base text;
  candidate text;
  n int := 1;
begin
  if new.slug is not null and btrim(new.slug) <> '' then
    return new;
  end if;
  base := public.slugify(new.name);
  if base = '' then base := 'facility'; end if;
  candidate := base;
  if exists (select 1 from public.facilities where slug = candidate) then
    candidate := base || '-' || public.slugify(new.province::text);
  end if;
  while exists (select 1 from public.facilities where slug = candidate) loop
    n := n + 1;
    candidate := base || '-' || public.slugify(new.province::text) || '-' || n;
  end loop;
  new.slug := candidate;
  return new;
end $$;
revoke all on function public.facilities_set_slug() from public, anon, authenticated;

create trigger facilities_set_slug before insert on public.facilities
  for each row execute function public.facilities_set_slug();

-- 3. Give every EXISTING facility a slug (the trigger only handles new rows)
do $$
declare r record;
begin
  for r in select id, name, province from public.facilities where slug is null order by created_at, id loop
    update public.facilities set slug = (
      select case
        when not exists (select 1 from public.facilities f2 where f2.slug = public.slugify(r.name)) then public.slugify(r.name)
        else public.slugify(r.name) || '-' || public.slugify(r.province::text) || '-' || substr(r.id::text, 1, 6)
      end)
    where id = r.id;
  end loop;
end $$;

alter table public.facilities
  alter column slug set not null,
  add constraint facilities_slug_format check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and char_length(slug) <= 120);
create unique index facilities_slug_key on public.facilities (slug);

-- 4. The directory: one row per facility with its stats, for the home page.
--    security_invoker => it runs with the caller's rights, so anonymous visitors
--    only ever see approved facilities and approved reviews.
create view public.facility_directory with (security_invoker = true) as
select f.id, f.slug, f.name, f.province, f.district, f.facility_type, f.post_priority,
       s.review_count, s.avg_overall, s.avg_learning, s.avg_support, s.avg_safety, s.avg_workload,
       (select mode() within group (order by r.accommodation_provided)
          from public.reviews r
         where r.facility_id = f.id and r.status = 'approved') as typical_accommodation
from public.facilities f
join public.facility_stats s on s.facility_id = f.id
where f.is_approved;

grant select on public.facility_directory to anon, authenticated;
