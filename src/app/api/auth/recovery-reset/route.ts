import { NextResponse } from 'next/server';
import { vercelDb } from '@/utils/vercelDb';
import { constantTimeCompare, hashPassword, validatePassword } from '@/utils/crypto';
import { handleRoute } from '@/lib/api';
import { logger } from '@/lib/logger';

const WINDOW_MS = 15 * 60 * 1000;
const MAX_REQUESTS = 5;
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

  const configuredKey = (process.env.ADMIN_RECOVERY_KEY || '').trim();
  if (configuredKey.length < 24) {
    // The old database recovery keys were public. Recovery is intentionally
    // disabled unless the owner sets a strong server-only key.
    return error('Recovery key access is disabled. Use the emailed reset code instead.', 410);
  }

  const body = await request.json().catch(() => ({}));
  const recoveryKey = typeof body.recoveryKey === 'string' ? body.recoveryKey : '';
  const newPassword = typeof body.newPassword === 'string' ? body.newPassword : '';

  const passwordError = validatePassword(newPassword);
  if (passwordError) return error(passwordError);
  if (!constantTimeCompare(recoveryKey, configuredKey)) {
    return error('Invalid recovery key.', 401);
  }

  const credentials = await vercelDb.getCredentials();
  credentials.passwordHash = hashPassword(newPassword);
  credentials.otpCode = null;
  credentials.otpExpiry = null;
  credentials.otpAttempts = 0;
  credentials.resetToken = null;
  credentials.resetTokenExpiry = null;
  credentials.resetCount = 0;
  credentials.resetPeriodStart = null;
  credentials.sessionVersion = (credentials.sessionVersion || 0) + 1;
  await vercelDb.setCredentials(credentials);
  logger.info('admin password recovered', { event: 'admin_password_recovery' });

  return NextResponse.json(
    { success: true, message: 'Password updated successfully.' },
    { headers: { 'Cache-Control': 'no-store' } }
  );
}

export const dynamic = 'force-dynamic';

export function POST(request: Request) {
  return handleRoute('auth-recovery-reset', () => handlePost(request));
}
