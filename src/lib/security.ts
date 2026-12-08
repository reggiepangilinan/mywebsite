import crypto from 'crypto'

export const DRAFT_SLUG_COOKIE = '__draft_slug'

/**
 * Constant-time secret comparison to prevent timing side-channel leaks.
 */
export function timingSafeSecretMatch(
  provided: string,
  expected: string
): boolean {
  const a = Buffer.from(provided)
  const b = Buffer.from(expected)
  if (a.length !== b.length) return false
  return crypto.timingSafeEqual(a, b)
}

/**
 * Extract the most trustworthy client IP address from request headers.
 * Prefers Netlify's edge-set `x-nf-client-connection-ip` over client-spoofable
 * `x-forwarded-for` headers.
 */
export function getTrustedClientIp(headers: Headers): string {
  const nfIp = headers.get('x-nf-client-connection-ip')?.trim()
  if (nfIp) return nfIp

  const realIp = headers.get('x-real-ip')?.trim()
  if (realIp) return realIp

  const forwarded = headers.get('x-forwarded-for')
  if (forwarded) {
    return forwarded.split(',')[0]?.trim() || 'unknown'
  }

  return 'unknown'
}

/**
 * Validate a relative redirect path to prevent open redirects (including
 * protocol-relative `//evil.com` and backslash `/\evil.com` variants).
 */
export function getSafeRedirectPath(
  raw: string | null,
  fallback = '/blog'
): string {
  if (!raw) return fallback
  const trimmed = raw.trim()

  if (
    !trimmed.startsWith('/') ||
    trimmed.startsWith('//') ||
    trimmed.includes('\\') ||
    /[\u0000-\u001F\u007F]/.test(trimmed)
  ) {
    return fallback
  }

  try {
    const parsed = new URL(trimmed, 'https://example.invalid')
    if (parsed.origin !== 'https://example.invalid') {
      return fallback
    }
    return `${parsed.pathname}${parsed.search}${parsed.hash}`
  } catch {
    return fallback
  }
}

/**
 * Safely serialize JSON-LD for `<script type="application/ld+json">` tags,
 * escaping `<` to prevent `</script>` breakout.
 */
export function serializeJsonLd(data: unknown): string {
  return JSON.stringify(data).replace(/</g, '\\u003c')
}

/**
 * Validate hyperlink URLs from CMS content against an allowlist of safe schemes.
 */
export function isSafeHref(uri: unknown): uri is string {
  if (typeof uri !== 'string') return false
  const trimmed = uri.trim()
  if (!trimmed) return false

  if (
    trimmed.startsWith('/') &&
    !trimmed.startsWith('//') &&
    !trimmed.includes('\\')
  ) {
    return true
  }
  if (trimmed.startsWith('#')) {
    return true
  }

  try {
    const parsed = new URL(trimmed)
    return (
      parsed.protocol === 'https:' ||
      parsed.protocol === 'http:' ||
      parsed.protocol === 'mailto:'
    )
  } catch {
    return false
  }
}
