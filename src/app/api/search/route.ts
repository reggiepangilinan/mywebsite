import { NextRequest, NextResponse } from 'next/server'
import { blogConfig } from '@/config/blog'
import { getBlogPosts } from '@/lib/contentful'
import { buildSearchableCatalog } from '@/lib/blog-search'
import {
  runGeminiSiteSearch,
  runLocalSiteSearch,
  SiteSearchResponse,
} from '@/lib/site-search'

interface CacheEntry {
  expiresAt: number
  payload: SiteSearchResponse
}

const MAX_CACHE_ENTRIES = 100
const responseCache = new Map<string, CacheEntry>()
const ipRequestLog = new Map<string, number[]>()

function getClientIp(request: NextRequest): string {
  const forwarded = request.headers.get('x-forwarded-for')
  if (forwarded) {
    return forwarded.split(',')[0]?.trim() || 'unknown'
  }
  return request.headers.get('x-nf-client-connection-ip') || 'unknown'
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

function getCacheKey(query: string): string {
  return query.trim().toLowerCase().replace(/\s+/g, ' ')
}

function readCache(key: string): SiteSearchResponse | null {
  const entry = responseCache.get(key)
  if (!entry) return null
  if (Date.now() > entry.expiresAt) {
    responseCache.delete(key)
    return null
  }
  return entry.payload
}

function writeCache(key: string, payload: SiteSearchResponse): void {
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
    const cached = readCache(cacheKey)
    if (cached) {
      return NextResponse.json(cached, {
        headers: {
          'X-Search-Cache': 'HIT',
          'X-Search-Mode': cached.mode,
        },
      })
    }

    const { items: posts } = await getBlogPosts(
      blogConfig.search.maxCatalogPosts,
      0
    )
    const catalog = buildSearchableCatalog(posts, true)

    const clientIp = getClientIp(request)
    if (isRateLimited(clientIp)) {
      const fallback = runLocalSiteSearch(rawQuery, catalog)
      return NextResponse.json(fallback, {
        headers: {
          'X-Search-Mode': 'rate-limit-fallback',
        },
      })
    }

    const result = await runGeminiSiteSearch(rawQuery, catalog)
    const { fallbackReason, ...publicPayload } = result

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
      '[SiteSearch] Unexpected error in /api/search:',
      error instanceof Error ? error.message : 'Unknown error'
    )
    return NextResponse.json(
      { error: 'Search is temporarily unavailable. Please try again.' },
      { status: 500 }
    )
  }
}
