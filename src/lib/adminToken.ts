// Signed admin session tokens. Edge-safe (Web Crypto only) so the middleware,
// route handlers and Node code all verify them the same way.
//
// Token format: base64url(JSON payload) + "." + base64url(HMAC-SHA256)

import { config } from './config';

export const ADMIN_COOKIE = 'admin_token';
export const ADMIN_TTL_MS = 24 * 60 * 60 * 1000;

export type AdminTokenPayload = {
  /** account identifier (username) */
  u: string;
  /** expiry, epoch ms */
  exp: number;
};

function secret(): string | null {
  const s = config.admin.secret;
  if (s && s.trim().length >= 16) return s;
  if (!config.isProduction) {
    return 'kadam-admin-local-development-secret';
  }
  return null;
}

function b64urlEncode(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i++) binary += String.fromCharCode(bytes[i]);
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function b64urlDecode(value: string): Uint8Array<ArrayBuffer> {
  const padded = value.replace(/-/g, '+').replace(/_/g, '/');
  const binary = atob(padded + '='.repeat((4 - (padded.length % 4)) % 4));
  const out = new Uint8Array(new ArrayBuffer(binary.length));
  for (let i = 0; i < binary.length; i++) out[i] = binary.charCodeAt(i);
  return out;
}

async function hmacKey(): Promise<CryptoKey | null> {
  const s = secret();
  if (!s) return null;
  return crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(s),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign', 'verify']
  );
}

export async function signAdminToken(username: string): Promise<string> {
  const key = await hmacKey();
  if (!key) throw new Error('ADMIN_AUTH_SECRET is not configured');

  const payload: AdminTokenPayload = { u: username, exp: Date.now() + ADMIN_TTL_MS };
  const body = b64urlEncode(new TextEncoder().encode(JSON.stringify(payload)));
  const signature = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(body));
  return `${body}.${b64urlEncode(new Uint8Array(signature))}`;
}

export async function verifyAdminToken(token?: string | null): Promise<AdminTokenPayload | null> {
  if (!token || typeof token !== 'string') return null;
  const key = await hmacKey();
  if (!key) return null;

  const [body, signature] = token.split('.');
  if (!body || !signature) return null;

  try {
    const valid = await crypto.subtle.verify(
      'HMAC',
      key,
      b64urlDecode(signature),
      new TextEncoder().encode(body)
    );
    if (!valid) return null;

    const payload = JSON.parse(new TextDecoder().decode(b64urlDecode(body))) as AdminTokenPayload;
    if (!payload || typeof payload.exp !== 'number' || Date.now() > payload.exp) return null;
    return payload;
  } catch {
    return null;
  }
}

/**
 * Reads the admin token from a request body value, a Bearer header or the
 * HttpOnly-style cookie, in that order. Returns null when none is valid.
 */
export async function adminTokenFrom(
  request: Request,
  bodyToken?: unknown
): Promise<AdminTokenPayload | null> {
  const header = request.headers.get('authorization');
  const bearer = header?.toLowerCase().startsWith('bearer ') ? header.slice(7).trim() : null;
  const cookie = request.headers
    .get('cookie')
    ?.match(/(?:^|;\s*)admin_token=([^;]+)/)?.[1];

  const candidates = [
    typeof bodyToken === 'string' ? bodyToken : null,
    bearer,
    cookie ? decodeURIComponent(cookie) : null,
  ];

  for (const candidate of candidates) {
    const payload = await verifyAdminToken(candidate);
    if (payload) return payload;
  }
  return null;
}
