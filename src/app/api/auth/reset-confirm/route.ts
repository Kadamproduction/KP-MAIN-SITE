import { NextResponse } from 'next/server';
import { vercelDb } from '@/utils/vercelDb';
import { hashPassword, validatePassword, verifyPassword } from '@/utils/crypto';
import { handleRoute } from '@/lib/api';
import { logger } from '@/lib/logger';

const MAX_OTP_ATTEMPTS = 5;
const WINDOW_MS = 15 * 60 * 1000;
const MAX_REQUESTS = 10;
const USERNAME_RE = /^[A-Za-z0-9._@+-]{3,64}$/;
const attempts = new Map<string, { count: number; resetAt: number }>();

function rateLimited(ip: string): boolean {
  const now = Date.now();
  const entry = attempts.get(ip);
  if (!entry || now > entry.resetAt) {
    attempts.set(ip, { count: 1, resetAt: now + WINDOW_MS });
    return false;
  }
  entry.count += 1;
  return entry.count > MAX_REQUESTS;
}

function error(message: string, status = 400) {
  return NextResponse.json({ error: message }, { status, headers: { 'Cache-Control': 'no-store' } });
}

async function handlePost(request: Request) {
  const ip =
    request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
    request.headers.get('x-real-ip') ||
    'unknown';
  if (rateLimited(ip)) return error('Too many attempts. Please wait and try again.', 429);

  const body = await request.json().catch(() => ({}));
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
    return error('Invalid or expired OTP code.', 400);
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
