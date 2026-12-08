import { NextResponse } from 'next/server'
import { getBlogPostSummaries } from '@/lib/contentful'
import { buildFallbackSitemapXml, buildSitemapXml } from '@/lib/sitemap-builder'

// Always render fresh from Contentful (1h CDN cache + on-demand revalidation)
export const dynamic = 'force-dynamic'

export async function GET() {
  try {
    const { items: blogPosts } = await getBlogPostSummaries(1000, 0, {
      includeFeaturedImage: false,
    })

    return new NextResponse(buildSitemapXml(blogPosts), {
      headers: {
        'Content-Type': 'application/xml',
        'Cache-Control':
          'public, max-age=0, s-maxage=3600, stale-while-revalidate=86400',
      },
    })
  } catch (error) {
    console.error('Error generating sitemap:', error)

    return new NextResponse(buildFallbackSitemapXml(), {
      headers: {
        'Content-Type': 'application/xml',
        'Cache-Control': 'no-store',
      },
    })
  }
}
