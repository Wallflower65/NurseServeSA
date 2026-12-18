// src/lib/data/mappers.ts
// PURE functions (no network), so they are easy to test.
// They convert database rows (snake_case, untrusted strings) into app types (camelCase, checked).
import {
  ACCOMMODATION_OPTIONS, FACILITY_TYPES, POST_PRIORITIES, PROVINCES, RATINGS,
} from '../domain';
import type { DirectoryFacility, FacilityType, PostPriority, Province, PublicReview } from '../types';

/**
 * Checks a value really is in an allowed list. If the database ever returns something
 * our code doesn't know (say a new enum value was added in SQL but not in domain.ts),
 * we fail LOUDLY here instead of quietly showing wrong data.
 */
export function oneOf<const T extends readonly (string | number)[]>(list: T, value: unknown, label: string): T[number] {
  if (!(list as readonly unknown[]).includes(value)) {
    throw new Error(`Unexpected value for ${label}`);
  }
  return value as T[number];
}

const nullableNumber = (v: unknown): number | null => (v === null || v === undefined ? null : Number(v));

export type DirectoryRow = {
  id: string; slug: string; name: string; province: string; district: string;
  facility_type: string; post_priority: string; review_count: number | string;
  avg_overall: number | string | null; avg_learning: number | string | null;
  avg_support: number | string | null; avg_safety: number | string | null;
  avg_workload: number | string | null; typical_accommodation: string | null;
};

export function mapDirectoryRow(r: DirectoryRow): DirectoryFacility {
  return {
    id: r.id,
    slug: r.slug,
    name: r.name,
    province: oneOf(PROVINCES, r.province, 'province'),
    district: r.district,
    facilityType: oneOf(FACILITY_TYPES, r.facility_type, 'facility_type'),
    postPriority: oneOf(POST_PRIORITIES, r.post_priority, 'post_priority'),
    reviewCount: Number(r.review_count),
    avgOverall: nullableNumber(r.avg_overall),
    avgLearning: nullableNumber(r.avg_learning),
    avgSupport: nullableNumber(r.avg_support),
    avgSafety: nullableNumber(r.avg_safety),
    avgWorkload: nullableNumber(r.avg_workload),
    typicalAccommodation:
      r.typical_accommodation === null ? null : oneOf(ACCOMMODATION_OPTIONS, r.typical_accommodation, 'accommodation'),
  };
}

export type ReviewRow = {
  id: string; facility_id: string; placement_year: number;
  overall_rating: number; learning_opps_rating: number; senior_support_rating: number;
  safety_facility_rating: number; workload_rating: number; accommodation_provided: string;
  departments_rotated: string; wish_i_knew: string; best_thing: string; biggest_challenge: string;
  additional_notes: string | null; voice_note_url: string | null; created_at: string; is_older: boolean;
};

export function mapReviewRow(r: ReviewRow): PublicReview {
  return {
    id: r.id,
    facilityId: r.facility_id,
    placementYear: r.placement_year,
    overallRating: oneOf(RATINGS, r.overall_rating, 'overall_rating'),
    learningOppsRating: oneOf(RATINGS, r.learning_opps_rating, 'learning_opps_rating'),
    seniorSupportRating: oneOf(RATINGS, r.senior_support_rating, 'senior_support_rating'),
    safetyFacilityRating: oneOf(RATINGS, r.safety_facility_rating, 'safety_facility_rating'),
    workloadRating: oneOf(RATINGS, r.workload_rating, 'workload_rating'),
    accommodationProvided: oneOf(ACCOMMODATION_OPTIONS, r.accommodation_provided, 'accommodation'),
    departmentsRotated: r.departments_rotated,
    wishIKnew: r.wish_i_knew,
    bestThing: r.best_thing,
    biggestChallenge: r.biggest_challenge,
    additionalNotes: r.additional_notes ?? undefined,
    voiceNoteUrl: r.voice_note_url ?? undefined,
    createdAt: r.created_at,
    isOlder: r.is_older,
  };
}

// ---------- search & filters ----------

export type DirectoryFilters = {
  q?: string;
  province?: Province;
  facilityType?: FacilityType;
  postPriority?: PostPriority;
};

/**
 * Search text arrives from the URL, so it is UNTRUSTED. We keep only letters, digits,
 * spaces, apostrophes, dots and hyphens. That removes every character that has a special
 * meaning in database filters (commas, brackets, asterisks, percent signs...).
 */
export function cleanSearch(raw: string): string {
  return raw
    .normalize('NFC')
    .replace(/[^\p{L}\p{N} '.\-]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 60);
}

const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

/** Turns URL query parameters into trusted filters. Anything unrecognised is ignored. */
export function parseFilters(params: Record<string, string | string[] | undefined>): DirectoryFilters {
  const filters: DirectoryFilters = {};
  const q = cleanSearch(first(params.q) ?? '');
  if (q.length >= 2) filters.q = q;
  const province = first(params.province);
  if ((PROVINCES as readonly string[]).includes(province ?? '')) filters.province = province as Province;
  const type = first(params.type);
  if ((FACILITY_TYPES as readonly string[]).includes(type ?? '')) filters.facilityType = type as FacilityType;
  const priority = first(params.priority);
  if ((POST_PRIORITIES as readonly string[]).includes(priority ?? '')) filters.postPriority = priority as PostPriority;
  return filters;
}

export const isValidSlug = (s: string) => /^[a-z0-9]+(-[a-z0-9]+)*$/.test(s) && s.length <= 120;
