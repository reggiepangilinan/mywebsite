import { NextRequest, NextResponse } from 'next/server'
import { blogConfig } from '@/config/blog'
import { getBlogPosts } from '@/lib/contentful'
import { buildSearchableCatalog } from '@/lib/blog-search'
import {
  runGeminiSiteSearch,
  runLocalSiteSearch,
  SiteSearchResponse,
} from '@/lib/site-search'
import {
  createCachedLoader,
  createSlidingWindowRateLimiter,
  createTtlCache,
} from '@/lib/rate-limit'
import { getTrustedClientIp } from '@/lib/security'

const CATALOG_CACHE_TTL_MS = 5 * 60 * 1000

const responseCache = createTtlCache<SiteSearchResponse>({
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

function getCacheKey(query: string): string {
  return query.trim().toLowerCase().replace(/\s+/g, ' ')
}

export async function POST(request: NextRequest) {
  try {
    let body: { query?: unknown }
    try {
      body = (await request.json()) as { query?: unknown }
    } catch {
      return NextResponse.json(
        { error: 'Invalid JSON request body.' },
        { status: 400 }
      )
    }

    const rawQuery = typeof body.query === 'string' ? body.query.trim() : ''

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

    const cacheKey = getCacheKey(rawQuery)
    const cached = responseCache.get(cacheKey)
    if (cached) {
      return NextResponse.json(cached, {
        headers: {
          'X-Search-Cache': 'HIT',
          'X-Search-Mode': cached.mode,
        },
      })
    }

    const clientIp = getTrustedClientIp(request.headers)
    if (rateLimiter.isLimited(clientIp)) {
      const fallback = runLocalSiteSearch(rawQuery, catalogLoader.peek() ?? [])
      return NextResponse.json(fallback, {
        headers: {
          'X-Search-Mode': 'rate-limit-fallback',
        },
      })
    }

    const catalog = await catalogLoader.get()
    const result = await runGeminiSiteSearch(rawQuery, catalog)
    const { fallbackReason, ...publicPayload } = result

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
      '[SiteSearch] Unexpected error in /api/search:',
      error instanceof Error ? error.message : 'Unknown error'
    )
    return NextResponse.json(
      { error: 'Search is temporarily unavailable. Please try again.' },
      { status: 500 }
    )
  }
}
