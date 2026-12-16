import { NextResponse } from 'next/server';
import { ADMIN_COOKIE, adminCookieOptions, adminTokenFrom } from '@/lib/adminToken';
import { vercelDb } from '@/utils/vercelDb';
import { logger } from '@/lib/logger';

export async function POST(request: Request) {
  try {
    const session = await adminTokenFrom(request);
    if (session) {
      const credentials = await vercelDb.getCredentials();
      credentials.sessionVersion = (credentials.sessionVersion || 0) + 1;
      await vercelDb.setCredentials(credentials);
      logger.info('admin logout', { event: 'admin_logout' });
    }
  } catch {
    // Always clear the cookie even if the store is transiently unavailable.
  }

  const response = NextResponse.json(
    { success: true },
    { headers: { 'Cache-Control': 'no-store' } }
  );
  response.cookies.set({
    name: ADMIN_COOKIE,
    value: '',
    ...adminCookieOptions(0),
  });
  return response;
}

export const dynamic = 'force-dynamic';
