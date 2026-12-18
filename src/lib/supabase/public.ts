// src/lib/supabase/public.ts
// The READ-ONLY connection used for public pages. It uses the PUBLISHABLE key, which
// is safe to expose: the database only lets it read approved data (see migration 2).
// This is NOT the secret key. Never put the secret key in a NEXT_PUBLIC_ variable.
import { createClient } from '@supabase/supabase-js';

export function createPublicClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) {
    throw new Error('Missing NEXT_PUBLIC_SUPABASE_URL or NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY in .env.local');
  }
  return createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
}
