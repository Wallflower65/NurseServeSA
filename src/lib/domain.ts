// src/lib/domain.ts
// SINGLE SOURCE OF TRUTH for the allowed values. The form, the validation
// (Zod) and the TypeScript types all read from here, and the database enums
// in the migrations must match it exactly.

export const PROVINCES = [
  'Western Cape', 'Gauteng', 'Eastern Cape', 'KwaZulu-Natal', 'Limpopo',
  'Mpumalanga', 'Free State', 'North West', 'Northern Cape',
] as const;

export const FACILITY_TYPES = [
  'District Hospital', 'Regional Hospital', 'Tertiary / Central Hospital',
  'Community Day Centre (CDC)', 'Community Health Centre (CHC)', 'Primary Healthcare Clinic',
] as const;

export const POST_PRIORITIES = ['Rural', 'Peri-Urban', 'Urban'] as const;

export const ACCOMMODATION_OPTIONS = [
  'Provided on-site (Good)', 'Provided on-site (Basic)', 'Off-site hospital quarters',
  'Must arrange private rental', 'Not recommended',
] as const;

export const RATINGS = [1, 2, 3, 4, 5] as const;

/**
 * OPEN DECISION (spec section 6, question 1): how many years after placement
 * may someone still review? Change this ONE number when you decide.
 */
export const MAX_YEARS_SINCE_PLACEMENT = 5;

// Types are DERIVED from the lists above, so they can never drift apart.
export type Province = (typeof PROVINCES)[number];
export type FacilityType = (typeof FACILITY_TYPES)[number];
export type PostPriority = (typeof POST_PRIORITIES)[number];
export type Accommodation = (typeof ACCOMMODATION_OPTIONS)[number];
export type Rating = (typeof RATINGS)[number];
