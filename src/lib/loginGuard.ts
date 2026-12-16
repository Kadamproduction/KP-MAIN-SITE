// In-memory login throttle with progressive delay and temporary lockout.
// Keyed per IP and per account hash. Vercel keeps instances warm; the durable
// account lock in the content store is an additional limit.
import crypto from 'crypto';

const WINDOW_MS = 15 * 60 * 1000;
const ACCOUNT_MAX_FAILURES = 5;
const IP_MAX_FAILURES = 20;
const LOCK_MS = 15 * 60 * 1000;
const BASE_DELAY_MS = 200;
const MAX_DELAY_MS = 2000;

type Entry = { count: number; firstAt: number; lockedUntil?: number };

const ipFailures = new Map<string, Entry>();
const accountFailures = new Map<string, Entry>();

function prune(map: Map<string, Entry>, now: number) {
  if (map.size < 5000) return;
  for (const [key, entry] of map) {
    const expired = now - entry.firstAt > WINDOW_MS && (!entry.lockedUntil || entry.lockedUntil <= now);
    if (expired) map.delete(key);
  }
}

export function accountKey(email: string): string {
  return crypto.createHash('sha256').update(email.toLowerCase().trim()).digest('hex').slice(0, 24);
}

function activeLock(entry: Entry | undefined, now: number): number {
  if (!entry) return 0;
  if (entry.lockedUntil && entry.lockedUntil > now) return entry.lockedUntil - now;
  return 0;
}

export function checkLoginAllowed(
  ip: string,
  email: string
): { allowed: boolean; retryAfterSec?: number; delayMs: number } {
  const now = Date.now();
  const ipEntry = ipFailures.get(ip);
  const acctEntry = accountFailures.get(accountKey(email));

  const ipLock = activeLock(ipEntry, now);
  const acctLock = activeLock(acctEntry, now);
  const lock = Math.max(ipLock, acctLock);
  if (lock > 0) {
    return { allowed: false, retryAfterSec: Math.max(1, Math.ceil(lock / 1000)), delayMs: 0 };
  }

  const count = Math.max(
    ipEntry && now - ipEntry.firstAt <= WINDOW_MS ? ipEntry.count : 0,
    acctEntry && now - acctEntry.firstAt <= WINDOW_MS ? acctEntry.count : 0
  );
  const delayMs = count > 0 ? Math.min(MAX_DELAY_MS, BASE_DELAY_MS * Math.pow(2, count - 1)) : 0;
  return { allowed: true, delayMs };
}

function bump(map: Map<string, Entry>, key: string, maxFailures: number): Entry {
  const now = Date.now();
  prune(map, now);
  const prev = map.get(key);
  let entry: Entry;
  if (!prev || now - prev.firstAt > WINDOW_MS) {
    entry = { count: 1, firstAt: now };
  } else {
    entry = { count: prev.count + 1, firstAt: prev.firstAt };
  }
  if (entry.count >= maxFailures) {
    entry.lockedUntil = now + LOCK_MS;
  }
  map.set(key, entry);
  return entry;
}

export function recordLoginFailure(ip: string, email: string): { delayMs: number } {
  const now = Date.now();
  const ipEntry = bump(ipFailures, ip, IP_MAX_FAILURES);
  const acctEntry = bump(accountFailures, accountKey(email), ACCOUNT_MAX_FAILURES);
  const count = Math.max(ipEntry.count, acctEntry.count);
  const delayMs = Math.min(MAX_DELAY_MS, BASE_DELAY_MS * Math.pow(2, Math.max(0, count - 1)));
  void now;
  return { delayMs };
}

export function clearLoginFailures(ip: string, email: string): void {
  ipFailures.delete(ip);
  accountFailures.delete(accountKey(email));
}
