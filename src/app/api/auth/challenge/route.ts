import { NextResponse } from 'next/server';
import {
  CHALLENGE_COOKIE,
  challengeCookieOptions,
  issueChallenge,
  type ChallengeScope,
} from '@/lib/authChallenge';
import { handleRoute } from '@/lib/api';

const SCOPES = new Set<ChallengeScope>([
  'session',
  'login',
  'reset',
  'reset_confirm',
  'recovery',
  'smtp_otp',
  'test_smtp',
  'otp_verify',
]);

async function handlePost(request: Request) {
  const body = await request.json().catch(() => ({}));
  const scope = (typeof body.scope === 'string' ? body.scope : 'login') as ChallengeScope;
  const account = typeof body.account === 'string' ? body.account.trim().toLowerCase().slice(0, 254) : '';
  if (!SCOPES.has(scope)) {
    return NextResponse.json(
      { error: 'Invalid challenge scope.' },
      { status: 400, headers: { 'Cache-Control': 'no-store' } }
    );
  }

  const issued = await issueChallenge(request, scope, account);
  const response = NextResponse.json(
    { token: issued.token, difficulty: issued.difficulty, expiresAt: issued.expiresAt, minFillMs: issued.minFillMs },
    { headers: { 'Cache-Control': 'no-store' } }
  );
  response.cookies.set({
    name: CHALLENGE_COOKIE,
    value: issued.sid,
    ...challengeCookieOptions(30 * 60),
  });
  return response;
}

export const dynamic = 'force-dynamic';

export function POST(request: Request) {
  return handleRoute('auth-challenge', () => handlePost(request));
}
