import { describe, expect, it } from 'vitest'
import {
  ensureLeadingSlash,
  joinUrl,
  normalizePathname,
  normalizeUrl,
  removeLeadingSlash,
} from '@/lib/url-utils'

describe('url-utils', () => {
  it('normalizes duplicate slashes while preserving protocol', () => {
    expect(normalizeUrl('https://example.com//blog///post')).toBe(
      'https://example.com/blog/post'
    )
    expect(normalizeUrl('http://example.com//about')).toBe(
      'http://example.com/about'
    )
    expect(normalizeUrl('//blog//page//2')).toBe('/blog/page/2')
    expect(normalizeUrl('')).toBe('')
  })

  it('joins base URLs and relative paths without double slashes', () => {
    expect(joinUrl('https://example.com/', '/blog/hello')).toBe(
      'https://example.com/blog/hello'
    )
    expect(joinUrl('https://example.com', 'blog/hello')).toBe(
      'https://example.com/blog/hello'
    )
    expect(joinUrl('/blog/', '/my-post')).toBe('/blog/my-post')
    expect(joinUrl('', '/blog//post')).toBe('/blog/post')
    expect(joinUrl('https://example.com//', '')).toBe('https://example.com/')
  })

  it('normalizes pathnames while keeping root slash', () => {
    expect(normalizePathname('/')).toBe('/')
    expect(normalizePathname('')).toBe('/')
    expect(normalizePathname('/about/')).toBe('/about')
    expect(normalizePathname('/blog///')).toBe('/blog')
  })

  it('adds and removes leading slashes consistently', () => {
    expect(ensureLeadingSlash('blog')).toBe('/blog')
    expect(ensureLeadingSlash('/blog')).toBe('/blog')
    expect(ensureLeadingSlash('')).toBe('/')

    expect(removeLeadingSlash('/blog/post')).toBe('blog/post')
    expect(removeLeadingSlash('///blog')).toBe('blog')
    expect(removeLeadingSlash('')).toBe('')
  })
})
