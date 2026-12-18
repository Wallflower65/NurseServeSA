// src/lib/security/request.ts
import 'server-only';
import { createHmac } from 'node:crypto';

/** First address in x-forwarded-for (set by Netlify/Vercel). Null if unknown. */
export function getClientIp(h: Headers): string | null {
  const forwarded = h.get('x-forwarded-for');
  if (forwarded) return forwarded.split(',')[0].trim() || null;
  return h.get('x-real-ip');
}

/** One-way keyed hash. We store this, never the raw IP address or contact (POPIA data minimisation). */
export function hashKey(secret: string, value: string): string {
  return createHmac('sha256', secret).update(value).digest('hex');
}
