// Signed admin session tokens. Edge-safe (Web Crypto only) so the middleware,
// route handlers and Node code all verify them the same way.
//
// Token format: base64url(JSON payload) + "." + base64url(HMAC-SHA256)

import { config } from './config';

export const ADMIN_COOKIE = 'admin_token';
/** Absolute session lifetime. */
export const ADMIN_TTL_MS = 24 * 60 * 60 * 1000;
/** Sliding idle lifetime; refreshed while the admin keeps working. */
export const ADMIN_IDLE_MS = 8 * 60 * 60 * 1000;

export type AdminTokenPayload = {
  /** account identifier (username) */
  u: string;
  /** expiry, epoch ms */
  exp: number;
  /** issued-at, epoch ms; used for the idle timeout */
  iat?: number;
  /** random session identifier, rotated on each login */
  sid?: string;
  /** session version, rotated on login, logout and password change */
  v?: number;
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

function randomId(): string {
  const bytes = new Uint8Array(16);
  crypto.getRandomValues(bytes);
  let binary = '';
  for (let i = 0; i < bytes.length; i++) binary += String.fromCharCode(bytes[i]);
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

export async function signAdminToken(
  username: string,
  opts: { version?: number; exp?: number; iat?: number; sid?: string } = {}
): Promise<string> {
  const key = await hmacKey();
  if (!key) throw new Error('ADMIN_AUTH_SECRET is not configured');

  const now = Date.now();
  const payload: AdminTokenPayload = {
    u: username,
    exp: opts.exp ?? now + ADMIN_TTL_MS,
    iat: opts.iat ?? now,
    sid: opts.sid ?? randomId(),
    v: opts.version ?? 0,
  };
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
    const now = Date.now();
    if (!payload || typeof payload.u !== 'string' || typeof payload.exp !== 'number') return null;
    if (now > payload.exp) return null;

    // Tokens issued before the idle timeout existed carry no iat. Treat them
    // as issued at the start of the absolute window so they stay valid.
    const issuedAt =
      typeof payload.iat === 'number' && Number.isFinite(payload.iat)
        ? payload.iat
        : payload.exp - ADMIN_TTL_MS;
    if (now - issuedAt > ADMIN_IDLE_MS) return null;

    return payload;
  } catch {
    return null;
  }
}

/** Cookie options shared by login, refresh and logout. */
export function adminCookieOptions(maxAgeSeconds: number) {
  return {
    httpOnly: true,
    secure: config.isProduction,
    sameSite: 'strict' as const,
    path: '/',
    maxAge: maxAgeSeconds,
  };
}

/**
 * Reads the admin token from a Bearer header or the signed HttpOnly cookie.
 * The browser never receives the token, so a request-body token is no longer
 * accepted; that keeps it out of client JS and request logs.
 */
export async function adminTokenFrom(request: Request): Promise<AdminTokenPayload | null> {
  const header = request.headers.get('authorization');
  const bearer = header?.toLowerCase().startsWith('bearer ') ? header.slice(7).trim() : null;
  const cookie = request.headers
    .get('cookie')
    ?.match(/(?:^|;\s*)admin_token=([^;]+)/)?.[1];

  const candidates = [bearer, cookie ? decodeURIComponent(cookie) : null];
  for (const candidate of candidates) {
    const payload = await verifyAdminToken(candidate);
    if (payload) return payload;
  }
  return null;
}
