import { NextResponse } from 'next/server';
import { vercelDb } from '@/utils/vercelDb';
import { hashPassword, validatePassword, verifyPassword } from '@/utils/crypto';
import { handleRoute } from '@/lib/api';
import { logger } from '@/lib/logger';
import {
  checkThrottle,
  clearFailures,
  clientIp,
  consumeChallengeFailureRate,
  recordFailure,
  verifyChallenge,
} from '@/lib/authChallenge';

const MAX_OTP_ATTEMPTS = 5;
const USERNAME_RE = /^[A-Za-z0-9._@+-]{3,64}$/;

function error(message: string, status = 400, retryAfterSec?: number) {
  const headers: Record<string, string> = { 'Cache-Control': 'no-store' };
  if (retryAfterSec) headers['Retry-After'] = String(Math.max(1, retryAfterSec));
  return NextResponse.json({ error: message }, { status, headers });
}

async function handlePost(request: Request) {
  const ip = clientIp(request);
  const body = await request.json().catch(() => ({}));
  const account = typeof body.newUsername === 'string' ? body.newUsername.trim().toLowerCase() : 'admin-otp';

  const challenge = await verifyChallenge(request, 'reset_confirm', account, {
    token: body.challengeToken,
    nonce: body.challengeNonce,
    honeypot: body.website,
  });
  if (!challenge.ok) {
    await consumeChallengeFailureRate(request, 'reset_confirm', account).catch(() => null);
    return error('Security check failed. Please reload the page and try again.');
  }
  const gate = await checkThrottle('reset_confirm', ip, account);
  if (!gate.allowed) return error('Too many attempts. Please wait and try again.', 429, gate.retryAfterSec || 60);
  if (gate.delayMs > 0) await new Promise((resolve) => setTimeout(resolve, gate.delayMs));

  const otp = typeof body.otp === 'string' ? body.otp.trim() : '';
  const newUsername = typeof body.newUsername === 'string' ? body.newUsername.trim() : '';
  const newPassword = typeof body.newPassword === 'string' ? body.newPassword : '';

  if (!otp || !newUsername || !newPassword) {
    return error('Missing 6-digit OTP, new username, or new password.');
  }
  if (!USERNAME_RE.test(newUsername)) {
    return error('Username must be 3-64 characters (letters, numbers, . _ @ + -).');
  }
  const passwordError = validatePassword(newPassword);
  if (passwordError) return error(passwordError);

  const credentials = await vercelDb.getCredentials();

  if (!credentials.otpCode || !credentials.otpExpiry) {
    return error('Invalid or expired OTP code.');
  }
  if (Date.now() > credentials.otpExpiry) {
    credentials.otpCode = null;
    credentials.otpExpiry = null;
    credentials.otpAttempts = 0;
    await vercelDb.setCredentials(credentials);
    return error('OTP has expired. Please request a new OTP.');
  }
  if ((credentials.otpAttempts || 0) >= MAX_OTP_ATTEMPTS) {
    credentials.otpCode = null;
    credentials.otpExpiry = null;
    credentials.otpAttempts = 0;
    await vercelDb.setCredentials(credentials);
    return error('Too many invalid OTP attempts. Please request a new OTP.', 429);
  }

  if (!verifyPassword(otp, credentials.otpCode)) {
    credentials.otpAttempts = (credentials.otpAttempts || 0) + 1;
    await vercelDb.setCredentials(credentials);
    const failure = await recordFailure('reset_confirm', ip, account);
    return error('Invalid or expired OTP code.', failure.allowed ? 400 : 429, failure.allowed ? undefined : failure.retryAfterSec || 60);
  }

  credentials.username = newUsername;
  credentials.passwordHash = hashPassword(newPassword);
  credentials.otpCode = null;
  credentials.otpExpiry = null;
  credentials.otpAttempts = 0;
  credentials.resetToken = null;
  credentials.resetTokenExpiry = null;
  credentials.resetCount = 0;
  credentials.resetPeriodStart = null;
  credentials.lastOtpSentAt = null;
  // Rotate the session version so every older cookie is invalidated.
  credentials.sessionVersion = (credentials.sessionVersion || 0) + 1;

  await vercelDb.setCredentials(credentials);
  await clearFailures('reset_confirm', ip, account);
  logger.info('admin password reset completed', { event: 'admin_password_reset' });

  return NextResponse.json(
    { success: true, message: 'Admin credentials updated successfully.' },
    { headers: { 'Cache-Control': 'no-store' } }
  );
}

export const dynamic = 'force-dynamic';

export function POST(request: Request) {
  return handleRoute('auth-reset-confirm', () => handlePost(request));
}
