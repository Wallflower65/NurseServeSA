-- =====================================================================
-- Migration 1: schema (tables, constraints, business rules)
-- Security policies live in migration 2.
-- =====================================================================

-- DEFAULT DENY: tables created from now on get NO automatic access for the
-- public-facing roles. Every permission must be granted on purpose.
alter default privileges in schema public revoke all on tables    from anon, authenticated;
alter default privileges in schema public revoke all on sequences from anon, authenticated;
alter default privileges in schema public revoke all on functions from anon, authenticated;

-- ---------------------------------------------------------------------
-- 1. Enumerated types (these mirror the unions in src/lib/types.ts)
-- ---------------------------------------------------------------------
create type public.province as enum (
  'Western Cape','Gauteng','Eastern Cape','KwaZulu-Natal','Limpopo',
  'Mpumalanga','Free State','North West','Northern Cape');

create type public.facility_type as enum (
  'District Hospital','Regional Hospital','Tertiary / Central Hospital',
  'Community Day Centre (CDC)','Community Health Centre (CHC)','Primary Healthcare Clinic');

create type public.post_priority as enum ('Rural','Peri-Urban','Urban');

create type public.accommodation_type as enum (
  'Provided on-site (Good)','Provided on-site (Basic)','Off-site hospital quarters',
  'Must arrange private rental','Not recommended');

-- The moderation state machine: pending -> approved | rejected;
-- approved -> archived | withdrawn. 'withdrawn' is final.
create type public.review_status as enum ('pending','approved','rejected','archived','withdrawn');
create type public.report_status as enum ('open','resolved','dismissed');
create type public.staff_role    as enum ('admin','moderator');

-- ---------------------------------------------------------------------
-- 2. Staff (who may moderate). Linked to Supabase Auth users.
-- ---------------------------------------------------------------------
create table public.staff (
  user_id    uuid primary key references auth.users(id) on delete cascade,
  role       public.staff_role not null default 'admin',
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------
-- 3. Facilities
-- ---------------------------------------------------------------------
create table public.facilities (
  id            uuid primary key default gen_random_uuid(),
  name          text not null check (char_length(btrim(name)) between 2 and 120),
  province      public.province not null,
  district      text not null check (char_length(btrim(district)) between 2 and 120),
  facility_type public.facility_type not null,
  post_priority public.post_priority not null,
  is_approved   boolean not null default false,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);
-- Same facility name can't be added twice in a province (case-insensitive)
create unique index facilities_province_name_key on public.facilities (province, lower(btrim(name)));
create index facilities_province_idx on public.facilities (province) where is_approved;

-- ---------------------------------------------------------------------
-- 4. Contributors: the PRIVATE table. Personal information lives ONLY here.
-- ---------------------------------------------------------------------
create table public.contributors (
  id                        uuid primary key default gen_random_uuid(),
  display_name              text check (display_name is null or char_length(display_name) <= 120),
  contact                   text check (contact is null or char_length(btrim(contact)) between 5 and 200),
  contact_erased_at         timestamptz,
  verified_at               timestamptz,
  verified_by               uuid references auth.users(id),
  verification_method       text check (verification_method in ('email','whatsapp','sms','other')),
  allow_multiple_facilities boolean not null default false,   -- decision D3
  created_at                timestamptz not null default now(),
  -- contact may only be missing if it was deliberately erased (decision D2)
  constraint contact_present_or_erased check (contact is not null or contact_erased_at is not null),
  constraint verified_has_method check (verified_at is null or verification_method is not null)
);
-- One contributor record per contact; a repeat submitter maps to the same row
create unique index contributors_contact_key on public.contributors (lower(btrim(contact))) where contact is not null;

-- ---------------------------------------------------------------------
-- 5. Reviews: public content only. Link to the person is a random uuid.
-- ---------------------------------------------------------------------
create table public.reviews (
  id                     uuid primary key default gen_random_uuid(),
  facility_id            uuid not null references public.facilities(id) on delete restrict,
  contributor_id         uuid not null references public.contributors(id) on delete restrict,
  placement_year         smallint not null check (placement_year between 2015 and 2100),
  overall_rating         smallint not null check (overall_rating         between 1 and 5),
  learning_opps_rating   smallint not null check (learning_opps_rating   between 1 and 5),
  senior_support_rating  smallint not null check (senior_support_rating  between 1 and 5),
  safety_facility_rating smallint not null check (safety_facility_rating between 1 and 5),
  workload_rating        smallint not null check (workload_rating        between 1 and 5),
  accommodation_provided public.accommodation_type not null,
  departments_rotated    text not null check (char_length(btrim(departments_rotated)) between 2 and 300),
  wish_i_knew            text not null check (char_length(btrim(wish_i_knew))       between 10 and 2000),
  best_thing             text not null check (char_length(btrim(best_thing))        between 10 and 2000),
  biggest_challenge      text not null check (char_length(btrim(biggest_challenge)) between 10 and 2000),
  additional_notes       text check (additional_notes is null or char_length(additional_notes) <= 2000),
  voice_note_url         text check (voice_note_url is null or (char_length(voice_note_url) <= 500 and voice_note_url ~ '^https://')),
  status                 public.review_status not null default 'pending',
  moderated_by           uuid references auth.users(id),
  moderated_at           timestamptz,
  moderation_note        text check (moderation_note is null or char_length(moderation_note) <= 1000),
  created_at             timestamptz not null default now(),
  updated_at             timestamptz not null default now(),
  -- one review per person, per facility, per placement year
  constraint one_review_per_person_facility_year unique (contributor_id, facility_id, placement_year)
);
create index reviews_facility_approved_idx on public.reviews (facility_id) where status = 'approved';
create index reviews_status_created_idx    on public.reviews (status, created_at);
create index reviews_contributor_idx       on public.reviews (contributor_id);

-- ---------------------------------------------------------------------
-- 6. Reports on reviews, facility requests, audit log
-- ---------------------------------------------------------------------
create table public.review_reports (
  id               uuid primary key default gen_random_uuid(),
  review_id        uuid not null references public.reviews(id) on delete cascade,
  reason           text not null check (reason in
                     ('names_individual','patient_information','false_or_defamatory','spam','other')),
  details          text check (details is null or char_length(details) <= 1000),
  reporter_contact text check (reporter_contact is null or char_length(reporter_contact) <= 200),
  status           public.report_status not null default 'open',
  resolved_by      uuid references auth.users(id),
  resolved_at      timestamptz,
  created_at       timestamptz not null default now()
);
create index review_reports_status_idx on public.review_reports (status, created_at);

create table public.facility_requests (
  id                uuid primary key default gen_random_uuid(),
  facility_name     text not null check (char_length(btrim(facility_name)) between 2 and 120),
  province          public.province not null,
  district          text check (district is null or char_length(district) <= 120),
  requester_contact text check (requester_contact is null or char_length(requester_contact) <= 200),
  notes             text check (notes is null or char_length(notes) <= 500),
  status            text not null default 'pending' check (status in ('pending','added','declined')),
  created_at        timestamptz not null default now(),
  resolved_at       timestamptz
);

create table public.audit_log (
  id          bigint generated always as identity primary key,
  occurred_at timestamptz not null default now(),
  actor_id    uuid,                       -- auth.uid(); null when the server acts
  action      text not null,
  table_name  text not null,
  record_id   uuid,
  details     jsonb not null default '{}'
);
create index audit_log_record_idx on public.audit_log (table_name, record_id);

-- ---------------------------------------------------------------------
-- 7. Triggers: business rules enforced by the database itself
-- ---------------------------------------------------------------------
create function public.set_updated_at() returns trigger
language plpgsql set search_path = '' as $$
begin new.updated_at := now(); return new; end $$;

create trigger facilities_updated_at before update on public.facilities
  for each row execute function public.set_updated_at();
create trigger reviews_updated_at before update on public.reviews
  for each row execute function public.set_updated_at();

-- Moderation rules (state machine + decision D3), stamped with who/when
create function public.reviews_before_update() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.status is distinct from old.status then
    if old.status = 'withdrawn' then
      raise exception 'A withdrawn review cannot change status';
    end if;
    if new.status = 'pending' then
      raise exception 'A decided review cannot go back to pending';
    end if;
    if new.status = 'approved' and exists (
         select 1
           from public.reviews r
           join public.contributors c on c.id = new.contributor_id
          where r.contributor_id = new.contributor_id
            and r.id <> new.id
            and r.status = 'approved'
            and r.facility_id <> new.facility_id
            and c.allow_multiple_facilities = false) then
      raise exception 'Contributor already has an approved review at another facility; set allow_multiple_facilities first';
    end if;
    new.moderated_at := now();
    new.moderated_by := auth.uid();
  end if;
  return new;
end $$;
create trigger reviews_before_update before update on public.reviews
  for each row execute function public.reviews_before_update();

-- Audit every status change; erase contact details when a person has no live review (D2)
create function public.reviews_after_status_change() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.audit_log (actor_id, action, table_name, record_id, details)
  values (auth.uid(), 'review.status_changed', 'reviews', new.id,
          jsonb_build_object('from', old.status, 'to', new.status, 'facility_id', new.facility_id));

  if new.status in ('rejected','archived','withdrawn')
     and not exists (select 1 from public.reviews r
                      where r.contributor_id = new.contributor_id
                        and r.status in ('pending','approved')) then
    update public.contributors
       set contact = null, display_name = null, contact_erased_at = now()
     where id = new.contributor_id and contact_erased_at is null;
    if found then
      insert into public.audit_log (actor_id, action, table_name, record_id, details)
      values (auth.uid(), 'contributor.contact_erased', 'contributors', new.contributor_id,
              jsonb_build_object('because_review', new.id));
    end if;
  end if;
  return null;
end $$;
create trigger reviews_after_status_change after update of status on public.reviews
  for each row when (old.status is distinct from new.status)
  execute function public.reviews_after_status_change();

create function public.contributors_after_update() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.allow_multiple_facilities is distinct from old.allow_multiple_facilities then
    insert into public.audit_log (actor_id, action, table_name, record_id, details)
    values (auth.uid(), 'contributor.multi_facility_changed', 'contributors', new.id,
            jsonb_build_object('to', new.allow_multiple_facilities));
  end if;
  if new.verified_at is distinct from old.verified_at then
    insert into public.audit_log (actor_id, action, table_name, record_id, details)
    values (auth.uid(), 'contributor.verified', 'contributors', new.id,
            jsonb_build_object('method', new.verification_method));
  end if;
  return null;
end $$;
create trigger contributors_after_update after update on public.contributors
  for each row execute function public.contributors_after_update();

-- The audit log can never be edited or deleted
create function public.audit_log_immutable() returns trigger
language plpgsql set search_path = '' as $$
begin raise exception 'audit_log is append-only'; end $$;
create trigger audit_log_no_change before update or delete on public.audit_log
  for each row execute function public.audit_log_immutable();
create trigger audit_log_no_truncate before truncate on public.audit_log
  for each statement execute function public.audit_log_immutable();
