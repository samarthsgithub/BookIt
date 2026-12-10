import { NextResponse, type NextRequest } from 'next/server';

const AUTH_COOKIE = 'eh_session';

/**
 * UX-only guard: sends visitors without a session cookie to the right login page.
 * Real authorization happens on the API for every request; this just avoids flashing private pages.
 */
export function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;
  if (req.cookies.has(AUTH_COOKIE)) return NextResponse.next();

  const loginPath = pathname.startsWith('/admin') ? '/admin/login' : '/login';
  const url = new URL(loginPath, req.url);
  if (loginPath === '/login') url.searchParams.set('next', pathname);
  return NextResponse.redirect(url);
}

export const config = {
  matcher: ['/dashboard/:path*', '/events/:path*', '/preview/:path*', '/admin', '/admin/((?!login).*)'],
};
