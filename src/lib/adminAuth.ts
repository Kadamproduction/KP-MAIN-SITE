// Server-only admin authorization. Verifies the signed token and checks the
// session version stored with the credentials, so a password change or a
// logout invalidates every older cookie. Middleware stays edge-safe and only
// checks the signature; route handlers and the admin page call this helper.
import { adminTokenFrom, verifyAdminToken, type AdminTokenPayload } from './adminToken';
import { vercelDb } from '@/utils/vercelDb';

async function isCurrentVersion(session: AdminTokenPayload): Promise<boolean> {
  try {
    const credentials = await vercelDb.getCredentials();
    const current = typeof credentials.sessionVersion === 'number' ? credentials.sessionVersion : 0;
    const tokenVersion = typeof session.v === 'number' ? session.v : 0;
    return tokenVersion === current;
  } catch {
    // Fail closed: an unreadable store must not accept a cookie that may have
    // been revoked by a password change.
    return false;
  }
}

/** Authorize an admin API request from its cookie or Bearer header. */
export async function requireAdmin(request: Request): Promise<AdminTokenPayload | null> {
  const session = await adminTokenFrom(request);
  if (!session) return null;
  return (await isCurrentVersion(session)) ? session : null;
}

/** Authorize a raw token (used by server-rendered admin pages). */
export async function requireAdminToken(token?: string | null): Promise<AdminTokenPayload | null> {
  const session = await verifyAdminToken(token);
  if (!session) return null;
  return (await isCurrentVersion(session)) ? session : null;
}
