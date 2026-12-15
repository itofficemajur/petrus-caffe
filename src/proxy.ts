import { NextRequest, NextResponse } from 'next/server';
import createMiddleware from 'next-intl/middleware';

import { routing } from './i18n/routing';

const handleI18nRouting = createMiddleware(routing);
export default function proxy(request: NextRequest) {
  // Reject legacy spam before next-intl redirects or rewrites the homepage.
  if (['/', '/sr'].includes(request.nextUrl.pathname)) {
    for (const key of request.nextUrl.searchParams.keys()) {
      if (/^items\/[0-9]+\.shtml$/.test(key)) {
        return new Response('Gone', { status: 410 });
      }
    }
  }

  if (request.nextUrl.pathname === '/') {
    const destination = request.nextUrl.clone();
    destination.pathname = '/sr';

    return NextResponse.redirect(destination, 308);
  }

  if (['/sitemap.xml', '/robots.txt'].includes(request.nextUrl.pathname)) {
    return;
  }

  return handleI18nRouting(request);
}
export const config = { matcher: ['/((?!api|_next|_vercel|.*\\..*).*)'] };
