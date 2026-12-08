import { NextResponse } from 'next/server'
import { ISR_CONFIG } from '@/config/isr'
import { getBlogPostSummaries } from '@/lib/contentful'
import { buildFallbackSitemapXml, buildSitemapXml } from '@/lib/sitemap-builder'

// 6-hour ISR fallback + on-demand invalidation via POST /api/revalidate
export const revalidate = 21600

export async function GET() {
  try {
    const { items: blogPosts } = await getBlogPostSummaries(1000, 0, {
      includeFeaturedImage: false,
    })

    const sitemap = buildSitemapXml(
      blogPosts,
      `Generated with ISR every ${ISR_CONFIG.formatDuration(revalidate)}`
    )

    return new NextResponse(sitemap, {
      headers: {
        'Content-Type': 'application/xml',
        'Cache-Control':
          'public, max-age=21600, s-maxage=21600, stale-while-revalidate=86400',
      },
    })
  } catch (error) {
    console.error('Error generating sitemap:', error)

    return new NextResponse(
      buildFallbackSitemapXml('Fallback sitemap - Contentful unavailable'),
      {
        headers: {
          'Content-Type': 'application/xml',
          'Cache-Control': 'no-store',
        },
      }
    )
  }
}
