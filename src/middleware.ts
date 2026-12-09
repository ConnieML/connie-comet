import { NextRequest, NextResponse } from 'next/server'

import { DATAROOM_REALM, isAuthorized, isProtectedPath } from './lib/dataroom-auth'

// Old hosts that forward to the canonical host once CANONICAL_HOST is set
// (CANONICAL_HOST=www.threadconnect.net). Unset = no forwarding (rollback switch).
const LEGACY_HOSTS = new Set(['connie.one', 'www.connie.one', 'threadconnect.net'])

function requestHost(request: NextRequest): string {
  const raw = request.headers.get('x-forwarded-host') || request.headers.get('host') || ''
  return raw.split(',')[0].trim().toLowerCase().split(':')[0]
}

export function middleware(request: NextRequest) {
  const { pathname, search } = request.nextUrl

  // 1. Old domain -> new domain. Temporary (307) on purpose, so browsers do not
  //    cache it forever while the move settles. API routes are never forwarded:
  //    a redirected POST loses its body.
  const canonical = (process.env.CANONICAL_HOST || '').toLowerCase()
  const host = requestHost(request)
  if (canonical && host !== canonical && LEGACY_HOSTS.has(host) && !pathname.startsWith('/api')) {
    return NextResponse.redirect(`https://${canonical}${pathname}${search}`, 307)
  }

  // 2. Data room lock.
  const locked = isProtectedPath(pathname)
  if (locked && !isAuthorized(request.headers.get('authorization'))) {
    return new NextResponse('Sign-in required for the ThreadConnect data room.', {
      status: 401,
      headers: {
        'WWW-Authenticate': `Basic realm="${DATAROOM_REALM}", charset="UTF-8"`,
        'Cache-Control': 'no-store',
        'X-Robots-Tag': 'noindex, nofollow',
        'Content-Type': 'text/plain; charset=utf-8',
      },
    })
  }

  // Pass the pathname to the layout via headers
  const requestHeaders = new Headers(request.headers)
  requestHeaders.set('x-pathname', pathname)

  const response = NextResponse.next({
    request: {
      headers: requestHeaders,
    },
  })
  if (locked) {
    response.headers.set('Cache-Control', 'private, no-store')
    response.headers.set('X-Robots-Tag', 'noindex, nofollow')
  }
  return response
}

export const config = {
  matcher: [
    /*
     * Match all request paths except for the ones starting with:
     * - api (API routes)
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     */
    '/((?!api|_next/static|_next/image|favicon.ico).*)',
  ],
}
