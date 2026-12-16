import { NextResponse } from 'next/server';
import { vercelDb } from '@/utils/vercelDb';
import { constantTimeCompare, hashPassword, validatePassword } from '@/utils/crypto';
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

function error(message: string, status = 400, retryAfterSec?: number) {
  const headers: Record<string, string> = { 'Cache-Control': 'no-store' };
  if (retryAfterSec) headers['Retry-After'] = String(Math.max(1, retryAfterSec));
  return NextResponse.json({ error: message }, { status, headers });
}

async function handlePost(request: Request) {
  const ip = clientIp(request);
  const body = await request.json().catch(() => ({}));

  const challenge = await verifyChallenge(request, 'recovery', 'recovery', {
    token: body.challengeToken,
    nonce: body.challengeNonce,
    honeypot: body.website,
  });
  if (!challenge.ok) {
    await consumeChallengeFailureRate(request, 'recovery', 'recovery').catch(() => null);
    return error('Security check failed. Please reload the page and try again.');
  }
  const gate = await checkThrottle('recovery', ip, 'recovery');
  if (!gate.allowed) return error('Too many attempts. Please wait and try again.', 429, gate.retryAfterSec || 60);
  if (gate.delayMs > 0) await new Promise((resolve) => setTimeout(resolve, gate.delayMs));

  const configuredKey = (process.env.ADMIN_RECOVERY_KEY || '').trim();
  if (configuredKey.length < 24) {
    // The old database recovery keys were public. Recovery is intentionally
    // disabled unless the owner sets a strong server-only key.
    return error('Recovery key access is disabled. Use the emailed reset code instead.', 410);
  }

  const recoveryKey = typeof body.recoveryKey === 'string' ? body.recoveryKey : '';
  const newPassword = typeof body.newPassword === 'string' ? body.newPassword : '';

  const passwordError = validatePassword(newPassword);
  if (passwordError) return error(passwordError);
  if (!constantTimeCompare(recoveryKey, configuredKey)) {
    const failure = await recordFailure('recovery', ip, 'recovery');
    return error('Invalid recovery key.', 401, failure.allowed ? undefined : failure.retryAfterSec || 60);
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
  await clearFailures('recovery', ip, 'recovery');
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
