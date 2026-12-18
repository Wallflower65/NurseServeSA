// src/lib/supabase/admin.ts
// A Supabase client that BYPASSES row level security. Only for trusted server code.
import 'server-only';
import { createClient } from '@supabase/supabase-js';
import { serverEnv } from '../env';

export function createAdminClient() {
  const env = serverEnv();
  return createClient(env.SUPABASE_URL, env.SUPABASE_SECRET_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
