-- =====================================================================
-- Migration 3: the write path
-- The public cannot write to any table. Our SERVER does, using the
-- service_role key, through these functions only.
-- =====================================================================

-- 1. Screening flags: codes like 'phone_number' set by our server-side checker.
--    They tell the admin what to look at first. They never contain the text itself.
alter table public.reviews
  add column screening_flags text[] not null default '{}';

-- 2. Submit a review ATOMICALLY: contributor + review succeed or fail together.
create function public.submit_review(p jsonb) returns uuid
language plpgsql security definer set search_path = public as $$
declare
  v_contact     text := btrim(p->>'reviewer_contact');
  v_contributor uuid;
  v_review      uuid;
begin
  if v_contact is null or char_length(v_contact) < 5 then
    raise exception 'A contact is required' using errcode = '22023';
  end if;
  if not exists (select 1 from public.facilities where id = (p->>'facility_id')::uuid) then
    raise exception 'Unknown facility' using errcode = '23503';
  end if;

  -- The same contact always maps to the same contributor row
  insert into public.contributors (display_name, contact)
  values (nullif(btrim(p->>'reviewer_name'), ''), v_contact)
  on conflict (lower(btrim(contact))) where contact is not null
  do update set display_name = coalesce(excluded.display_name, public.contributors.display_name)
  returning id into v_contributor;

  insert into public.reviews (
    facility_id, contributor_id, placement_year,
    overall_rating, learning_opps_rating, senior_support_rating,
    safety_facility_rating, workload_rating, accommodation_provided,
    departments_rotated, wish_i_knew, best_thing, biggest_challenge,
    additional_notes, voice_note_url, screening_flags)
  values (
    (p->>'facility_id')::uuid, v_contributor, (p->>'placement_year')::smallint,
    (p->>'overall_rating')::smallint, (p->>'learning_opps_rating')::smallint,
    (p->>'senior_support_rating')::smallint, (p->>'safety_facility_rating')::smallint,
    (p->>'workload_rating')::smallint, (p->>'accommodation_provided')::public.accommodation_type,
    p->>'departments_rotated', p->>'wish_i_knew', p->>'best_thing', p->>'biggest_challenge',
    nullif(p->>'additional_notes', ''), nullif(p->>'voice_note_url', ''),
    coalesce(array(select jsonb_array_elements_text(coalesce(p->'screening_flags', '[]'::jsonb))), '{}'))
  returning id into v_review;

  return v_review;
end $$;

revoke all on function public.submit_review(jsonb) from public, anon, authenticated;
grant execute on function public.submit_review(jsonb) to service_role;

-- 3. Rate limiting. We store only a HASH of the visitor's IP, never the IP itself.
create table public.rate_limit_events (
  id          bigint generated always as identity primary key,
  bucket      text not null,
  key_hash    text not null,
  occurred_at timestamptz not null default now()
);
create index rate_limit_lookup_idx on public.rate_limit_events (bucket, key_hash, occurred_at);
create index rate_limit_age_idx    on public.rate_limit_events (occurred_at);
alter table public.rate_limit_events enable row level security;   -- no policies, no grants

create function public.check_rate_limit(p_bucket text, p_key_hash text, p_max int, p_window interval)
returns boolean language plpgsql security definer set search_path = public as $$
declare n int;
begin
  if random() < 0.01 then   -- occasional housekeeping
    delete from public.rate_limit_events where occurred_at < now() - interval '2 days';
  end if;
  select count(*) into n from public.rate_limit_events
   where bucket = p_bucket and key_hash = p_key_hash and occurred_at > now() - p_window;
  if n >= p_max then return false; end if;
  insert into public.rate_limit_events (bucket, key_hash) values (p_bucket, p_key_hash);
  return true;
end $$;
revoke all on function public.check_rate_limit(text, text, int, interval) from public, anon, authenticated;
grant execute on function public.check_rate_limit(text, text, int, interval) to service_role;
