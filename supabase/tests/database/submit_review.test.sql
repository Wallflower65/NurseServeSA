-- Tests for the write path (migration 3). Run with: supabase test db
begin;
select plan(13);

insert into public.facilities (id, name, province, district, facility_type, post_priority, is_approved) values
  ('f1000000-0000-0000-0000-00000000000a', 'Pipeline Hospital A', 'Western Cape', 'Cape Town', 'District Hospital', 'Urban', true),
  ('f1000000-0000-0000-0000-00000000000b', 'Pipeline Hospital B', 'Gauteng',      'Tshwane',   'District Hospital', 'Urban', true);

create function pg_temp.payload(p_facility uuid, p_contact text, p_year int default 2026, p_rating int default 4)
returns jsonb language sql as $$
  select jsonb_build_object(
    'facility_id', p_facility, 'reviewer_name', 'Sr Test', 'reviewer_contact', p_contact,
    'placement_year', p_year, 'overall_rating', p_rating, 'learning_opps_rating', 4,
    'senior_support_rating', 4, 'safety_facility_rating', 4, 'workload_rating', 4,
    'accommodation_provided', 'Provided on-site (Good)', 'departments_rotated', 'Maternity',
    'wish_i_knew', 'Bring comfortable shoes', 'best_thing', 'Supportive permanent staff',
    'biggest_challenge', 'Short staffing at night', 'screening_flags', jsonb_build_array('named_individual'));
$$;

-- ---- who may call it ----
set local role anon;
select throws_ok($$select public.submit_review('{}'::jsonb)$$, '42501', null::text, 'anon CANNOT call submit_review');
select throws_ok($$select public.check_rate_limit('x','y',1,'1 hour')$$, '42501', null::text, 'anon CANNOT call check_rate_limit');
reset role;
set local role authenticated;
select throws_ok($$select public.submit_review('{}'::jsonb)$$, '42501', null::text, 'logged-in users CANNOT call submit_review');
reset role;

-- ---- the server (service_role) path ----
set local role service_role;
select lives_ok($$select public.submit_review(pg_temp.payload('f1000000-0000-0000-0000-00000000000a', 'Pipeline.Nurse@Test.co.za'))$$,
  'server can submit a review');
select is((select status::text from public.reviews where facility_id = 'f1000000-0000-0000-0000-00000000000a'), 'pending',
  'new reviews always start as pending');
select is((select screening_flags from public.reviews where facility_id = 'f1000000-0000-0000-0000-00000000000a'),
  array['named_individual'], 'screening flags are stored');
select throws_ok($$select public.submit_review(pg_temp.payload('f1000000-0000-0000-0000-00000000000a', 'pipeline.nurse@test.co.za'))$$,
  '23505', null::text, 'same person, same facility, same year cannot submit twice (case-insensitive contact)');
select lives_ok($$select public.submit_review(pg_temp.payload('f1000000-0000-0000-0000-00000000000b', 'pipeline.nurse@test.co.za'))$$,
  'same person CAN submit for a second facility (approval is gated later, decision D3)');
select is((select count(*) from public.contributors where lower(contact) = 'pipeline.nurse@test.co.za'), 1::bigint,
  'one contributor row for one person, reused across submissions');
select throws_ok($$select public.submit_review(pg_temp.payload('f1000000-0000-0000-0000-00000000000a', 'other@test.co.za', 2026, 9))$$,
  '23514', null::text, 'database rejects an out-of-range rating even if server validation failed');
select throws_ok($$select public.submit_review(pg_temp.payload(gen_random_uuid(), 'ghost@test.co.za'))$$,
  '23503', null::text, 'unknown facility is rejected');

-- ---- rate limiting ----
select is((select public.check_rate_limit('t', 'hash1', 2, '1 hour')), true,  'rate limit: 1st request allowed');
select is((select public.check_rate_limit('t', 'hash1', 2, '1 hour')) and (select public.check_rate_limit('t', 'hash1', 2, '1 hour')),
  false, 'rate limit: 3rd request in the window is blocked');
reset role;

select * from finish();
rollback;
