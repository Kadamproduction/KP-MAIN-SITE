import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import {
  ADMIN_COOKIE,
  ADMIN_TTL_MS,
  adminCookieOptions,
  signAdminToken,
  verifyAdminToken,
} from '@/lib/adminToken';

const ALLOWED_ORIGINS = new Set([
  'https://www.kadamproduction.in',
  'https://kadamproduction.in',
  'https://app.kadamproduction.in',
]);
const R2_DEV_URL = 'https://pub-fae002ea80ad4682b9a9920a6ba1bcd3.r2.dev';
const isDev = process.env.NODE_ENV !== 'production';

function mediaOrigins(): string {
  const publicUrl = (process.env.R2_PUBLIC_URL || 'https://assets.kadamproduction.in').replace(/\/+$/, '');
  const origins = Array.from(new Set([publicUrl, R2_DEV_URL])).filter(Boolean);
  return origins.join(' ');
}

function makeNonce(): string {
  const bytes = new Uint8Array(18);
  crypto.getRandomValues(bytes);
  let binary = '';
  for (let i = 0; i < bytes.length; i++) binary += String.fromCharCode(bytes[i]);
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function buildCsp(nonce: string): string {
  const media = mediaOrigins();
  return [
    "default-src 'self'",
    `script-src 'self' 'nonce-${nonce}' 'strict-dynamic'${isDev ? " 'unsafe-eval'" : ''}`,
    "style-src 'self'",
    `style-src-elem 'self' 'nonce-${nonce}'`,
    "style-src-attr 'unsafe-inline'",
    `img-src 'self' data: blob: ${media}`,
    `media-src 'self' blob: ${media}`,
    "font-src 'self' data:",
    `connect-src 'self' ${media}${isDev ? ' ws: wss:' : ''}`,
    "worker-src 'self' blob:",
    "manifest-src 'self'",
    "object-src 'none'",
    "frame-src https://maps.google.com https://www.google.com",
    "frame-ancestors 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    ...(isDev ? [] : ['upgrade-insecure-requests']),
  ].join('; ');
}

function corsHeaders(origin: string | null): Record<string, string> {
  const headers: Record<string, string> = { Vary: 'Origin' };
  if (origin && ALLOWED_ORIGINS.has(origin)) {
    headers['Access-Control-Allow-Origin'] = origin;
    headers['Access-Control-Allow-Credentials'] = 'true';
    headers['Access-Control-Allow-Methods'] = 'GET, POST, OPTIONS';
    headers['Access-Control-Allow-Headers'] = 'Content-Type';
    headers['Access-Control-Max-Age'] = '600';
  }
  return headers;
}

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const nonce = makeNonce();
  const csp = buildCsp(nonce);

  const requestHeaders = new Headers(request.headers);
  requestHeaders.set('x-nonce', nonce);
  requestHeaders.set('Content-Security-Policy', csp);

  const nextWithHeaders = () => NextResponse.next({ request: { headers: requestHeaders } });
  const withCsp = <T extends NextResponse>(response: T): T => {
    response.headers.set('Content-Security-Policy', csp);
    return response;
  };

  const isApi = pathname === '/api' || pathname.startsWith('/api/');

  // CORS preflight: exact origins only, never wildcard with credentials.
  if (isApi && request.method === 'OPTIONS') {
    const response = new NextResponse(null, {
      status: 204,
      headers: corsHeaders(request.headers.get('origin')),
    });
    return withCsp(response);
  }

  // CSRF: reject unsafe requests that clearly come from another origin.
  const unsafe =
    request.method === 'POST' ||
    request.method === 'PUT' ||
    request.method === 'PATCH' ||
    request.method === 'DELETE';
  if (unsafe) {
    const origin = request.headers.get('origin');
    if (origin) {
      const host = request.headers.get('host') || '';
      const sameOrigin = origin === `https://${host}` || origin === `http://${host}`;
      if (!sameOrigin && !ALLOWED_ORIGINS.has(origin)) {
        const response = NextResponse.json(
          { error: 'Forbidden' },
          { status: 403, headers: { 'Cache-Control': 'no-store' } }
        );
        return withCsp(response);
      }
    } else {
      const site = request.headers.get('sec-fetch-site');
      if (site && site === 'cross-site') {
        const response = NextResponse.json(
          { error: 'Forbidden' },
          { status: 403, headers: { 'Cache-Control': 'no-store' } }
        );
        return withCsp(response);
      }
    }
  }

  // API responses: exact-origin CORS allowlist + Vary: Origin.
  if (isApi) {
    const response = withCsp(nextWithHeaders());
    for (const [key, value] of Object.entries(corsHeaders(request.headers.get('origin')))) {
      response.headers.set(key, value);
    }
    response.headers.set('Cache-Control', 'no-store');
    return response;
  }

  // Admin area gate (login page stays reachable).
  if (pathname === '/admin/login') {
    const response = withCsp(nextWithHeaders());
    response.headers.set('Cache-Control', 'private, no-store, max-age=0');
    return response;
  }

  if (pathname === '/admin' || pathname.startsWith('/admin/')) {
    const token = request.cookies.get(ADMIN_COOKIE)?.value;
    const session = await verifyAdminToken(token);

    if (!session) {
      const url = request.nextUrl.clone();
      url.pathname = '/admin/login';
      url.search = '';
      const response = NextResponse.redirect(url);
      response.headers.set('Cache-Control', 'private, no-store, max-age=0');
      withCsp(response);
      if (token) {
        response.cookies.set({
          name: ADMIN_COOKIE,
          value: '',
          ...adminCookieOptions(0),
        });
      }
      return response;
    }

    const response = withCsp(nextWithHeaders());
    response.headers.set('Cache-Control', 'private, no-store, max-age=0');
    response.headers.set('X-Robots-Tag', 'noindex, nofollow, noarchive');

    // Sliding idle timeout: refresh the issued-at while keeping the absolute
    // expiry, session id and version.
    const now = Date.now();
    const issuedAt = typeof session.iat === 'number' ? session.iat : 0;
    if (now - issuedAt > 5 * 60 * 1000) {
      try {
        const refreshed = await signAdminToken(session.u, {
          version: session.v ?? 0,
          exp: Math.min(session.exp, now + ADMIN_TTL_MS),
          iat: now,
          sid: session.sid,
        });
        const remainingSec = Math.max(0, Math.floor((Math.min(session.exp, now + ADMIN_TTL_MS) - now) / 1000));
        response.cookies.set({
          name: ADMIN_COOKIE,
          value: refreshed,
          ...adminCookieOptions(remainingSec),
        });
      } catch {
        // Keep the existing valid cookie if signing fails.
      }
    }
    return response;
  }

  // Public pages: fresh per-request nonce, no CORS wildcard on documents.
  const response = withCsp(nextWithHeaders());
  response.headers.delete('Access-Control-Allow-Origin');
  return response;
}

export const config = {
  // Static assets and public files keep their long-lived cache; all pages and
  // API routes pass through here.
  matcher: ['/((?!_next/static|_next/image|favicon.ico|.*\\.[a-zA-Z0-9]+$).*)'],
};
