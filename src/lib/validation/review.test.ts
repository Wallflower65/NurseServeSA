import { describe, expect, it } from 'vitest';
import { makeReviewSchema, normaliseContact, pickFormValues, toDbPayload } from './review';

const NOW = new Date('2026-12-18T10:00:00Z');
const schema = makeReviewSchema(NOW);

const valid = {
  facilityId: '3f2504e0-4f89-41d3-9a0c-0305e82c3301',
  placementYear: '2026',
  overallRating: '4',
  learningOppsRating: '3',
  seniorSupportRating: '5',
  safetyFacilityRating: '4',
  workloadRating: '2',
  accommodationProvided: 'Must arrange private rental',
  departmentsRotated: 'Maternity',
  wishIKnew: 'The amount of short staffing that exists',
  bestThing: 'All the permanent staff are supportive',
  biggestChallenge: 'Severe short staffing at night',
  additionalNotes: '',
  voiceNoteUrl: '',
  reviewerName: 'Sr Thato',
  reviewerContact: '082 123 4567',
  consent: 'on',
};

describe('normaliseContact', () => {
  it('makes every spelling of a SA number identical', () => {
    for (const v of ['082 123 4567', '0821234567', '+27 82 123 4567', '27821234567', '082-123-4567']) {
      expect(normaliseContact(v)).toBe('+27821234567');
    }
  });
  it('lower-cases emails and rejects junk', () => {
    expect(normaliseContact('  Thato@Gmail.COM ')).toBe('thato@gmail.com');
    expect(normaliseContact('hello')).toBeNull();
    expect(normaliseContact('12345')).toBeNull();
    expect(normaliseContact('+44 20 7946 0958')).toBeNull();
  });
});

describe('review schema', () => {
  it('accepts a valid form submission and converts strings to numbers', () => {
    const r = schema.safeParse(valid);
    expect(r.success).toBe(true);
    if (r.success) {
      expect(r.data.placementYear).toBe(2026);
      expect(r.data.overallRating).toBe(4);
      expect(r.data.reviewerContact).toBe('+27821234567');
      expect(r.data.additionalNotes).toBeUndefined(); // "" means not provided
      expect(r.data.voiceNoteUrl).toBeUndefined();
    }
  });

  it('rejects ratings outside 1 to 5', () => {
    expect(schema.safeParse({ ...valid, overallRating: '7' }).success).toBe(false);
    expect(schema.safeParse({ ...valid, overallRating: '0' }).success).toBe(false);
    expect(schema.safeParse({ ...valid, overallRating: 'abc' }).success).toBe(false);
  });

  it('rejects future years and years outside the eligibility window', () => {
    expect(schema.safeParse({ ...valid, placementYear: '2027' }).success).toBe(false);
    expect(schema.safeParse({ ...valid, placementYear: '2020' }).success).toBe(false);
    expect(schema.safeParse({ ...valid, placementYear: '2021' }).success).toBe(true);
  });

  it('rejects an unknown accommodation option and a malformed facility id', () => {
    expect(schema.safeParse({ ...valid, accommodationProvided: 'Penthouse' }).success).toBe(false);
    expect(schema.safeParse({ ...valid, facilityId: 'not-a-uuid' }).success).toBe(false);
  });

  it('enforces text length limits', () => {
    expect(schema.safeParse({ ...valid, wishIKnew: 'short' }).success).toBe(false);
    expect(schema.safeParse({ ...valid, bestThing: 'x'.repeat(2001) }).success).toBe(false);
  });

  it('requires a valid contact and an https voice note link', () => {
    expect(schema.safeParse({ ...valid, reviewerContact: '' }).success).toBe(false);
    expect(schema.safeParse({ ...valid, reviewerContact: 'nurse' }).success).toBe(false);
    expect(schema.safeParse({ ...valid, voiceNoteUrl: 'http://insecure.com/a' }).success).toBe(false);
    expect(schema.safeParse({ ...valid, voiceNoteUrl: 'https://ok.com/a' }).success).toBe(true);
  });

  it('strips unknown fields so extra input can never reach the database', () => {
    const r = schema.safeParse({ ...valid, status: 'approved', admin_approved: true });
    expect(r.success).toBe(true);
    if (r.success) {
      expect('status' in r.data).toBe(false);
      expect(Object.keys(toDbPayload(r.data, []))).not.toContain('status');
    }
  });

  it('builds the database payload in snake_case with flags', () => {
    const r = schema.parse(valid);
    const p = toDbPayload(r, ['named_individual']);
    expect(p.facility_id).toBe(valid.facilityId);
    expect(p.reviewer_contact).toBe('+27821234567');
    expect(p.screening_flags).toEqual(['named_individual']);
    expect(p.additional_notes).toBeNull();
  });
});

describe('consent and form refill', () => {
  it('rejects a submission without consent', () => {
    const { consent: _omit, ...withoutConsent } = valid;
    expect(schema.safeParse(withoutConsent).success).toBe(false);
    expect(schema.safeParse({ ...valid, consent: 'yes' }).success).toBe(false);
  });

  it('echoes back only known string fields, never the captcha token or unknown keys', () => {
    const echoed = pickFormValues({
      ...valid,
      'cf-turnstile-response': 'SECRET-TOKEN',
      website: 'bot',
      evil: 'x',
      placementYear: 2026, // not a string, so dropped
    });
    expect(echoed.wishIKnew).toBe(valid.wishIKnew);
    expect(Object.keys(echoed)).not.toContain('cf-turnstile-response');
    expect(Object.keys(echoed)).not.toContain('website');
    expect(Object.keys(echoed)).not.toContain('evil');
    expect(echoed.placementYear).toBeUndefined();
  });

  it('caps the length of echoed values', () => {
    expect(pickFormValues({ wishIKnew: 'x'.repeat(99999) }).wishIKnew.length).toBe(2100);
  });
});
