import { NextResponse } from 'next/server';
import { adminTokenFrom } from '@/lib/adminToken';
import { vercelDb } from '@/utils/vercelDb';
import { handleRoute } from '@/lib/api';

async function handleGet(request: Request) {
  const session = await adminTokenFrom(request);
  if (!session) {
    return NextResponse.json(
      { authenticated: false },
      { status: 401, headers: { 'Cache-Control': 'no-store' } }
    );
  }

  let email = session.u;
  try {
    const settings = await vercelDb.getSettings();
    email = settings.from_email || settings.email || session.u;
  } catch {
    // A valid session should still work if the database read is transiently down.
  }

  return NextResponse.json(
    { authenticated: true, user: { id: 'admin-id-1', email } },
    { headers: { 'Cache-Control': 'no-store' } }
  );
}

export const dynamic = 'force-dynamic';

export function GET(request: Request) {
  return handleRoute('admin-session', () => handleGet(request));
}
