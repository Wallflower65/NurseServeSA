'use server';
// src/actions/submit-review.ts
// The ONLY door through which a review enters the system.
// Order matters: cheapest checks first, the database write last.
// Field validation runs BEFORE the captcha check, because a captcha token can only be used once:
// a typo in one field must not force the person to solve the captcha again.

import { headers } from 'next/headers';
import { z } from 'zod';
import { serverEnv } from '@/lib/env';
import { createAdminClient } from '@/lib/supabase/admin';
import { getClientIp, hashKey } from '@/lib/security/request';
import { verifyTurnstile } from '@/lib/security/turnstile';
import { screenReview } from '@/lib/moderation/screen';
import { makeReviewSchema, pickFormValues, toDbPayload } from '@/lib/validation/review';

export type SubmitReviewResult =
  | { ok: true }
  | {
      ok: false;
      code: 'invalid' | 'captcha_failed' | 'rate_limited' | 'duplicate' | 'server_error';
      message: string;
      fieldErrors?: Record<string, string[] | undefined>;
      values: Record<string, string>; // what the person typed, so the form can refill itself
    };

export async function submitReview(
  _previous: SubmitReviewResult | null,
  formData: FormData,
): Promise<SubmitReviewResult> {
  const raw = Object.fromEntries(formData);
  const values = pickFormValues(raw);
  const fail = (
    code: Extract<SubmitReviewResult, { ok: false }>['code'],
    message: string,
    fieldErrors?: Record<string, string[] | undefined>,
  ): SubmitReviewResult => ({ ok: false, code, message, fieldErrors, values });

  // 1. Honeypot: a hidden field real people never fill. Bots do.
  //    We pretend it worked so the bot learns nothing.
  if (typeof raw.website === 'string' && raw.website.length > 0) return { ok: true };

  const env = serverEnv();
  const h = await headers();
  const ip = getClientIp(h);
  const supabase = createAdminClient();

  // 2. Rate limit by hashed IP. Generous (10/hour) because a hospital Wi-Fi shares one IP.
  const ipHash = hashKey(env.IP_HASH_SECRET, ip ?? 'unknown');
  const ipCheck = await supabase.rpc('check_rate_limit', {
    p_bucket: 'review:ip', p_key_hash: ipHash, p_max: 10, p_window: '1 hour',
  });
  if (ipCheck.error) {
    console.error('rate limit check failed', ipCheck.error.code);
    return fail('server_error', 'Something went wrong. Please try again shortly.'); // fail closed
  }
  if (!ipCheck.data) return fail('rate_limited', 'Too many submissions from your network. Please try again later.');

  // 3. Validate every field (does NOT use up the captcha)
  const parsed = makeReviewSchema().safeParse(raw);
  if (!parsed.success) {
    return fail('invalid', 'Please fix the highlighted fields.', z.flattenError(parsed.error).fieldErrors);
  }
  const review = parsed.data;

  // 4. Human check
  const token = String(raw['cf-turnstile-response'] ?? '');
  if (!(await verifyTurnstile(token, env.TURNSTILE_SECRET_KEY, ip, env.TURNSTILE_VERIFY_URL))) {
    return fail('captcha_failed', 'We could not verify you are human. Please wait for the check to finish and try again.');
  }

  // 5. Per-person limit (3 a day), keyed by a hash of the normalised contact
  const contactCheck = await supabase.rpc('check_rate_limit', {
    p_bucket: 'review:contact',
    p_key_hash: hashKey(env.IP_HASH_SECRET, review.reviewerContact),
    p_max: 3, p_window: '1 day',
  });
  if (contactCheck.error) {
    console.error('rate limit check failed', contactCheck.error.code);
    return fail('server_error', 'Something went wrong. Please try again shortly.');
  }
  if (!contactCheck.data) return fail('rate_limited', 'You have submitted several times today. Please try again tomorrow.');

  // 6. Pre-screen the free text for the admin
  const flags = screenReview({
    departmentsRotated: review.departmentsRotated,
    wishIKnew: review.wishIKnew,
    bestThing: review.bestThing,
    biggestChallenge: review.biggestChallenge,
    additionalNotes: review.additionalNotes,
  });

  // 7. Save, atomically, as 'pending'
  const { error } = await supabase.rpc('submit_review', { p: toDbPayload(review, flags) });
  if (error) {
    if (error.code === '23505') {
      return fail('duplicate', 'A review from you for this facility and year already exists.');
    }
    console.error('submit_review failed', error.code); // log the code, never show DB internals
    return fail('server_error', 'Something went wrong saving your review. Please try again.');
  }
  return { ok: true };
}
