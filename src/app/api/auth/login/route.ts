import { NextResponse } from 'next/server';
import { vercelDb } from '@/utils/vercelDb';
import { verifyPassword } from '@/utils/crypto';
import { ADMIN_COOKIE, ADMIN_TTL_MS, signAdminToken } from '@/lib/adminToken';
import { config } from '@/lib/config';

// In-memory IP throttle. Vercel keeps one instance warm most of the time and
// the account lockout below is the durable limit; this just stops rapid sprays.
const LOGIN_WINDOW_MS = 10 * 60 * 1000;
const LOGIN_MAX_ATTEMPTS = 12;
const loginAttempts = new Map<string, { count: number; resetAt: number }>();

function isRateLimited(ip: string): boolean {
  const now = Date.now();
  if (loginAttempts.size > 5000) {
    for (const [key, entry] of loginAttempts) {
      if (now > entry.resetAt) loginAttempts.delete(key);
    }
  }
  const entry = loginAttempts.get(ip);
  if (!entry || now > entry.resetAt) {
    loginAttempts.set(ip, { count: 1, resetAt: now + LOGIN_WINDOW_MS });
    return false;
  }
  entry.count += 1;
  return entry.count > LOGIN_MAX_ATTEMPTS;
}

// Usernames are normalized, but passwords are always compared exactly as the
// admin typed them. Stripping quotes/whitespace silently changed credentials.
function normalizeUsername(value: unknown): string {
  if (typeof value !== 'string') return '';
  return value
    .replace(/[\u200B-\u200D\uFEFF\u200E\u200F\u202A-\u202E]/g, '')
    .trim()
    .toLowerCase()
    .slice(0, 254);
}

function noStore(body: Record<string, unknown>, status = 200): NextResponse {
  return NextResponse.json(body, { status, headers: { 'Cache-Control': 'no-store' } });
}

const delay = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

export async function POST(request: Request) {
  const startTime = Date.now();
  try {
    const ip =
      request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
      request.headers.get('x-real-ip') ||
      'unknown';

    if (isRateLimited(ip)) {
      return noStore({ error: 'Too many attempts. Please wait a few minutes and try again.' }, 429);
    }

    const body = await request.json().catch(() => ({}));
    const email = normalizeUsername(body.email);
    const password = typeof body.password === 'string' ? body.password : '';

    if (!email || !password) {
      return noStore({ error: 'Email and password are required.' }, 400);
    }

    const credentials = await vercelDb.getCredentials();

    let settingsEmail = '';
    let settingsFromEmail = '';
    try {
      const settings = await vercelDb.getSettings();
      settingsEmail = normalizeUsername(settings.email);
      settingsFromEmail = normalizeUsername(settings.from_email);
    } catch {
      // Username login still works when the private settings read fails.
    }

    const now = Date.now();
    if (credentials.resetPeriodStart && now >= credentials.resetPeriodStart) {
      credentials.resetCount = 0;
      credentials.resetPeriodStart = null;
    }

    if (credentials.resetPeriodStart && now < credentials.resetPeriodStart) {
      const remainingMinutes = Math.max(1, Math.ceil((credentials.resetPeriodStart - now) / 60000));
      return noStore(
        { error: `Too many failed login attempts. Account is locked. Please try again in ${remainingMinutes} minutes.` },
        403
      );
    }

    const storedUsername = normalizeUsername(credentials.username);
    const isUserMatch =
      Boolean(email) &&
      (email === storedUsername || email === settingsEmail || email === settingsFromEmail);

    const isPassMatch = isUserMatch
      ? verifyPassword(password, credentials.passwordHash)
      : false;

    if (isUserMatch && isPassMatch) {
      credentials.resetCount = 0;
      credentials.resetPeriodStart = null;
      await vercelDb.setCredentials(credentials);

      const token = await signAdminToken(storedUsername || 'admin');

      const elapsed = Date.now() - startTime;
      if (elapsed < 300) await delay(300 - elapsed);

      loginAttempts.delete(ip);

      const response = noStore({
        success: true,
        user: {
          id: 'admin-id-1',
          email: settingsFromEmail || settingsEmail || storedUsername,
        },
      });
      response.cookies.set({
        name: ADMIN_COOKIE,
        value: token,
        path: '/',
        maxAge: Math.floor(ADMIN_TTL_MS / 1000),
        sameSite: 'strict',
        secure: config.isProduction,
        httpOnly: true,
      });
      return response;
    }

    const failedAttempts = (credentials.resetCount || 0) + 1;
    credentials.resetCount = failedAttempts;
    if (failedAttempts >= 5) {
      credentials.resetPeriodStart = Date.now() + 15 * 60 * 1000;
    }
    await vercelDb.setCredentials(credentials);

    const elapsed = Date.now() - startTime;
    if (elapsed < 300) await delay(300 - elapsed);

    return noStore({ error: 'Invalid login credentials.' }, 401);
  } catch (err) {
    console.error('[auth/login] unexpected error', err instanceof Error ? err.name : 'unknown');
    return noStore({ error: 'Login service is unavailable. Please try again.' }, 500);
  }
}

export const dynamic = 'force-dynamic';
