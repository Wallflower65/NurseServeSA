import { describe, expect, it } from 'vitest';
import { looksLikeSaId, screenReview, screenText } from './screen';

describe('screenText', () => {
  it('lets ordinary, honest feedback through with no flags', () => {
    expect(screenText('Severe short staffing (up to 2 midwives per shift including a comm serve)')).toEqual([]);
    expect(screenText('All the permanent staff are super supportive and provide good guidance.')).toEqual([]);
    expect(screenText('Nurse Manager was approachable and the Maternity ward is busy')).toEqual([]);
  });

  it('flags a named individual', () => {
    expect(screenText('Sr Thato was rude to us')).toContain('named_individual');
    expect(screenText('Dr Naidoo never showed up')).toContain('named_individual');
    expect(screenText('Matron Dlamini runs the ward')).toContain('named_individual');
  });

  it('flags phone numbers in several formats', () => {
    expect(screenText('call me on 082 123 4567')).toContain('phone_number');
    expect(screenText('+27821234567')).toContain('phone_number');
    expect(screenText('0821234567')).toContain('phone_number');
  });

  it('does not treat short numbers or shift lengths as phone numbers', () => {
    expect(screenText('We work 12 hour shifts, 4 nights in a row, 2026 intake')).toEqual([]);
  });

  it('flags email addresses and links', () => {
    expect(screenText('mail me at thato@gmail.com')).toContain('email_address');
    expect(screenText('see www.example.com')).toContain('contains_link');
    expect(screenText('see https://example.com/x')).toContain('contains_link');
  });

  it('recognises a valid SA ID number, but not random 13-digit numbers', () => {
    expect(looksLikeSaId('8001015009087')).toBe(true);
    expect(looksLikeSaId('8001015009088')).toBe(false); // bad checksum
    expect(looksLikeSaId('9913015009087')).toBe(false); // month 13
    expect(screenText('her id is 8001015009087')).toContain('sa_id_number');
  });

  it('flags patient identifiers', () => {
    expect(screenText('a patient named Zanele died')).toContain('patient_identifier');
    expect(screenText('folder number 123456')).toContain('patient_identifier');
  });

  it('flags serious allegations for careful review', () => {
    expect(screenText('there is corruption in procurement')).toContain('serious_allegation');
    expect(screenText('she was harassed by a senior')).toContain('serious_allegation');
  });
});

describe('screenReview', () => {
  it('combines flags across fields, de-duplicated and sorted, and ignores empty fields', () => {
    const flags = screenReview({
      wishIKnew: 'Sr Thato is rude',
      bestThing: 'Great learning',
      biggestChallenge: 'Dr Naidoo, call 0821234567',
      additionalNotes: undefined,
    });
    expect(flags).toEqual(['named_individual', 'phone_number']);
  });
});
