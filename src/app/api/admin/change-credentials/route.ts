import { NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/adminAuth';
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

function badRequest(error: string, status = 400) {
  return NextResponse.json({ error }, { status, headers: { 'Cache-Control': 'no-store' } });
}

async function handlePost(request: Request) {
  const session = await requireAdmin(request);
  if (!session) return badRequest('Unauthorized. Please log in again.', 401);

  const ip = clientIp(request);
  const body = await request.json().catch(() => ({}));
  const challenge = await verifyChallenge(request, 'otp_verify', 'admin-session', {
    token: body.challengeToken,
    nonce: body.challengeNonce,
    honeypot: body.website,
  });
  if (!challenge.ok) {
    await consumeChallengeFailureRate(request, 'otp_verify', 'admin-session').catch(() => null);
    return badRequest('Security check failed. Please reload the page and try again.', 400);
  }
  const gate = await checkThrottle('otp_verify', ip, session.u);
  if (!gate.allowed) return badRequest('Too many attempts. Please wait and try again.', 429);
  const otp = typeof body.otp === 'string' ? body.otp.trim() : '';
  const newUsername = typeof body.newUsername === 'string' ? body.newUsername.trim() : '';
  const newPassword = typeof body.newPassword === 'string' ? body.newPassword : '';

  if (!otp || !newUsername || !newPassword) {
    return badRequest('OTP, new username, and new password are required.');
  }
  if (!USERNAME_RE.test(newUsername)) {
    return badRequest('Username must be 3-64 characters (letters, numbers, . _ @ + -).');
  }
  const passwordError = validatePassword(newPassword);
  if (passwordError) return badRequest(passwordError);

  const credentials = await vercelDb.getCredentials();

  if (!credentials.otpCode || !credentials.otpExpiry) {
    return badRequest('No OTP requested. Please click "Send OTP to Email" first.');
  }
  if (Date.now() > credentials.otpExpiry) {
    return badRequest('OTP has expired. Please request a new OTP.');
  }
  if ((credentials.otpAttempts || 0) >= MAX_OTP_ATTEMPTS) {
    credentials.otpCode = null;
    credentials.otpExpiry = null;
    credentials.otpAttempts = 0;
    await vercelDb.setCredentials(credentials);
    return badRequest('Too many invalid OTP attempts. Please request a new OTP.', 429);
  }

  const isOtpValid = verifyPassword(otp, credentials.otpCode);
  if (!isOtpValid) {
    credentials.otpAttempts = (credentials.otpAttempts || 0) + 1;
    await vercelDb.setCredentials(credentials);
    await recordFailure('otp_verify', ip, session.u).catch(() => null);
    return badRequest('Invalid 6-digit OTP code. Please check your email inbox.', 401);
  }

  credentials.otpCode = null;
  credentials.otpExpiry = null;
  credentials.otpAttempts = 0;
  credentials.username = newUsername;
  credentials.passwordHash = hashPassword(newPassword);
  credentials.resetCount = 0;
  credentials.resetPeriodStart = null;
  // Rotate the session version so every older cookie is invalidated.
  credentials.sessionVersion = (credentials.sessionVersion || 0) + 1;

  await vercelDb.setCredentials(credentials);
  await clearFailures('otp_verify', ip, session.u);
  logger.info('admin credentials changed', { event: 'admin_credentials_change' });

  return NextResponse.json(
    { success: true },
    { headers: { 'Cache-Control': 'no-store' } }
  );
}

export const dynamic = 'force-dynamic';

export function POST(request: Request) {
  return handleRoute('admin-change-credentials', () => handlePost(request));
}
