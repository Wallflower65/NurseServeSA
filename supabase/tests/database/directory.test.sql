-- Tests for slugs and the public directory (migration 4)
begin;
select plan(9);

insert into public.facilities (id, name, province, district, facility_type, post_priority, is_approved) values
  ('f2000000-0000-0000-0000-000000000001', 'Groote Schuur Hospital', 'Western Cape', 'Cape Town', 'Tertiary / Central Hospital', 'Urban', true),
  ('f2000000-0000-0000-0000-000000000002', 'Groote Schuur Hospital', 'Gauteng',      'Tshwane',   'District Hospital',          'Urban', true),
  ('f2000000-0000-0000-0000-000000000003', 'Hidden  Pending  Clinic!', 'Limpopo',    'Vhembe',    'Primary Healthcare Clinic',  'Rural', false);

select is((select slug from public.facilities where id = 'f2000000-0000-0000-0000-000000000001'),
  'groote-schuur-hospital', 'slug is generated from the name');
select is((select slug from public.facilities where id = 'f2000000-0000-0000-0000-000000000002'),
  'groote-schuur-hospital-gauteng', 'a duplicate name gets the province appended');
select is((select slug from public.facilities where id = 'f2000000-0000-0000-0000-000000000003'),
  'hidden-pending-clinic', 'punctuation and repeated spaces are cleaned up');
select throws_ok($$insert into public.facilities (name, province, district, facility_type, post_priority, slug)
  values ('X Clinic', 'Gauteng', 'Tshwane', 'Primary Healthcare Clinic', 'Urban', 'Bad Slug!')$$,
  '23514', null::text, 'a malformed slug is rejected by the database');
select is((select count(*) from public.facilities where slug is null), 0::bigint, 'no facility is without a slug');

set local role anon;
select is((select count(*) from public.facility_directory where slug like 'groote%'), 2::bigint,
  'anon sees both approved facilities in the directory');
select is((select count(*) from public.facility_directory where slug = 'hidden-pending-clinic'), 0::bigint,
  'anon does NOT see the pending facility');
select is((select review_count from public.facility_directory where slug = 'groote-schuur-hospital'), 0::bigint,
  'a facility with no reviews shows review_count 0 (not missing)');
select ok((select typical_accommodation is null from public.facility_directory where slug = 'groote-schuur-hospital'),
  'no reviews means no typical accommodation');
reset role;

select * from finish();
rollback;
