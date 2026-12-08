import crypto from 'crypto'
import { NextRequest } from 'next/server'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const revalidatePathMock = vi.fn()
const revalidateTagMock = vi.fn()
const draftEnableMock = vi.fn()
const draftDisableMock = vi.fn()
const cookieSetMock = vi.fn()
const cookieDeleteMock = vi.fn()
const cookieGetMock = vi.fn()
const getBlogPostMock = vi.fn()
const getBlogPostsMock = vi.fn()

vi.mock('next/cache', () => ({
  revalidatePath: (...args: unknown[]) => revalidatePathMock(...args),
  revalidateTag: (...args: unknown[]) => revalidateTagMock(...args),
}))

vi.mock('next/headers', () => ({
  draftMode: async () => ({
    enable: draftEnableMock,
    disable: draftDisableMock,
    isEnabled: false,
  }),
  cookies: async () => ({
    get: (...args: unknown[]) => cookieGetMock(...args),
    set: (...args: unknown[]) => cookieSetMock(...args),
    delete: (...args: unknown[]) => cookieDeleteMock(...args),
  }),
}))

vi.mock('@/lib/contentful', () => ({
  getBlogPost: (...args: unknown[]) => getBlogPostMock(...args),
  getBlogPosts: (...args: unknown[]) => getBlogPostsMock(...args),
}))

import {
  GET as revalidateGet,
  POST as revalidatePost,
} from '@/app/api/revalidate/route'
import { GET as disableDraftGet } from '@/app/api/disable-draft/route'
import { GET as draftGet } from '@/app/api/draft/route'
import { POST as siteSearchPost } from '@/app/api/search/route'
import { POST as blogSearchPost } from '@/app/api/blog/search/route'

const originalEnv = { ...process.env }

beforeEach(() => {
  vi.clearAllMocks()
  process.env = { ...originalEnv }
  delete process.env.GEMINI_API_KEY
})

afterEach(() => {
  process.env = { ...originalEnv }
})

describe('/api/revalidate', () => {
  it('rejects query-string secrets on GET and accepts Bearer header', async () => {
    process.env.REVALIDATION_SECRET = 'top-secret-token'

    const queryReq = new NextRequest(
      'https://example.com/api/revalidate?secret=top-secret-token'
    )
    const queryRes = await revalidateGet(queryReq)
    expect(queryRes.status).toBe(401)

    const headerReq = new NextRequest('https://example.com/api/revalidate', {
      headers: { Authorization: 'Bearer top-secret-token' },
    })
    const headerRes = await revalidateGet(headerReq)
    expect(headerRes.status).toBe(200)
  })

  it('revalidates blog post, listing, sitemaps, rss.xml, and llms.txt on POST', async () => {
    process.env.REVALIDATION_SECRET = 'top-secret-token'

    const req = new NextRequest('https://example.com/api/revalidate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        secret: 'top-secret-token',
        type: 'contentful',
        contentType: 'blogPost',
        slug: 'my-post',
      }),
    })

    const res = await revalidatePost(req)
    expect(res.status).toBe(200)
    expect(revalidatePathMock).toHaveBeenCalledWith('/blog/my-post')
    expect(revalidatePathMock).toHaveBeenCalledWith('/blog')
    expect(revalidatePathMock).toHaveBeenCalledWith('/sitemap.xml')
    expect(revalidatePathMock).toHaveBeenCalledWith('/rss.xml')
    expect(revalidatePathMock).toHaveBeenCalledWith('/llms.txt')
  })
})

describe('/api/disable-draft', () => {
  it('blocks backslash open redirects and clears draft slug cookie', async () => {
    const req = new NextRequest(
      'https://example.com/api/disable-draft?redirect=/%5Cevil.com'
    )
    const res = await disableDraftGet(req)
    expect(res.status).toBe(307)
    expect(res.headers.get('location')).toBe('https://example.com/blog')
    expect(draftDisableMock).toHaveBeenCalledTimes(1)
    expect(cookieDeleteMock).toHaveBeenCalledWith('__draft_slug')
  })
})

describe('/api/draft', () => {
  it('enables slug-scoped draft mode for valid HMAC signed preview links', async () => {
    process.env.CONTENTFUL_PREVIEW_SECRET = 'preview-secret'
    const slug = 'draft-post'
    const exp = Math.floor(Date.now() / 1000) + 600
    const sig = crypto
      .createHmac('sha256', 'preview-secret')
      .update(`${slug}:${exp}`)
      .digest('hex')

    getBlogPostMock.mockResolvedValue({ sys: { id: '1' }, fields: { slug } })
    cookieGetMock.mockReturnValue({ value: 'bypass-token' })

    const req = new NextRequest(
      `https://example.com/api/draft?slug=${slug}&exp=${exp}&sig=${sig}`
    )
    const res = await draftGet(req)

    expect(res.status).toBe(307)
    expect(res.headers.get('location')).toBe(`https://example.com/blog/${slug}`)
    expect(draftEnableMock).toHaveBeenCalledTimes(1)
    expect(cookieSetMock).toHaveBeenCalledWith(
      expect.objectContaining({
        name: '__draft_slug',
        value: slug,
        httpOnly: true,
      })
    )
  })

  it('rejects expired HMAC preview links with 401', async () => {
    process.env.CONTENTFUL_PREVIEW_SECRET = 'preview-secret'
    const slug = 'draft-post'
    const exp = Math.floor(Date.now() / 1000) - 60
    const sig = crypto
      .createHmac('sha256', 'preview-secret')
      .update(`${slug}:${exp}`)
      .digest('hex')

    const req = new NextRequest(
      `https://example.com/api/draft?slug=${slug}&exp=${exp}&sig=${sig}`
    )
    const res = await draftGet(req)
    expect(res.status).toBe(401)
  })
})

describe('/api/search and /api/blog/search', () => {
  it('validates empty queries and returns 400', async () => {
    const req = new NextRequest('https://example.com/api/search', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ query: '   ' }),
    })
    const res = await siteSearchPost(req)
    expect(res.status).toBe(400)
  })

  it('falls back cleanly to local search when GEMINI_API_KEY is unset', async () => {
    getBlogPostsMock.mockResolvedValue({
      total: 1,
      items: [
        {
          sys: { id: '1' },
          fields: {
            title: 'Zero Dollar Next.js Blog',
            slug: 'zero-dollar-blog',
            excerpt: 'Running Next.js on Netlify free tier',
            tags: ['Next.js'],
            publishDate: '2026-05-01T00:00:00Z',
            content: 'Body text',
          },
        },
      ],
    })

    const req = new NextRequest('https://example.com/api/blog/search', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-nf-client-connection-ip': '203.0.113.99',
      },
      body: JSON.stringify({ query: 'Next.js' }),
    })

    const res = await blogSearchPost(req)
    expect(res.status).toBe(200)
    expect(res.headers.get('x-search-mode')).toBe('fallback')
    const data = (await res.json()) as { results: Array<{ slug: string }> }
    expect(data.results[0]?.slug).toBe('zero-dollar-blog')
  })
})
