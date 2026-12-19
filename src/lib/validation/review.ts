// src/lib/validation/review.ts
// Zod checks REAL data at RUNTIME (TypeScript types vanish once the app is running).
// This is the inspector at the door. The database constraints are the second inspector.
import { z } from 'zod';
import { ACCOMMODATION_OPTIONS, MAX_YEARS_SINCE_PLACEMENT } from '../domain';
import type { ScreeningFlag } from '../moderation/screen';

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

/**
 * Turns an email or South African phone number into ONE canonical form, so the
 * same person can't slip in twice by typing "082 123 4567" and "+27821234567".
 * Returns null when it is neither.
 */
export function normaliseContact(raw: string): string | null {
  const s = raw.trim();
  if (EMAIL.test(s)) return s.toLowerCase();
  const digits = s.replace(/[\s\-().]/g, '');
  const m = /^(?:\+27|27|0)([1-9]\d{8})$/.exec(digits);
  return m ? `+27${m[1]}` : null;
}

const rating = (label: string) =>
  z.coerce
    .number({ error: `${label} rating is required` })
    .int()
    .min(1, `${label} rating must be 1 to 5`)
    .max(5, `${label} rating must be 1 to 5`);

const requiredText = (label: string, min: number, max: number) =>
  z
    .string({ error: `${label} is required` })
    .trim()
    .min(min, `${label} needs at least ${min} characters`)
    .max(max, `${label} must be ${max} characters or fewer`);

// Empty form boxes arrive as "" and mean "not provided"
const optionalText = (max: number) =>
  z.string().trim().max(max).optional().transform((v) => (v ? v : undefined));

/** Built per call so "the current year" is never frozen at server start-up. */
export function makeReviewSchema(now: Date = new Date()) {
  const year = now.getFullYear();
  return z.object({
    facilityId: z.uuid({ error: 'Choose a facility' }),
    placementYear: z.coerce
      .number({ error: 'Choose your placement year' })
      .int()
      .min(year - MAX_YEARS_SINCE_PLACEMENT, 'That placement year is too long ago to review')
      .max(year, 'Placement year cannot be in the future'),
    overallRating: rating('Overall'),
    learningOppsRating: rating('Learning'),
    seniorSupportRating: rating('Senior support'),
    safetyFacilityRating: rating('Safety'),
    workloadRating: rating('Workload'),
    accommodationProvided: z.enum(ACCOMMODATION_OPTIONS, { error: 'Choose an accommodation option' }),
    departmentsRotated: requiredText('Rotations', 2, 300),
    wishIKnew: requiredText('"Wish I knew"', 10, 2000),
    bestThing: requiredText('Highlights', 10, 2000),
    biggestChallenge: requiredText('Challenges', 10, 2000),
    additionalNotes: optionalText(2000),
    voiceNoteUrl: z
      .string()
      .trim()
      .max(500)
      .regex(/^https:\/\//, 'Voice note link must start with https://')
      .optional()
      .or(z.literal('').transform(() => undefined)),
    reviewerName: optionalText(120),
    consent: z.literal('on', { error: 'Please confirm you agree before submitting' }),
    reviewerContact: z
      .string({ error: 'A contact is required for verification' })
      .trim()
      .max(200)
      .refine((v) => normaliseContact(v) !== null, 'Enter a valid email or South African phone number')
      .transform((v) => normaliseContact(v) as string),
  });
}

/** The only form fields we ever echo back to the browser when a submission is rejected. */
export const ECHO_FIELDS = [
  'facilityId', 'placementYear', 'overallRating', 'learningOppsRating', 'seniorSupportRating',
  'safetyFacilityRating', 'workloadRating', 'accommodationProvided', 'departmentsRotated',
  'wishIKnew', 'bestThing', 'biggestChallenge', 'additionalNotes', 'reviewerName', 'reviewerContact', 'consent',
] as const;

/**
 * Lets the form refill itself after an error. We copy ONLY known fields, ONLY strings, and never
 * the captcha token, so nothing unexpected is ever sent back.
 */
export function pickFormValues(raw: Record<string, unknown>): Record<string, string> {
  const out: Record<string, string> = {};
  for (const key of ECHO_FIELDS) {
    const v = raw[key];
    if (typeof v === 'string') out[key] = v.slice(0, 2100);
  }
  return out;
}

export type ReviewSubmission = z.infer<ReturnType<typeof makeReviewSchema>>;

/** camelCase (app) -> snake_case (database function payload) */
export function toDbPayload(s: ReviewSubmission, flags: ScreeningFlag[]) {
  return {
    facility_id: s.facilityId,
    reviewer_name: s.reviewerName ?? null,
    reviewer_contact: s.reviewerContact,
    placement_year: s.placementYear,
    overall_rating: s.overallRating,
    learning_opps_rating: s.learningOppsRating,
    senior_support_rating: s.seniorSupportRating,
    safety_facility_rating: s.safetyFacilityRating,
    workload_rating: s.workloadRating,
    accommodation_provided: s.accommodationProvided,
    departments_rotated: s.departmentsRotated,
    wish_i_knew: s.wishIKnew,
    best_thing: s.bestThing,
    biggest_challenge: s.biggestChallenge,
    additional_notes: s.additionalNotes ?? null,
    voice_note_url: s.voiceNoteUrl ?? null,
    screening_flags: flags,
  };
}
