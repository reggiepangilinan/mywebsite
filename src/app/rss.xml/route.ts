import { NextResponse } from 'next/server'
import { SITE_CONFIG } from '@/config/site'
import { BlogPostFields, getBlogPostSummaries } from '@/lib/contentful'
import { joinUrl } from '@/lib/url-utils'

export const dynamic = 'force-dynamic'

function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;')
}

/**
 * Dynamic RSS 2.0 feed (/rss.xml) for search crawlers, AI aggregators, and feed readers.
 */
export async function GET() {
  const { items: posts } = await getBlogPostSummaries(1000, 0, {
    includeFeaturedImage: false,
  })
  const feedUrl = joinUrl(SITE_CONFIG.url, '/rss.xml')
  const blogUrl = joinUrl(SITE_CONFIG.url, '/blog')

  const itemsXml = posts
    .map((post) => {
      const fields = post.fields as unknown as BlogPostFields
      const postUrl = joinUrl(SITE_CONFIG.url, `/blog/${fields.slug}`)
      const pubDate = fields.publishDate
        ? new Date(fields.publishDate).toUTCString()
        : new Date().toUTCString()
      const description =
        fields.excerpt || fields.subtitle || SITE_CONFIG.blog.description
      const categories = Array.isArray(fields.tags)
        ? fields.tags
            .map(
              (tag) => `      <category>${escapeXml(String(tag))}</category>`
            )
            .join('\n')
        : ''

      return `    <item>
      <title>${escapeXml(fields.title)}</title>
      <link>${escapeXml(postUrl)}</link>
      <guid isPermaLink="true">${escapeXml(postUrl)}</guid>
      <pubDate>${pubDate}</pubDate>
      <description>${escapeXml(description)}</description>
${categories ? `${categories}\n` : ''}    </item>`
    })
    .join('\n')

  const rssXml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>${escapeXml(`${SITE_CONFIG.name} — Blog`)}</title>
    <link>${escapeXml(blogUrl)}</link>
    <description>${escapeXml(SITE_CONFIG.blog.description)}</description>
    <language>en-us</language>
    <lastBuildDate>${new Date().toUTCString()}</lastBuildDate>
    <atom:link href="${escapeXml(feedUrl)}" rel="self" type="application/rss+xml" />
${itemsXml}
  </channel>
</rss>`

  return new NextResponse(rssXml, {
    headers: {
      'Content-Type': 'application/rss+xml; charset=utf-8',
      'Cache-Control':
        'public, max-age=0, s-maxage=300, stale-while-revalidate=600',
    },
  })
}
