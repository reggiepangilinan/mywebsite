import { NextRequest, NextResponse } from 'next/server'
import { blogConfig } from '@/config/blog'
import { getBlogPosts } from '@/lib/contentful'
import {
  AiSearchResponse,
  buildSearchableCatalog,
  runGeminiBlogSearch,
  runLocalBlogSearch,
  SearchableBlogPost,
} from '@/lib/blog-search'
import { getTrustedClientIp } from '@/lib/security'

interface CacheEntry {
  expiresAt: number
  payload: AiSearchResponse
}

interface CatalogCacheEntry {
  expiresAt: number
  catalog: SearchableBlogPost[]
}

const MAX_CACHE_ENTRIES = 100
const CATALOG_CACHE_TTL_MS = 5 * 60 * 1000
const responseCache = new Map<string, CacheEntry>()
const ipRequestLog = new Map<string, number[]>()
let catalogCache: CatalogCacheEntry | null = null

async function getCachedCatalog(): Promise<SearchableBlogPost[]> {
  const now = Date.now()
  if (catalogCache && now < catalogCache.expiresAt) {
    return catalogCache.catalog
  }
  const { items: posts } = await getBlogPosts(
    blogConfig.search.maxCatalogPosts,
    0
  )
  const catalog = buildSearchableCatalog(posts, true)
  catalogCache = {
    expiresAt: now + CATALOG_CACHE_TTL_MS,
    catalog,
  }
  return catalog
}

function isRateLimited(ip: string): boolean {
  const now = Date.now()
  const windowStart = now - blogConfig.search.rateLimitWindowMs
  const timestamps = (ipRequestLog.get(ip) || []).filter(
    (ts) => ts > windowStart
  )

  if (timestamps.length >= blogConfig.search.rateLimitMaxRequests) {
    ipRequestLog.set(ip, timestamps)
    return true
  }

  timestamps.push(now)
  ipRequestLog.set(ip, timestamps)

  // Periodically prune stale IPs to bound memory usage
  if (ipRequestLog.size > 500) {
    for (const [key, list] of ipRequestLog.entries()) {
      const recent = list.filter((ts) => ts > windowStart)
      if (recent.length === 0) {
        ipRequestLog.delete(key)
      } else {
        ipRequestLog.set(key, recent)
      }
    }
  }

  return false
}

function getCacheKey(query: string, tag?: string): string {
  const normalizedQuery = query.trim().toLowerCase().replace(/\s+/g, ' ')
  const normalizedTag = (tag || '').trim().toLowerCase()
  return `${normalizedTag}::${normalizedQuery}`
}

function readCache(key: string): AiSearchResponse | null {
  const entry = responseCache.get(key)
  if (!entry) return null
  if (Date.now() > entry.expiresAt) {
    responseCache.delete(key)
    return null
  }
  return entry.payload
}

function writeCache(key: string, payload: AiSearchResponse): void {
  if (responseCache.size >= MAX_CACHE_ENTRIES) {
    const oldestKey = responseCache.keys().next().value
    if (oldestKey) {
      responseCache.delete(oldestKey)
    }
  }
  responseCache.set(key, {
    expiresAt: Date.now() + blogConfig.search.cacheTtlMs,
    payload,
  })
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
    const cached = readCache(cacheKey)
    if (cached) {
      return NextResponse.json(cached, {
        headers: {
          'X-Search-Cache': 'HIT',
        },
      })
    }

    // Check rate limit before hitting Contentful or Gemini to protect free-tier quotas
    const clientIp = getTrustedClientIp(request.headers)
    if (isRateLimited(clientIp)) {
      const fallbackCatalog = catalogCache?.catalog ?? []
      const fallback = runLocalBlogSearch(rawQuery, fallbackCatalog, rawTag)
      return NextResponse.json(fallback, {
        headers: {
          'X-Search-Mode': 'rate-limit-fallback',
        },
      })
    }

    const catalog = await getCachedCatalog()
    const result = await runGeminiBlogSearch(rawQuery, catalog, rawTag)
    const { fallbackReason, ...publicPayload } = result

    // Only cache successful AI answers so transient errors or missing-key states never stick
    if (publicPayload.mode === 'ai') {
      writeCache(cacheKey, publicPayload)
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
