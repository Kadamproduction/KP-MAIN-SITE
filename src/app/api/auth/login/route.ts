import crypto from 'crypto';
import { NextResponse } from 'next/server';
import { vercelDb } from '@/utils/vercelDb';
import { verifyPassword } from '@/utils/crypto';
import {
  ADMIN_COOKIE,
  ADMIN_TTL_MS,
  adminCookieOptions,
  signAdminToken,
} from '@/lib/adminToken';
import {
  checkLoginAllowed,
  clearLoginFailures,
  recordLoginFailure,
} from '@/lib/loginGuard';
import { logger } from '@/lib/logger';

// Valid scrypt salt:hash shape used to equalize timing for unknown accounts.
const DUMMY_HASH = `${'0'.repeat(32)}:${'0'.repeat(128)}`;

function clientIp(request: Request): string {
  return (
    request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
    request.headers.get('x-real-ip') ||
    'unknown'
  );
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

function noStore(body: Record<string, unknown>, status = 200, extra?: Record<string, string>): NextResponse {
  return NextResponse.json(body, {
    status,
    headers: { 'Cache-Control': 'no-store', ...(extra || {}) },
  });
}

const delay = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

function auditHash(email: string): string {
  return crypto.createHash('sha256').update(email).digest('hex').slice(0, 16);
}

export async function POST(request: Request) {
  const startTime = Date.now();
  const ip = clientIp(request);
  try {
    const body = await request.json().catch(() => ({}));
    const email = normalizeUsername(body.email);
    const password = typeof body.password === 'string' ? body.password : '';

    if (!email || !password) {
      return noStore({ error: 'Invalid login credentials.' }, 400);
    }

    // Per-IP and per-account throttle with progressive delay and temporary lockout.
    const gate = checkLoginAllowed(ip, email);
    if (!gate.allowed) {
      logger.warn('admin login throttled', {
        event: 'admin_login_throttled',
        emailHash: auditHash(email),
        ip,
      });
      return noStore(
        { error: 'Too many login attempts. Please try again later.' },
        429,
        { 'Retry-After': String(gate.retryAfterSec || 60) }
      );
    }
    if (gate.delayMs > 0) await delay(gate.delayMs);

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

    const storedUsername = normalizeUsername(credentials.username);
    const isUserMatch =
      Boolean(email) &&
      (email === storedUsername || email === settingsEmail || email === settingsFromEmail);

    // Durable per-account temporary lockout (only for the real account, so an
    // attacker cannot lock it out by guessing random names).
    if (isUserMatch && credentials.resetPeriodStart && now < credentials.resetPeriodStart) {
      const remainingMinutes = Math.max(
        1,
        Math.ceil((credentials.resetPeriodStart - now) / 60000)
      );
      logger.warn('admin login locked', {
        event: 'admin_login_locked',
        emailHash: auditHash(email),
        ip,
      });
      return noStore(
        { error: 'Too many login attempts. Please try again later.' },
        429,
        { 'Retry-After': String(remainingMinutes * 60) }
      );
    }

    // Always run the slow password check, even for an unknown account.
    const isPassMatch = verifyPassword(
      password,
      (isUserMatch ? credentials.passwordHash : '') || DUMMY_HASH
    );
    const authenticated = isUserMatch && isPassMatch;

    if (authenticated) {
      const nextVersion =
        (typeof credentials.sessionVersion === 'number' ? credentials.sessionVersion : 0) + 1;
      credentials.resetCount = 0;
      credentials.resetPeriodStart = null;
      credentials.sessionVersion = nextVersion;
      await vercelDb.setCredentials(credentials);

      // Session rotation: each login gets a fresh token id and version, so any
      // older cookie is no longer accepted.
      const token = await signAdminToken(storedUsername || 'admin', { version: nextVersion });

      const elapsed = Date.now() - startTime;
      if (elapsed < 300) await delay(300 - elapsed);

      clearLoginFailures(ip, email);
      logger.info('admin login success', {
        event: 'admin_login_success',
        emailHash: auditHash(email),
        ip,
      });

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
        ...adminCookieOptions(Math.floor(ADMIN_TTL_MS / 1000)),
      });
      return response;
    }

    if (isUserMatch) {
      const failedAttempts = (credentials.resetCount || 0) + 1;
      credentials.resetCount = failedAttempts;
      if (failedAttempts >= 5) {
        credentials.resetPeriodStart = Date.now() + 15 * 60 * 1000;
      }
      await vercelDb.setCredentials(credentials);
    }

    const failure = recordLoginFailure(ip, email);
    logger.warn('admin login failed', {
      event: 'admin_login_failure',
      emailHash: auditHash(email),
      ip,
    });

    const elapsed = Date.now() - startTime;
    const wait = Math.max(300, failure.delayMs) - elapsed;
    if (wait > 0) await delay(wait);

    return noStore({ error: 'Invalid login credentials.' }, 401);
  } catch (err) {
    logger.error('admin login unexpected error', {
      event: 'admin_login_error',
      error: err instanceof Error ? err.name : 'unknown',
    });
    return noStore({ error: 'Login service is unavailable. Please try again.' }, 500);
  }
}

export const dynamic = 'force-dynamic';
