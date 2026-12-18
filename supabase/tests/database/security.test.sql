-- =====================================================================
-- Security & business-rule tests. Run with:  supabase test db
-- Everything happens inside a transaction that is rolled back at the end,
-- so these tests leave no data behind.
-- =====================================================================
begin;
select plan(32);

-- ---------- fixtures (created as the superuser) ----------
insert into auth.users (id, email) values
  ('aaaaaaaa-0000-0000-0000-000000000001', 'admin@test.local'),
  ('aaaaaaaa-0000-0000-0000-000000000002', 'outsider@test.local');
insert into public.staff (user_id, role) values ('aaaaaaaa-0000-0000-0000-000000000001', 'admin');

insert into public.facilities (id, name, province, district, facility_type, post_priority, is_approved) values
  ('f0000000-0000-0000-0000-00000000000a', 'Test Hospital A',       'Western Cape', 'Cape Town', 'District Hospital', 'Urban', true),
  ('f0000000-0000-0000-0000-00000000000b', 'Test Hospital B',       'Gauteng',      'Tshwane',   'District Hospital', 'Urban', true),
  ('f0000000-0000-0000-0000-00000000000c', 'Test Pending Hospital', 'Limpopo',      'Vhembe',    'District Hospital', 'Rural', false);

insert into public.contributors (id, display_name, contact) values
  ('c0000000-0000-0000-0000-000000000001', 'Nurse One', 'nurse1@test.co.za'),
  ('c0000000-0000-0000-0000-000000000002', 'Nurse Two', 'nurse2@test.co.za');

create function pg_temp.mk_review(p_id uuid, p_facility uuid, p_contrib uuid, p_year int, p_status public.review_status)
returns void language sql as $$
  insert into public.reviews (id, facility_id, contributor_id, placement_year, overall_rating,
    learning_opps_rating, senior_support_rating, safety_facility_rating, workload_rating,
    accommodation_provided, departments_rotated, wish_i_knew, best_thing, biggest_challenge, status)
  values (p_id, p_facility, p_contrib, p_year, 4, 4, 4, 4, 4, 'Provided on-site (Good)',
    'Maternity', 'Bring a good pair of shoes', 'Supportive permanent staff', 'Short staffing at night', p_status);
$$;
select pg_temp.mk_review('b0000000-0000-0000-0000-000000000001', 'f0000000-0000-0000-0000-00000000000a', 'c0000000-0000-0000-0000-000000000001', 2026, 'approved');
select pg_temp.mk_review('b0000000-0000-0000-0000-000000000002', 'f0000000-0000-0000-0000-00000000000a', 'c0000000-0000-0000-0000-000000000002', 2026, 'pending');
select pg_temp.mk_review('b0000000-0000-0000-0000-000000000003', 'f0000000-0000-0000-0000-00000000000b', 'c0000000-0000-0000-0000-000000000001', 2026, 'pending');

-- =====================================================================
-- A. The anonymous public
-- =====================================================================
set local role anon;

select throws_ok($$select * from public.contributors$$, '42501', null::text,
  'anon CANNOT read contributors (contact details)');
select throws_ok($$select * from public.reviews$$, '42501', null::text,
  'anon CANNOT select * from reviews');
select throws_ok($$select contributor_id from public.reviews$$, '42501', null::text,
  'anon CANNOT read reviews.contributor_id');
select is((select count(*) from public.public_reviews), 1::bigint,
  'anon sees only the 1 approved review through public_reviews');
select is((select count(*) from public.facilities where name like 'Test%'), 2::bigint,
  'anon sees approved facilities only (pending one is hidden)');
select throws_ok($$insert into public.reviews (facility_id) values (null)$$, '42501', null::text,
  'anon CANNOT insert reviews directly');
select throws_ok($$update public.reviews set status = 'approved'$$, '42501', null::text,
  'anon CANNOT approve reviews');
select throws_ok($$delete from public.reviews$$, '42501', null::text,
  'anon CANNOT delete reviews');
select throws_ok($$insert into public.facilities (name) values ('Spam')$$, '42501', null::text,
  'anon CANNOT create facilities');
select throws_ok($$select * from public.audit_log$$, '42501', null::text,
  'anon CANNOT read the audit log');
select throws_ok($$select * from public.staff$$, '42501', null::text,
  'anon CANNOT read the staff table');
select throws_ok($$select * from public.review_reports$$, '42501', null::text,
  'anon CANNOT read reports');

-- =====================================================================
-- B. A logged-in user who is NOT staff
-- =====================================================================
reset role;
set local role authenticated;
select set_config('request.jwt.claim.sub', 'aaaaaaaa-0000-0000-0000-000000000002', true);

select is((select count(*) from public.reviews), 0::bigint,  'non-staff user sees no reviews rows');
select is((select count(*) from public.contributors), 0::bigint, 'non-staff user sees no contributors');
select is(public.is_staff(), false, 'non-staff user is not staff');
select lives_ok($$update public.reviews set moderation_note = 'hacked'$$,
  'non-staff UPDATE is silently filtered by RLS (no error, no rows)');

-- =====================================================================
-- C. The administrator
-- =====================================================================
select set_config('request.jwt.claim.sub', 'aaaaaaaa-0000-0000-0000-000000000001', true);

select is((select contact from public.contributors where id = 'c0000000-0000-0000-0000-000000000001'),
  'nurse1@test.co.za', 'admin CAN read contributor contact');
select throws_ok($$insert into public.reviews (facility_id) values (null)$$, '42501', null::text,
  'even admin sessions cannot insert reviews (only the server can)');

-- Decision D3: second facility needs explicit approval
select throws_ok($$update public.reviews set status = 'approved' where id = 'b0000000-0000-0000-0000-000000000003'$$,
  'P0001', 'Contributor already has an approved review at another facility; set allow_multiple_facilities first',
  'D3: cannot approve a 2nd facility until admin allows it');
update public.contributors set allow_multiple_facilities = true where id = 'c0000000-0000-0000-0000-000000000001';
select lives_ok($$update public.reviews set status = 'approved' where id = 'b0000000-0000-0000-0000-000000000003'$$,
  'D3: approval works after the admin allows multiple facilities');

select is((select count(*) from public.audit_log where record_id = 'b0000000-0000-0000-0000-000000000003' and action = 'review.status_changed'),
  1::bigint, 'approval was written to the audit log');
select is((select moderated_by from public.reviews where id = 'b0000000-0000-0000-0000-000000000003'),
  'aaaaaaaa-0000-0000-0000-000000000001'::uuid, 'review records WHO moderated it');
select throws_ok($$update public.reviews set status = 'pending' where id = 'b0000000-0000-0000-0000-000000000003'$$,
  'P0001', 'A decided review cannot go back to pending', 'state machine: cannot return to pending');

-- Decision D2: contact erased when the person has no live review
update public.reviews set status = 'rejected' where id = 'b0000000-0000-0000-0000-000000000002';
select is((select contact from public.contributors where id = 'c0000000-0000-0000-0000-000000000002'),
  null::text, 'D2: contact erased after the contributor''s only review was rejected');
select ok((select contact_erased_at is not null from public.contributors where id = 'c0000000-0000-0000-0000-000000000002'),
  'D2: erasure time recorded');
select is((select count(*) from public.audit_log where action = 'contributor.contact_erased'),
  1::bigint, 'D2: erasure was audited');
select is((select contact from public.contributors where id = 'c0000000-0000-0000-0000-000000000001'),
  'nurse1@test.co.za', 'D2: contact KEPT while the contributor still has live reviews');

-- =====================================================================
-- D. Rules that hold even for the superuser
-- =====================================================================
reset role;
select throws_ok($$update public.audit_log set action = 'tampered'$$, 'P0001', 'audit_log is append-only',
  'audit log cannot be edited');
select throws_ok($$insert into public.reviews (facility_id, contributor_id, placement_year, overall_rating, learning_opps_rating,
    senior_support_rating, safety_facility_rating, workload_rating, accommodation_provided, departments_rotated,
    wish_i_knew, best_thing, biggest_challenge)
  values ('f0000000-0000-0000-0000-00000000000b', 'c0000000-0000-0000-0000-000000000002', 2026, 6, 4, 4, 4, 4,
    'Not recommended', 'Maternity', 'ten chars!!', 'ten chars!!', 'ten chars!!')$$,
  '23514', null::text, 'a rating of 6 is rejected by the database');
select throws_ok($$select pg_temp.mk_review(gen_random_uuid(), 'f0000000-0000-0000-0000-00000000000a', 'c0000000-0000-0000-0000-000000000001', 2026, 'pending')$$,
  '23505', null::text, 'same person + facility + year cannot review twice');
select is((select count(*) from public.reviews where moderation_note = 'hacked'), 0::bigint,
  'the non-staff UPDATE changed nothing');
select ok((select avg_overall is null from public.facility_stats where facility_id = 'f0000000-0000-0000-0000-00000000000a'),
  'averages are hidden while a facility has fewer than 3 reviews');

select * from finish();
rollback;
