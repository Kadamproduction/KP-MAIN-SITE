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
  checkThrottle,
  clearFailures,
  clientIp,
  consumeChallengeFailureRate,
  recordFailure,
  verifyChallenge,
} from '@/lib/authChallenge';
import { logger } from '@/lib/logger';

// Valid scrypt salt:hash shape used to equalize timing for unknown accounts.
const DUMMY_HASH = `${'0'.repeat(32)}:${'0'.repeat(128)}`;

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

    // Bot challenge is checked before the password. Missing, forged, replayed,
    // expired or unsolved challenges fail closed with the same safe message.
    const challenge = await verifyChallenge(request, 'login', email, {
      token: body.challengeToken,
      nonce: body.challengeNonce,
      honeypot: body.website,
    });
    if (!challenge.ok) {
      await consumeChallengeFailureRate(request, 'login', email).catch(() => null);
      logger.warn('admin login challenge rejected', {
        event: 'admin_login_challenge_rejected',
        emailHash: auditHash(email),
        ip,
      });
      return noStore({ error: 'Security check failed. Please reload the page and try again.' }, 400);
    }

    // Durable per-IP, per-account and per-IP+account throttle. Per-account
    // failures escalate the challenge/delay; hard temporary lockout is applied
    // to the IP+account pair and IP so the real owner is not globally locked out.
    const gate = await checkThrottle('login', ip, email);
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

    const storedUsername = normalizeUsername(credentials.username);
    const isUserMatch =
      Boolean(email) &&
      (email === storedUsername || email === settingsEmail || email === settingsFromEmail);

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

      await clearFailures('login', ip, email);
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

    // Failed attempts are recorded durably in auth-security.json, never in the
    // credentials object, so SMTP/OTP stored values are not rewritten.
    const failure = await recordFailure('login', ip, email);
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
