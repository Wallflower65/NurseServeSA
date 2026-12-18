import { describe, expect, it } from 'vitest';
import { cleanSearch, isValidSlug, mapDirectoryRow, mapReviewRow, oneOf, parseFilters } from './mappers';

const dirRow = {
  id: 'a', slug: 'alexandra-chc', name: 'Alexandra CHC', province: 'Gauteng', district: 'City of Johannesburg',
  facility_type: 'Community Health Centre (CHC)', post_priority: 'Urban', review_count: '1',
  avg_overall: null, avg_learning: null, avg_support: null, avg_safety: null, avg_workload: null,
  typical_accommodation: 'Must arrange private rental',
};

describe('mapDirectoryRow', () => {
  it('converts snake_case to camelCase and numeric strings to numbers', () => {
    const f = mapDirectoryRow(dirRow);
    expect(f.facilityType).toBe('Community Health Centre (CHC)');
    expect(f.reviewCount).toBe(1);
    expect(f.avgOverall).toBeNull();
  });
  it('converts averages that arrive as numbers or strings', () => {
    expect(mapDirectoryRow({ ...dirRow, avg_overall: '4.2' }).avgOverall).toBe(4.2);
    expect(mapDirectoryRow({ ...dirRow, avg_overall: 3.5 }).avgOverall).toBe(3.5);
  });
  it('fails loudly if the database returns a value the app does not know', () => {
    expect(() => mapDirectoryRow({ ...dirRow, province: 'Atlantis' })).toThrow(/province/);
    expect(() => mapDirectoryRow({ ...dirRow, typical_accommodation: 'Castle' })).toThrow(/accommodation/);
  });
});

describe('mapReviewRow', () => {
  const rev = {
    id: 'r', facility_id: 'a', placement_year: 2026, overall_rating: 4, learning_opps_rating: 3,
    senior_support_rating: 5, safety_facility_rating: 4, workload_rating: 2,
    accommodation_provided: 'Not recommended', departments_rotated: 'Maternity', wish_i_knew: 'x',
    best_thing: 'y', biggest_challenge: 'z', additional_notes: null, voice_note_url: null,
    created_at: '2026-12-09T21:00:00Z', is_older: false,
  };
  it('maps a review and turns null optionals into undefined', () => {
    const r = mapReviewRow(rev);
    expect(r.additionalNotes).toBeUndefined();
    expect(r.overallRating).toBe(4);
    expect(Object.keys(r)).not.toContain('reviewerContact');
  });
  it('rejects an impossible rating', () => {
    expect(() => mapReviewRow({ ...rev, overall_rating: 9 })).toThrow(/overall_rating/);
  });
});

describe('oneOf', () => {
  it('accepts members and rejects everything else', () => {
    expect(oneOf(['a', 'b'] as const, 'a', 'x')).toBe('a');
    expect(() => oneOf(['a', 'b'] as const, 'c', 'x')).toThrow();
    expect(() => oneOf([1, 2] as const, '1', 'x')).toThrow(); // a string "1" is not the number 1
  });
});

describe('cleanSearch (untrusted input from the URL)', () => {
  it('keeps normal facility names', () => {
    expect(cleanSearch("  Groote   Schuur ")).toBe('Groote Schuur');
    expect(cleanSearch("St. Mary's-Hospital")).toBe("St. Mary's-Hospital");
  });
  it('strips characters that are special in database filters', () => {
    expect(cleanSearch('a,b)(c*d%e_f')).toBe('a b c d e f');
    expect(cleanSearch('x),province.eq.Gauteng')).toBe('x province.eq.Gauteng'); // commas and brackets gone
  });
  it('limits length', () => {
    expect(cleanSearch('a'.repeat(500)).length).toBe(60);
  });
});

describe('parseFilters', () => {
  it('accepts valid values and ignores unknown ones', () => {
    expect(parseFilters({ province: 'Gauteng', type: 'District Hospital', priority: 'Rural', q: 'alex' })).toEqual({
      province: 'Gauteng', facilityType: 'District Hospital', postPriority: 'Rural', q: 'alex',
    });
    expect(parseFilters({ province: 'Narnia', type: '<script>', priority: ['x'], q: 'a' })).toEqual({});
  });
  it('uses the first value when a parameter is repeated', () => {
    expect(parseFilters({ province: ['Limpopo', 'Gauteng'] })).toEqual({ province: 'Limpopo' });
  });
});

describe('isValidSlug', () => {
  it('accepts clean slugs and rejects anything else', () => {
    expect(isValidSlug('alexandra-chc')).toBe(true);
    expect(isValidSlug('Alexandra')).toBe(false);
    expect(isValidSlug("x'; drop table facilities;--")).toBe(false);
    expect(isValidSlug('a--b')).toBe(false);
    expect(isValidSlug('')).toBe(false);
  });
});
