import { NextRequest, NextResponse } from 'next/server'
import { blogConfig } from '@/config/blog'
import { getBlogPosts } from '@/lib/contentful'
import {
  AiSearchResponse,
  buildSearchableCatalog,
  runGeminiBlogSearch,
  runLocalBlogSearch,
} from '@/lib/blog-search'
import {
  createCachedLoader,
  createSlidingWindowRateLimiter,
  createTtlCache,
} from '@/lib/rate-limit'
import { getTrustedClientIp } from '@/lib/security'

const CATALOG_CACHE_TTL_MS = 5 * 60 * 1000

const responseCache = createTtlCache<AiSearchResponse>({
  ttlMs: blogConfig.search.cacheTtlMs,
  maxEntries: 100,
})

const rateLimiter = createSlidingWindowRateLimiter({
  windowMs: blogConfig.search.rateLimitWindowMs,
  maxRequests: blogConfig.search.rateLimitMaxRequests,
})

const catalogLoader = createCachedLoader(CATALOG_CACHE_TTL_MS, async () => {
  const { items: posts } = await getBlogPosts(
    blogConfig.search.maxCatalogPosts,
    0
  )
  return buildSearchableCatalog(posts, true)
})

function getCacheKey(query: string, tag?: string): string {
  const normalizedQuery = query.trim().toLowerCase().replace(/\s+/g, ' ')
  const normalizedTag = (tag || '').trim().toLowerCase()
  return `${normalizedTag}::${normalizedQuery}`
}

export async function POST(request: NextRequest) {
  try {
    let body: { query?: unknown; tag?: unknown }
    try {
      body = (await request.json()) as { query?: unknown; tag?: unknown }
    } catch {
      return NextResponse.json(
        { error: 'Invalid JSON request body.' },
        { status: 400 }
      )
    }

    const rawQuery = typeof body.query === 'string' ? body.query.trim() : ''
    const rawTag = typeof body.tag === 'string' ? body.tag.trim() : undefined

    if (!rawQuery) {
      return NextResponse.json(
        { error: 'Search query is required.' },
        { status: 400 }
      )
    }

    if (rawQuery.length > blogConfig.search.maxQueryLength) {
      return NextResponse.json(
        {
          error: `Search query must be ${blogConfig.search.maxQueryLength} characters or fewer.`,
        },
        { status: 400 }
      )
    }

    const cacheKey = getCacheKey(rawQuery, rawTag)
    const cached = responseCache.get(cacheKey)
    if (cached) {
      return NextResponse.json(cached, {
        headers: {
          'X-Search-Cache': 'HIT',
        },
      })
    }

    // Check rate limit before hitting Contentful or Gemini to protect free-tier quotas
    const clientIp = getTrustedClientIp(request.headers)
    if (rateLimiter.isLimited(clientIp)) {
      const fallback = runLocalBlogSearch(
        rawQuery,
        catalogLoader.peek() ?? [],
        rawTag
      )
      return NextResponse.json(fallback, {
        headers: {
          'X-Search-Mode': 'rate-limit-fallback',
        },
      })
    }

    const catalog = await catalogLoader.get()
    const result = await runGeminiBlogSearch(rawQuery, catalog, rawTag)
    const { fallbackReason, ...publicPayload } = result

    // Only cache successful AI answers so transient errors or missing-key states never stick
    if (publicPayload.mode === 'ai') {
      responseCache.set(cacheKey, publicPayload)
    }

    return NextResponse.json(publicPayload, {
      headers: {
        'X-Search-Cache': 'MISS',
        'X-Search-Mode': publicPayload.mode,
        ...(fallbackReason && { 'X-Search-Fallback-Reason': fallbackReason }),
      },
    })
  } catch (error) {
    console.error(
      '[BlogSearch] Unexpected error in /api/blog/search:',
      error instanceof Error ? error.message : 'Unknown error'
    )
    return NextResponse.json(
      { error: 'Search is temporarily unavailable. Please try again.' },
      { status: 500 }
    )
  }
}
