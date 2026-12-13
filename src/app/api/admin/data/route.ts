import { NextResponse } from 'next/server';
import { vercelDb } from '@/utils/vercelDb';
import { adminTokenFrom } from '@/lib/adminToken';
import { handleRoute } from '@/lib/api';

async function handleGet(request: Request) {
  const session = await adminTokenFrom(request);
  if (!session) {
    return NextResponse.json(
      { error: 'Unauthorized. Please log in again.' },
      { status: 401, headers: { 'Cache-Control': 'no-store' } }
    );
  }

  const data = await vercelDb.getAdminData();
  return NextResponse.json(data, { headers: { 'Cache-Control': 'no-store' } });
}

export const dynamic = 'force-dynamic';

export function GET(request: Request) {
  return handleRoute('admin-data', () => handleGet(request));
}
