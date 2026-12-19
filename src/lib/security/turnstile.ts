// src/lib/security/turnstile.ts
// Verifies the Cloudflare Turnstile token SERVER-SIDE. A token the browser merely
// claims to have is worthless until Cloudflare confirms it.
import 'server-only';

export async function verifyTurnstile(
  token: string,
  secret: string,
  ip: string | null,
  verifyUrl = 'https://challenges.cloudflare.com/turnstile/v0/siteverify',
): Promise<boolean> {
  if (!token) return false;
  const body = new URLSearchParams({ secret, response: token });
  if (ip) body.set('remoteip', ip);
  try {
    const res = await fetch(verifyUrl, {
      method: 'POST',
      body,
      signal: AbortSignal.timeout(5000),
    });
    const data = (await res.json()) as { success?: boolean };
    return data.success === true;
  } catch {
    return false; // fail CLOSED: if we can't verify, we don't accept
  }
}
