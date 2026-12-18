// src/lib/data/facilities.ts
// Everything the public pages read. Note the pattern: NO select('*'). We always name the
// columns, so a column added to the database later can never leak by accident.
import { cache } from 'react';
import { createPublicClient } from '../supabase/public';
import type { DirectoryFacility, PublicReview } from '../types';
import {
  isValidSlug, mapDirectoryRow, mapReviewRow,
  type DirectoryFilters, type DirectoryRow, type ReviewRow,
} from './mappers';

const DIRECTORY_COLUMNS =
  'id, slug, name, province, district, facility_type, post_priority, review_count, ' +
  'avg_overall, avg_learning, avg_support, avg_safety, avg_workload, typical_accommodation';

const REVIEW_COLUMNS =
  'id, facility_id, placement_year, overall_rating, learning_opps_rating, senior_support_rating, ' +
  'safety_facility_rating, workload_rating, accommodation_provided, departments_rotated, ' +
  'wish_i_knew, best_thing, biggest_challenge, additional_notes, voice_note_url, created_at, is_older';

export async function getDirectory(filters: DirectoryFilters, limit = 100): Promise<DirectoryFacility[]> {
  let query = createPublicClient().from('facility_directory').select(DIRECTORY_COLUMNS);
  if (filters.q) query = query.or(`name.ilike.*${filters.q}*,district.ilike.*${filters.q}*`);
  if (filters.province) query = query.eq('province', filters.province);
  if (filters.facilityType) query = query.eq('facility_type', filters.facilityType);
  if (filters.postPriority) query = query.eq('post_priority', filters.postPriority);

  // Facilities WITH reviews first, so the site never opens on a wall of empty cards
  const { data, error } = await query
    .order('review_count', { ascending: false })
    .order('name', { ascending: true })
    .limit(limit);
  if (error) {
    console.error('getDirectory failed', error.code);
    throw new Error('Could not load facilities');
  }
  return ((data ?? []) as unknown as DirectoryRow[]).map(mapDirectoryRow);
}

// cache(): the page and its metadata both ask for the same facility; fetch it once per request
export const getFacilityBySlug = cache(async (slug: string): Promise<DirectoryFacility | null> => {
  if (!isValidSlug(slug)) return null;
  const { data, error } = await createPublicClient()
    .from('facility_directory')
    .select(DIRECTORY_COLUMNS)
    .eq('slug', slug)
    .limit(1);
  if (error) {
    console.error('getFacilityBySlug failed', error.code);
    throw new Error('Could not load facility');
  }
  const row = (data as unknown as DirectoryRow[] | null)?.[0];
  return row ? mapDirectoryRow(row) : null;
});

export async function getReviewsForFacility(facilityId: string, limit = 50): Promise<PublicReview[]> {
  const { data, error } = await createPublicClient()
    .from('public_reviews')
    .select(REVIEW_COLUMNS)
    .eq('facility_id', facilityId)
    .order('created_at', { ascending: false })
    .limit(limit);
  if (error) {
    console.error('getReviewsForFacility failed', error.code);
    throw new Error('Could not load reviews');
  }
  return ((data ?? []) as unknown as ReviewRow[]).map(mapReviewRow);
}

export async function getAllSlugs(): Promise<string[]> {
  const { data, error } = await createPublicClient().from('facility_directory').select('slug').limit(2000);
  if (error) {
    console.error('getAllSlugs failed', error.code);
    return [];
  }
  return ((data ?? []) as unknown as { slug: string }[]).map((r) => r.slug);
}
