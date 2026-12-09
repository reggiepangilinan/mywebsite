import { NextRequest, NextResponse } from 'next/server'
import { blogConfig } from '@/config/blog'
import { SITE_SEARCH_PAGES } from '@/config/profile-knowledge'
import { getBlogPostSummaries } from '@/lib/contentful'
import { serializePostForList } from '@/lib/blog-post-serializer'

export const dynamic = 'force-dynamic'

/**
 * Lightweight site-wide search index fetched lazily when a visitor opens the ⌘K modal.
 * Keeps static pages (/ and /about) completely static with zero initial bundle bloat.
 * Pass `?includeImages=1` when consumers (such as social syndication) need hero image URLs.
 */
export async function GET(request?: NextRequest) {
  try {
    const includeFeaturedImage =
      request?.nextUrl?.searchParams?.get('includeImages') === '1'

    const { items: rawPosts } = await getBlogPostSummaries(
      blogConfig.search.maxCatalogPosts,
      0,
      { includeFeaturedImage }
    )

    const posts = rawPosts.map(serializePostForList)

    return NextResponse.json(
      {
        pages: SITE_SEARCH_PAGES,
        posts,
      },
      {
        headers: {
          'Cache-Control':
            'public, max-age=60, s-maxage=300, stale-while-revalidate=600',
        },
      }
    )
  } catch (error) {
    console.error(
      '[SiteSearch] Failed to build search index:',
      error instanceof Error ? error.message : 'Unknown error'
    )
    return NextResponse.json(
      {
        pages: SITE_SEARCH_PAGES,
        posts: [],
      },
      { status: 200 }
    )
  }
}
