import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'
import { normalizeUrl } from '@/lib/url-utils'

export function proxy(request: NextRequest) {
  const response = NextResponse.next()

  // Handle double slash normalization for all routes
  const pathname = request.nextUrl.pathname
  if (pathname.includes('//') && !pathname.startsWith('/api/')) {
    const normalizedPath = normalizeUrl(pathname)
    if (normalizedPath !== pathname) {
      const url = request.nextUrl.clone()
      url.pathname = normalizedPath
      return NextResponse.redirect(url, 301)
    }
  }

  // Security headers (framing restricted via CSP frame-ancestors below)
  const isProd = process.env.NODE_ENV === 'production'
  response.headers.set('X-Content-Type-Options', 'nosniff')
  response.headers.set('Referrer-Policy', 'strict-origin-when-cross-origin')
  response.headers.set('X-DNS-Prefetch-Control', 'on')
  if (isProd) {
    response.headers.set(
      'Strict-Transport-Security',
      'max-age=31536000; includeSubDomains'
    )
  }

  // Content Security Policy
  const scriptSrc = [
    "'self'",
    "'unsafe-inline'",
    ...(isProd ? [] : ["'unsafe-eval'"]),
    'https://gist.github.com',
  ].join(' ')

  const csp = [
    "default-src 'self'",
    `script-src ${scriptSrc}`,
    "style-src 'self' 'unsafe-inline'",
    "font-src 'self'",
    "img-src 'self' data: blob: https://images.ctfassets.net https://avatars.githubusercontent.com",
    "connect-src 'self' https://cdn.contentful.com https://api.contentful.com https://api.github.com",
    "object-src 'none'",
    "frame-ancestors 'self' https://app.contentful.com",
    "base-uri 'self'",
    "form-action 'self'",
    ...(isProd ? ['upgrade-insecure-requests'] : []),
  ].join('; ')

  response.headers.set('Content-Security-Policy', csp)

  return response
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico).*)'],
}
