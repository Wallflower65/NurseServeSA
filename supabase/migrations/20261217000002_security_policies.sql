-- =====================================================================
-- Migration 2: row level security, grants, public views
-- Two layers: GRANTS say which tables/columns a role may touch at all;
-- POLICIES say which ROWS inside them it may touch.
-- Principle: the public (anon) can only READ. Every write goes through
-- our server code (service_role key, never sent to the browser).
-- =====================================================================

-- 1. Helper functions
create function public.is_staff() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.staff where user_id = auth.uid());
$$;
create function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.staff where user_id = auth.uid() and role = 'admin');
$$;

-- Trigger functions are not meant to be called by anyone
revoke all on function public.set_updated_at(), public.reviews_before_update(),
  public.reviews_after_status_change(), public.contributors_after_update(),
  public.audit_log_immutable() from public, anon, authenticated;
revoke all on function public.is_staff(), public.is_admin() from public;
grant execute on function public.is_staff(), public.is_admin() to anon, authenticated;

-- 2. Start from zero, then enable RLS everywhere
revoke all on all tables in schema public from anon, authenticated;

alter table public.staff             enable row level security;
alter table public.facilities        enable row level security;
alter table public.contributors      enable row level security;
alter table public.reviews           enable row level security;
alter table public.review_reports    enable row level security;
alter table public.facility_requests enable row level security;
alter table public.audit_log         enable row level security;

-- 3. facilities
grant select on public.facilities to anon;
grant select, insert, update, delete on public.facilities to authenticated;
create policy "anyone reads approved facilities" on public.facilities
  for select to anon using (is_approved);
create policy "staff read all facilities" on public.facilities
  for select to authenticated using (public.is_staff());
create policy "admin inserts facilities" on public.facilities
  for insert to authenticated with check (public.is_admin());
create policy "admin updates facilities" on public.facilities
  for update to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "admin deletes facilities" on public.facilities
  for delete to authenticated using (public.is_admin());

-- 4. reviews: anon gets ONLY safe columns (no contributor_id) and ONLY approved rows
grant select (id, facility_id, placement_year, overall_rating, learning_opps_rating,
              senior_support_rating, safety_facility_rating, workload_rating,
              accommodation_provided, departments_rotated, wish_i_knew, best_thing,
              biggest_challenge, additional_notes, voice_note_url, status, created_at)
  on public.reviews to anon;
grant select, update on public.reviews to authenticated;   -- no insert/delete: server inserts; we archive, never delete
create policy "anyone reads approved reviews" on public.reviews
  for select to anon using (status = 'approved');
create policy "staff read all reviews" on public.reviews
  for select to authenticated using (public.is_staff());
create policy "staff moderate reviews" on public.reviews
  for update to authenticated using (public.is_staff()) with check (public.is_staff());

-- 5. contributors (PRIVATE): nothing for anon, ever
grant select, update on public.contributors to authenticated;
create policy "staff read contributors" on public.contributors
  for select to authenticated using (public.is_staff());
create policy "admin updates contributors" on public.contributors
  for update to authenticated using (public.is_admin()) with check (public.is_admin());

-- 6. reports and requests: staff only (the server inserts)
grant select, update on public.review_reports, public.facility_requests to authenticated;
create policy "staff read reports"   on public.review_reports
  for select to authenticated using (public.is_staff());
create policy "staff update reports" on public.review_reports
  for update to authenticated using (public.is_staff()) with check (public.is_staff());
create policy "staff read requests"   on public.facility_requests
  for select to authenticated using (public.is_staff());
create policy "staff update requests" on public.facility_requests
  for update to authenticated using (public.is_staff()) with check (public.is_staff());

-- 7. audit log: admins read; nobody writes except the triggers
grant select on public.audit_log to authenticated;
create policy "admin reads audit log" on public.audit_log
  for select to authenticated using (public.is_admin());

-- 8. staff table: no grants, no policies = invisible through the API.
--    (is_staff() / is_admin() read it as the table owner.)

-- 9. Public read API: views that run with the CALLER's permissions
create view public.public_reviews with (security_invoker = true) as
select id, facility_id, placement_year, overall_rating, learning_opps_rating,
       senior_support_rating, safety_facility_rating, workload_rating,
       accommodation_provided, departments_rotated, wish_i_knew, best_thing,
       biggest_challenge, additional_notes, voice_note_url, created_at,
       (created_at < now() - interval '12 months') as is_older
from public.reviews
where status = 'approved';

-- Averages are hidden until a facility has 3+ approved reviews (small-sample honesty)
create view public.facility_stats with (security_invoker = true) as
select f.id as facility_id,
       count(r.id) as review_count,
       case when count(r.id) >= 3 then round(avg(r.overall_rating)::numeric, 1)         end as avg_overall,
       case when count(r.id) >= 3 then round(avg(r.learning_opps_rating)::numeric, 1)   end as avg_learning,
       case when count(r.id) >= 3 then round(avg(r.senior_support_rating)::numeric, 1)  end as avg_support,
       case when count(r.id) >= 3 then round(avg(r.safety_facility_rating)::numeric, 1) end as avg_safety,
       case when count(r.id) >= 3 then round(avg(r.workload_rating)::numeric, 1)        end as avg_workload
from public.facilities f
left join public.reviews r on r.facility_id = f.id and r.status = 'approved'
group by f.id;

grant select on public.public_reviews, public.facility_stats to anon, authenticated;
