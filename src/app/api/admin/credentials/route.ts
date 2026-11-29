import { NextResponse } from 'next/server';
import { vercelDb } from '@/utils/vercelDb';
import { adminTokenFrom } from '@/lib/adminToken';
import { handleRoute } from '@/lib/api';

async function handlePost(request: Request) {
  try {
    const { token } = await request.json();

    const session = await adminTokenFrom(request, token);
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized. Please log in again.' }, { status: 401 });
    }

    const credentials = await vercelDb.getCredentials();
    return NextResponse.json({
      username: credentials.username,
      password: credentials.passwordHash,
      recoveryKey: credentials.recoveryKey || 'KP-777-RESET',
      resetCount: credentials.resetCount || 0,
      resetPeriodStart: credentials.resetPeriodStart || null
    });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

export const dynamic = 'force-dynamic';

export function POST(request: Request) {
  return handleRoute('admin-credentials', () => handlePost(request));
}
