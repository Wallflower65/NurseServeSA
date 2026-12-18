// src/lib/moderation/screen.ts
// Automatic PRE-SCREENING. It never blocks or edits a review. It only attaches
// flags so the admin knows what to look at first. We store the flag CODES,
// never the matched text.

export type ScreeningFlag =
  | 'phone_number'
  | 'email_address'
  | 'sa_id_number'
  | 'named_individual'
  | 'patient_identifier'
  | 'serious_allegation'
  | 'contains_link';

const EMAIL = /[^\s@]+@[^\s@]+\.[^\s@]{2,}/;
const LINK = /https?:\/\/|www\./i;
// 9+ digits, allowing single spaces/dashes between digits (e.g. 082 123 4567)
const LONG_DIGIT_RUN = /\d(?:[\s-]?\d){8,}/g;
const THIRTEEN_DIGITS = /\b\d{13}\b/g;

// A title followed by a capitalised word, e.g. "Sr Thato", "Dr Naidoo", "Matron Dlamini"
const TITLE_THEN_NAME =
  /\b(?:Dr|DR|Doctor|Prof|Professor|Sr|SR|Sister|Matron|Mr|Mrs|Ms|Nurse|Manager|CEO|HOD)\.?\s+([A-Z][a-z]{2,})/g;
// Capitalised words after a title that are job words, not names ("Nurse Manager")
const NOT_A_NAME = new Set([
  'Manager', 'Practitioner', 'Educator', 'Unit', 'Station', 'Supervisor', 'Coordinator',
  'Specialist', 'Training', 'Intern', 'Registrar', 'Consultant', 'Department', 'Ward',
  'Staff', 'Management', 'Clinic', 'Hospital', 'Team', 'Shift',
]);

const PATIENT_IDENTIFIER =
  /\b(?:patient|pt)\s+(?:named|called|name)\b|\b(?:folder|file|hospital|record)\s*(?:no\.?|number|#)\s*\d+|\bMRN\b/i;

const SERIOUS_ALLEGATION =
  /\b(?:stole|stolen|theft|corrupt\w*|brib\w+|fraud\w*|illegal\w*|negligen\w+|assault\w*|harass\w*|abus\w+|rape\w*|sexual\w*|killed|racis\w+|discriminat\w+|drunk)\b/i;

/** South African ID numbers: 13 digits, a valid YYMMDD date, and a passing Luhn checksum. */
export function looksLikeSaId(digits: string): boolean {
  if (!/^\d{13}$/.test(digits)) return false;
  const month = Number(digits.slice(2, 4));
  const day = Number(digits.slice(4, 6));
  if (month < 1 || month > 12 || day < 1 || day > 31) return false;
  let sum = 0;
  for (let i = 0; i < 13; i++) {
    let d = Number(digits[12 - i]);
    if (i % 2 === 1) {
      d *= 2;
      if (d > 9) d -= 9;
    }
    sum += d;
  }
  return sum % 10 === 0;
}

export function screenText(text: string): ScreeningFlag[] {
  const flags = new Set<ScreeningFlag>();

  if (EMAIL.test(text)) flags.add('email_address');
  if (LINK.test(text)) flags.add('contains_link');
  if (PATIENT_IDENTIFIER.test(text)) flags.add('patient_identifier');
  if (SERIOUS_ALLEGATION.test(text)) flags.add('serious_allegation');

  for (const m of text.matchAll(THIRTEEN_DIGITS)) {
    if (looksLikeSaId(m[0])) flags.add('sa_id_number');
  }
  for (const m of text.matchAll(LONG_DIGIT_RUN)) {
    const digits = m[0].replace(/\D/g, '');
    if (!looksLikeSaId(digits)) flags.add('phone_number');
  }
  for (const m of text.matchAll(TITLE_THEN_NAME)) {
    if (!NOT_A_NAME.has(m[1])) flags.add('named_individual');
  }
  return [...flags];
}

/** Screens every free-text field of a submission and returns the combined, de-duplicated flags. */
export function screenReview(fields: Record<string, string | undefined>): ScreeningFlag[] {
  const all = new Set<ScreeningFlag>();
  for (const value of Object.values(fields)) {
    if (value) for (const f of screenText(value)) all.add(f);
  }
  return [...all].sort();
}
