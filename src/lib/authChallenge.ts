// Durable, self-hosted bot challenge and auth throttle state for the main site.
// State lives in R2 (auth-security.json), never in memory only, so serverless
// instances share the same challenges, counters and lockouts.
import crypto from 'crypto';
import { GetObjectCommand, PutObjectCommand } from '@aws-sdk/client-s3';
import { s3 } from '@/utils/s3';
import { config } from '@/lib/config';

export type ChallengeScope = 'session' | 'login' | 'reset' | 'reset_confirm' | 'recovery' | 'smtp_otp' | 'test_smtp' | 'otp_verify';

type ChallengeRecord = {
  exp: number;
  scope: ChallengeScope;
  accountHash: string;
  ipHash: string;
  sid: string;
  difficulty: number;
  fresh: boolean;
};
type FailureEntry = { count: number; firstAt: number; lastAt: number; lockedUntil?: number };
type ChallengeSession = { firstSeen: number; exp: number };
type SecurityState = {
  version: 1;
  challenges: Record<string, ChallengeRecord>;
  sessions: Record<string, ChallengeSession>;
  failures: Record<string, FailureEntry>;
  otpSends: Record<string, number[]>;
};

const AUTH_STORE_KEY = 'auth-security.json';
export const CHALLENGE_COOKIE = 'kp_chal_sid';
export const MIN_FILL_MS = 1500;
const CHALLENGE_TTL_MS = 10 * 60 * 1000;
const SESSION_TTL_MS = 30 * 60 * 1000;
const FAILURE_WINDOW_MS = 15 * 60 * 1000;
const LOCK_MS = 15 * 60 * 1000;
const LOCK_PAIR_AFTER = 5;
const LOCK_IP_AFTER = 20;
const BASE_DELAY_MS = 250;
const MAX_DELAY_MS = 3000;
const HOUR_MS = 60 * 60 * 1000;
const DAY_MS = 24 * HOUR_MS;
const OTP_COOLDOWN_MS = 60 * 1000;
const OTP_LIMITS = {
  reset: { accountHour: 5, accountDay: 10, ipHour: 10, ipDay: 25 },
  smtp_otp: { accountHour: 5, accountDay: 10, ipHour: 10, ipDay: 25 },
  test_smtp: { accountHour: 5, accountDay: 10, ipHour: 10, ipDay: 25 },
} as const;

function emptyState(): SecurityState {
  return { version: 1, challenges: {}, sessions: {}, failures: {}, otpSends: {} };
}

function isMissing(err: unknown): boolean {
  const e = err as { name?: string; code?: string; $metadata?: { httpStatusCode?: number } } | null;
  return e?.name === 'NoSuchKey' || e?.code === 'NoSuchKey' || e?.$metadata?.httpStatusCode === 404;
}

async function readState(): Promise<SecurityState> {
  try {
    const res = await s3.send(new GetObjectCommand({ Bucket: config.r2.bucket, Key: AUTH_STORE_KEY }));
    const raw = await res.Body?.transformToString();
    const parsed = raw ? JSON.parse(raw) : null;
    if (!parsed || typeof parsed !== 'object') return emptyState();
    return {
      version: 1,
      challenges: parsed.challenges && typeof parsed.challenges === 'object' ? parsed.challenges : {},
      sessions: parsed.sessions && typeof parsed.sessions === 'object' ? parsed.sessions : {},
      failures: parsed.failures && typeof parsed.failures === 'object' ? parsed.failures : {},
      otpSends: parsed.otpSends && typeof parsed.otpSends === 'object' ? parsed.otpSends : {},
    };
  } catch (err) {
    if (isMissing(err)) return emptyState();
    throw err;
  }
}

async function writeState(state: SecurityState): Promise<void> {
  await s3.send(new PutObjectCommand({
    Bucket: config.r2.bucket,
    Key: AUTH_STORE_KEY,
    Body: JSON.stringify(state),
    ContentType: 'application/json',
    CacheControl: 'no-store, max-age=0',
  }));
}

function prune(state: SecurityState, now = Date.now()): void {
  for (const [key, value] of Object.entries(state.challenges)) {
    if (!value || value.exp <= now) delete state.challenges[key];
  }
  for (const [key, value] of Object.entries(state.sessions)) {
    if (!value || value.exp <= now) delete state.sessions[key];
  }
  for (const [key, value] of Object.entries(state.failures)) {
    const locked = value.lockedUntil && value.lockedUntil > now;
    if (!locked && now - value.firstAt > FAILURE_WINDOW_MS) delete state.failures[key];
  }
  for (const [key, list] of Object.entries(state.otpSends)) {
    const kept = (Array.isArray(list) ? list : []).filter((t) => now - t < DAY_MS);
    if (kept.length) state.otpSends[key] = kept;
    else delete state.otpSends[key];
  }
}

async function update<T>(fn: (state: SecurityState) => T | Promise<T>): Promise<T> {
  const state = await readState();
  prune(state);
  const result = await fn(state);
  await writeState(state);
  return result;
}

function sha(value: string): string {
  return crypto.createHash('sha256').update(value).digest('hex');
}
export function hashAccount(account: string): string {
  return sha(account.trim().toLowerCase()).slice(0, 32);
}
function hashIp(ip: string): string {
  return sha(ip || 'unknown').slice(0, 32);
}
function hashDestination(destination: string): string {
  return sha(destination.trim().toLowerCase()).slice(0, 32);
}
function safeEqual(a: string, b: string): boolean {
  const ba = Buffer.from(a);
  const bb = Buffer.from(b);
  return ba.length === bb.length && crypto.timingSafeEqual(ba, bb);
}
function b64url(input: Buffer | string): string {
  return Buffer.from(input).toString('base64url');
}
function signingKey(): Buffer {
  const material = config.admin.secret || (config.isProduction ? '' : 'kadam-admin-local-development-secret');
  if (!material) throw new Error('ADMIN_AUTH_SECRET is not configured');
  return crypto.createHash('sha256').update(`kp-auth-challenge:${material}`).digest();
}
function signPayload(payload: string): string {
  return crypto.createHmac('sha256', signingKey()).update(payload).digest('base64url');
}

export function clientIp(request: Request): string {
  return (
    request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
    request.headers.get('x-real-ip')?.trim() ||
    'unknown'
  ).slice(0, 64);
}

export function cookieSid(request: Request): string | null {
  const raw = request.headers.get('cookie')?.match(new RegExp(`(?:^|;\\s*)${CHALLENGE_COOKIE}=([^;]+)`))?.[1];
  if (!raw) return null;
  const value = decodeURIComponent(raw);
  return /^[a-f0-9]{32}$/i.test(value) ? value : null;
}

function activeLock(entry: FailureEntry | undefined, now: number): number {
  if (!entry) return 0;
  if (entry.lockedUntil && entry.lockedUntil > now) return entry.lockedUntil - now;
  return 0;
}
function activeCount(entry: FailureEntry | undefined, now: number): number {
  if (!entry || now - entry.firstAt > FAILURE_WINDOW_MS) return 0;
  return entry.count;
}
function difficultyFor(count: number): number {
  if (count >= 3) return 11;
  if (count >= 2) return 9;
  if (count >= 1) return 6;
  return 0;
}
function failureKeys(scope: ChallengeScope, ip: string, account: string) {
  const ipH = hashIp(ip);
  const acctH = hashAccount(account);
  return {
    ip: `${scope}:ip:${ipH}`,
    acct: `${scope}:acct:${acctH}`,
    pair: `${scope}:pair:${ipH}:${acctH}`,
  };
}

export type ThrottleStatus = {
  allowed: boolean;
  retryAfterSec?: number;
  delayMs: number;
  difficulty: number;
};

export async function checkThrottle(scope: ChallengeScope, ip: string, account: string): Promise<ThrottleStatus> {
  const state = await readState();
  const now = Date.now();
  const keys = failureKeys(scope, ip, account);
  const ipE = state.failures[keys.ip];
  const acctE = state.failures[keys.acct];
  const pairE = state.failures[keys.pair];
  const lock = Math.max(activeLock(ipE, now), activeLock(pairE, now));
  if (lock > 0) return { allowed: false, retryAfterSec: Math.max(1, Math.ceil(lock / 1000)), delayMs: 0, difficulty: 11 };
  const count = Math.max(activeCount(ipE, now), activeCount(acctE, now), activeCount(pairE, now));
  const delayMs = count > 0 ? Math.min(MAX_DELAY_MS, BASE_DELAY_MS * Math.pow(2, count - 1)) : 0;
  return { allowed: true, delayMs, difficulty: difficultyFor(count) };
}

export async function recordFailure(scope: ChallengeScope, ip: string, account: string): Promise<ThrottleStatus> {
  return update((state) => {
    const now = Date.now();
    const keys = failureKeys(scope, ip, account);
    const bump = (key: string, lockAfter: number | null) => {
      const prev = state.failures[key];
      const entry: FailureEntry = !prev || now - prev.firstAt > FAILURE_WINDOW_MS
        ? { count: 1, firstAt: now, lastAt: now }
        : { count: prev.count + 1, firstAt: prev.firstAt, lastAt: now };
      const keepLock = prev?.lockedUntil && prev.lockedUntil > now ? prev.lockedUntil : undefined;
      if (keepLock) entry.lockedUntil = keepLock;
      else if (lockAfter && entry.count >= lockAfter) entry.lockedUntil = now + LOCK_MS;
      state.failures[key] = entry;
      return entry;
    };
    const ipE = bump(keys.ip, LOCK_IP_AFTER);
    const acctE = bump(keys.acct, null);
    const pairE = bump(keys.pair, LOCK_PAIR_AFTER);
    const lock = Math.max(activeLock(ipE, now), activeLock(pairE, now));
    if (lock > 0) return { allowed: false, retryAfterSec: Math.max(1, Math.ceil(lock / 1000)), delayMs: 0, difficulty: 11 };
    const count = Math.max(activeCount(ipE, now), activeCount(acctE, now), activeCount(pairE, now));
    return {
      allowed: true,
      delayMs: Math.min(MAX_DELAY_MS, BASE_DELAY_MS * Math.pow(2, Math.max(0, count - 1))),
      difficulty: difficultyFor(count),
    };
  });
}

export async function clearFailures(scope: ChallengeScope, ip: string, account: string): Promise<void> {
  try {
    await update((state) => {
      for (const key of Object.values(failureKeys(scope, ip, account))) delete state.failures[key];
    });
  } catch {
    // A successful login must not fail because counter cleanup failed.
  }
}

export type IssuedChallenge = {
  token: string;
  difficulty: number;
  expiresAt: number;
  minFillMs: number;
  sid: string;
};

export async function issueChallenge(request: Request, scope: ChallengeScope, account: string): Promise<IssuedChallenge> {
  const ip = clientIp(request);
  const now = Date.now();
  const existingSid = cookieSid(request);
  const sid = existingSid || crypto.randomBytes(16).toString('hex');
  return update((state) => {
    const session = state.sessions[sid];
    const fresh = !(session && session.exp > now);
    const firstSeen = fresh ? now : session.firstSeen;
    state.sessions[sid] = { firstSeen, exp: now + SESSION_TTL_MS };

    const keys = failureKeys(scope, ip, account);
    const count = Math.max(
      activeCount(state.failures[keys.ip], now),
      activeCount(state.failures[keys.acct], now),
      activeCount(state.failures[keys.pair], now)
    );
    const difficulty = difficultyFor(count);
    const jti = crypto.randomBytes(18).toString('hex');
    const exp = now + CHALLENGE_TTL_MS;
    const record: ChallengeRecord = {
      exp,
      scope,
      accountHash: hashAccount(account),
      ipHash: hashIp(ip),
      sid,
      difficulty,
      fresh,
    };
    state.challenges[jti] = record;
    const payload = b64url(JSON.stringify({ jti, scope, acct: record.accountHash, ip: record.ipHash, sid, iat: now, firstSeen, exp, difficulty, fresh }));
    return { token: `${payload}.${signPayload(payload)}`, difficulty, expiresAt: exp, minFillMs: MIN_FILL_MS, sid };
  });
}

function leadingZeroBits(hex: string): number {
  let bits = 0;
  for (const ch of hex) {
    const n = parseInt(ch, 16);
    if (n === 0) { bits += 4; continue; }
    if (n < 2) return bits + 3;
    if (n < 4) return bits + 2;
    if (n < 8) return bits + 1;
    return bits;
  }
  return bits;
}

export type ChallengeInput = {
  token?: unknown;
  nonce?: unknown;
  honeypot?: unknown;
};

export async function verifyChallenge(
  request: Request,
  scope: ChallengeScope,
  account: string,
  input: ChallengeInput
): Promise<{ ok: true } | { ok: false }> {
  try {
    if (typeof input.honeypot === 'string' && input.honeypot.trim() !== '') return { ok: false };
    const token = typeof input.token === 'string' ? input.token : '';
    const nonce = typeof input.nonce === 'string' ? input.nonce : '';
    const sid = cookieSid(request);
    if (!token || !nonce || !/^\d{1,20}$/.test(nonce) || !sid) return { ok: false };
    const [payload, sig, extra] = token.split('.');
    if (!payload || !sig || extra) return { ok: false };
    if (!safeEqual(sig, signPayload(payload))) return { ok: false };
    let parsed: { jti?: string; scope?: string; acct?: string; ip?: string; sid?: string; iat?: number; firstSeen?: number; exp?: number; difficulty?: number; fresh?: boolean };
    try {
      parsed = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
    } catch {
      return { ok: false };
    }
    const now = Date.now();
    const ip = clientIp(request);
    if (!parsed.jti || parsed.scope !== scope) return { ok: false };
    if (parsed.acct !== hashAccount(account) || parsed.ip !== hashIp(ip) || parsed.sid !== sid) return { ok: false };
    if (typeof parsed.exp !== 'number' || parsed.exp <= now) return { ok: false };
    if (typeof parsed.iat !== 'number' || parsed.iat > now + 5000) return { ok: false };
    if (typeof parsed.firstSeen !== 'number' || now - parsed.firstSeen < MIN_FILL_MS || parsed.fresh === true) return { ok: false };
    if (typeof parsed.difficulty !== 'number' || parsed.difficulty < 0 || parsed.difficulty > 18) return { ok: false };

    // Consume the challenge first so a token can never be replayed, even when
    // the later proof, password or OTP check fails.
    const consumed = await update((state) => {
      const rec = state.challenges[parsed.jti as string];
      if (!rec || rec.exp <= now || rec.scope !== scope || rec.accountHash !== parsed.acct || rec.ipHash !== parsed.ip || rec.sid !== sid) {
        return { ok: false as const, required: 11 };
      }
      delete state.challenges[parsed.jti as string];
      const keys = failureKeys(scope, ip, account);
      const count = Math.max(
        activeCount(state.failures[keys.ip], now),
        activeCount(state.failures[keys.acct], now),
        activeCount(state.failures[keys.pair], now)
      );
      return { ok: true as const, required: Math.max(rec.difficulty, difficultyFor(count)) };
    });
    if (!consumed.ok) return { ok: false };

    const proof = crypto.createHash('sha256').update(`${token}:${nonce}`).digest('hex');
    if (leadingZeroBits(proof) < consumed.required) return { ok: false };
    return { ok: true };
  } catch {
    return { ok: false };
  }
}

export async function consumeChallengeFailureRate(request: Request, scope: ChallengeScope, account: string): Promise<ThrottleStatus> {
  // Missing, forged, replayed or expired tokens count against the same durable
  // IP/account throttles, so automated guessing cannot retry freely.
  return recordFailure(scope, clientIp(request), account);
}

export type OtpSendScope = keyof typeof OTP_LIMITS;

export async function checkOtpSendCaps(
  scope: OtpSendScope,
  ip: string,
  account: string,
  destination: string
): Promise<{ allowed: true } | { allowed: false; retryAfterSec: number }> {
  const state = await readState();
  const now = Date.now();
  const cfg = OTP_LIMITS[scope];
  const acct = hashAccount(account);
  const ipH = hashIp(ip);
  const dest = hashDestination(destination);
  const cooldownKey = `otp:${scope}:cool:${acct}:${dest}`;
  const lists: Array<[string, number, number]> = [
    [cooldownKey, 1, OTP_COOLDOWN_MS],
    [`otp:${scope}:ah:${acct}`, cfg.accountHour, HOUR_MS],
    [`otp:${scope}:ad:${acct}`, cfg.accountDay, DAY_MS],
    [`otp:${scope}:ih:${ipH}`, cfg.ipHour, HOUR_MS],
    [`otp:${scope}:id:${ipH}`, cfg.ipDay, DAY_MS],
    [`otp:${scope}:dh:${dest}`, cfg.accountHour, HOUR_MS],
    [`otp:${scope}:dd:${dest}`, cfg.accountDay, DAY_MS],
  ];
  for (const [key, max, windowMs] of lists) {
    const times = (state.otpSends[key] || []).filter((t) => now - t < windowMs);
    if (times.length >= max) {
      const oldest = Math.min(...times);
      return { allowed: false, retryAfterSec: Math.max(1, Math.ceil((windowMs - (now - oldest)) / 1000)) };
    }
  }
  return { allowed: true };
}

export async function recordOtpSend(scope: OtpSendScope, ip: string, account: string, destination: string): Promise<void> {
  await update((state) => {
    const now = Date.now();
    const acct = hashAccount(account);
    const ipH = hashIp(ip);
    const dest = hashDestination(destination);
    for (const key of [
      `otp:${scope}:cool:${acct}:${dest}`,
      `otp:${scope}:ah:${acct}`,
      `otp:${scope}:ad:${acct}`,
      `otp:${scope}:ih:${ipH}`,
      `otp:${scope}:id:${ipH}`,
      `otp:${scope}:dh:${dest}`,
      `otp:${scope}:dd:${dest}`,
    ]) {
      const list = (state.otpSends[key] || []).filter((t) => now - t < DAY_MS);
      list.push(now);
      state.otpSends[key] = list;
    }
  });
}

export function challengeCookieOptions(maxAgeSeconds = 600) {
  return {
    httpOnly: true,
    secure: config.isProduction,
    sameSite: 'lax' as const,
    path: '/',
    maxAge: maxAgeSeconds,
  };
}
