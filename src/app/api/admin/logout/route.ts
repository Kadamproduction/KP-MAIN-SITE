import { NextResponse } from 'next/server';
import { ADMIN_COOKIE } from '@/lib/adminToken';
import { config } from '@/lib/config';

export async function POST() {
  const response = NextResponse.json(
    { success: true },
    { headers: { 'Cache-Control': 'no-store' } }
  );
  response.cookies.set({
    name: ADMIN_COOKIE,
    value: '',
    path: '/',
    maxAge: 0,
    sameSite: 'strict',
    secure: config.isProduction,
    httpOnly: true,
  });
  return response;
}

export const dynamic = 'force-dynamic';
