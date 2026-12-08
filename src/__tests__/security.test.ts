import { describe, expect, it } from 'vitest'
import {
  getSafeRedirectPath,
  getTrustedClientIp,
  isSafeHref,
  serializeJsonLd,
  timingSafeSecretMatch,
} from '@/lib/security'

describe('security helpers', () => {
  describe('timingSafeSecretMatch', () => {
    it('matches identical secrets and rejects mismatches or length differences', () => {
      expect(timingSafeSecretMatch('super-secret', 'super-secret')).toBe(true)
      expect(timingSafeSecretMatch('super-secret', 'super-secreX')).toBe(false)
      expect(timingSafeSecretMatch('short', 'much-longer')).toBe(false)
      expect(timingSafeSecretMatch('', 'non-empty')).toBe(false)
    })
  })

  describe('getTrustedClientIp', () => {
    it('prefers Netlify edge header over spoofable x-forwarded-for', () => {
      const headers = new Headers({
        'x-forwarded-for': '9.9.9.9, 8.8.8.8',
        'x-nf-client-connection-ip': '203.0.113.42',
      })
      expect(getTrustedClientIp(headers)).toBe('203.0.113.42')
    })

    it('falls back to x-real-ip, then x-forwarded-for, then unknown', () => {
      expect(
        getTrustedClientIp(new Headers({ 'x-real-ip': '198.51.100.5' }))
      ).toBe('198.51.100.5')
      expect(
        getTrustedClientIp(
          new Headers({ 'x-forwarded-for': '192.0.2.10, 10.0.0.1' })
        )
      ).toBe('192.0.2.10')
      expect(getTrustedClientIp(new Headers())).toBe('unknown')
    })
  })

  describe('getSafeRedirectPath', () => {
    it('allows clean same-origin relative paths', () => {
      expect(getSafeRedirectPath('/blog/my-post')).toBe('/blog/my-post')
      expect(getSafeRedirectPath('/blog?tag=Next.js#top')).toBe(
        '/blog?tag=Next.js#top'
      )
    })

    it('rejects protocol-relative, external, backslash, and control-char redirects', () => {
      expect(getSafeRedirectPath(null)).toBe('/blog')
      expect(getSafeRedirectPath('//evil.com')).toBe('/blog')
      expect(getSafeRedirectPath('/\\evil.com')).toBe('/blog')
      expect(getSafeRedirectPath('https://evil.com')).toBe('/blog')
      expect(getSafeRedirectPath('/blog\r\nSet-Cookie: a=1')).toBe('/blog')
      expect(getSafeRedirectPath('javascript:alert(1)', '/')).toBe('/')
    })
  })

  describe('serializeJsonLd', () => {
    it('escapes < to prevent </script> tag breakout', () => {
      const serialized = serializeJsonLd({
        headline: 'Hello </script><script>alert(1)</script>',
      })
      expect(serialized).not.toContain('</script>')
      expect(serialized).toContain('\\u003c/script>')
      expect(JSON.parse(serialized)).toEqual({
        headline: 'Hello </script><script>alert(1)</script>',
      })
    })
  })

  describe('isSafeHref', () => {
    it('allows http, https, mailto, relative paths, and hash anchors', () => {
      expect(isSafeHref('https://example.com/docs')).toBe(true)
      expect(isSafeHref('http://example.com')).toBe(true)
      expect(isSafeHref('mailto:hello@example.com')).toBe(true)
      expect(isSafeHref('/about')).toBe(true)
      expect(isSafeHref('#section-1')).toBe(true)
    })

    it('blocks javascript:, data:, protocol-relative, and invalid values', () => {
      expect(isSafeHref('javascript:alert(1)')).toBe(false)
      expect(isSafeHref('JAVASCRIPT:void(0)')).toBe(false)
      expect(isSafeHref('data:text/html,<script>alert(1)</script>')).toBe(false)
      expect(isSafeHref('//evil.com')).toBe(false)
      expect(isSafeHref('/\\evil.com')).toBe(false)
      expect(isSafeHref('')).toBe(false)
      expect(isSafeHref(null)).toBe(false)
    })
  })
})
