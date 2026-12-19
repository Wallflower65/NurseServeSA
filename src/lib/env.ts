// src/lib/env.ts
// Server-only environment variables, validated. `server-only` makes the BUILD FAIL
// if a browser component ever imports this file, so secrets can't leak by accident.
import 'server-only';
import { z } from 'zod';

const schema = z.object({
  SUPABASE_URL: z.url(),
  SUPABASE_SECRET_KEY: z.string().min(20),   // the service-role style key: NEVER NEXT_PUBLIC_
  TURNSTILE_SECRET_KEY: z.string().min(1),
  TURNSTILE_VERIFY_URL: z.url().default('https://challenges.cloudflare.com/turnstile/v0/siteverify'),
  IP_HASH_SECRET: z.string().min(16),        // random string used to hash IPs and contacts
});

// Read lazily (when needed), so `next build` doesn't need secrets.
export function serverEnv() {
  return schema.parse(process.env);
}
