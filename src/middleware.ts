import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { verifyAdminToken } from '@/lib/adminToken';

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (!pathname.startsWith('/admin')) {
    return NextResponse.next();
  }

  const token = request.cookies.get('admin_token')?.value;
  const session = await verifyAdminToken(token);

  // The login page stays reachable; everything else needs a valid session.
  if (pathname === '/admin/login') {
    return NextResponse.next();
  }

  if (!session) {
    const response = NextResponse.redirect(new URL('/admin/login', request.url));
    if (token) {
      // Drop a forged or expired cookie so the browser stops sending it.
      response.cookies.set('admin_token', '', { path: '/', maxAge: 0 });
    }
    return response;
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/admin/:path*'],
};
