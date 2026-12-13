import { NextResponse } from 'next/server';
import { vercelDb } from '@/utils/vercelDb';
import { handleRoute } from '@/lib/api';

async function handleGet() {
  const data = await vercelDb.getPublicData();
  return NextResponse.json(data, {
    headers: { 'Cache-Control': 'public, max-age=60, s-maxage=300, stale-while-revalidate=600' },
  });
}

export const dynamic = 'force-dynamic';
export const revalidate = 0;

export function GET() {
  return handleRoute('public-data', () => handleGet());
}
