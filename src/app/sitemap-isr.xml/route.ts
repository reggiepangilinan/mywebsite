import { NextResponse } from 'next/server'
import { SITE_CONFIG } from '@/config/site'
import {
  BlogPost,
  BlogPostFields,
  getBlogPostSummaries,
} from '@/lib/contentful'
import { ISR_CONFIG } from '@/config/isr'
import { joinUrl } from '@/lib/url-utils'

// 6-hour ISR fallback + on-demand invalidation via POST /api/revalidate
export const revalidate = 21600

function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;')
}

function formatDate(date: string | Date | null | undefined): string {
  if (!date) return new Date().toISOString().split('T')[0]
  return new Date(date).toISOString().split('T')[0]
}

function getPostLastMod(post: BlogPost): string {
  const fields = post.fields as unknown as BlogPostFields
  const publishTime = fields.publishDate
    ? new Date(fields.publishDate).getTime()
    : 0
  const updatedTime = post.sys?.updatedAt
    ? new Date(post.sys.updatedAt).getTime()
    : 0
  const latest = Math.max(publishTime, updatedTime)
  return formatDate(latest > 0 ? new Date(latest) : new Date())
}

export async function GET() {
  try {
    // Fetch all published blog post metadata (up to Contentful's 1000-entry limit)
    const { items: blogPosts } = await getBlogPostSummaries(1000, 0, {
      includeFeaturedImage: false,
    })

    const latestBlogDate =
      blogPosts.length > 0
        ? blogPosts.reduce((latest, post) => {
            const mod = getPostLastMod(post)
            return mod > latest ? mod : latest
          }, '')
        : formatDate(new Date())

    const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${SITE_CONFIG.staticPages
  .map((page) => {
    const lastmod =
      page.path === '/blog' ? latestBlogDate : formatDate(page.lastmod)

    return `  <url>
    <loc>${escapeXml(joinUrl(SITE_CONFIG.url, page.path))}</loc>
    <lastmod>${lastmod}</lastmod>
    <changefreq>${page.changefreq}</changefreq>
    <priority>${page.priority}</priority>
  </url>`
  })
  .join('\n')}
${blogPosts
  .map((post) => {
    const fields = post.fields as unknown as BlogPostFields
    return `  <url>
    <loc>${escapeXml(joinUrl(SITE_CONFIG.url, `/blog/${fields.slug}`))}</loc>
    <lastmod>${getPostLastMod(post)}</lastmod>
    <changefreq>${SITE_CONFIG.blog.changefreq}</changefreq>
    <priority>${SITE_CONFIG.blog.priority}</priority>
  </url>`
  })
  .join('\n')}
</urlset>
<!-- Generated with ISR every ${ISR_CONFIG.formatDuration(revalidate)} -->`

    return new NextResponse(sitemap, {
      headers: {
        'Content-Type': 'application/xml',
        'Cache-Control':
          'public, max-age=21600, s-maxage=21600, stale-while-revalidate=86400',
      },
    })
  } catch (error) {
    console.error('Error generating sitemap:', error)

    const fallbackSitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${SITE_CONFIG.staticPages
  .map(
    (page) => `  <url>
    <loc>${escapeXml(joinUrl(SITE_CONFIG.url, page.path))}</loc>
    <lastmod>${formatDate(new Date())}</lastmod>
    <changefreq>${page.changefreq}</changefreq>
    <priority>${page.priority}</priority>
  </url>`
  )
  .join('\n')}
</urlset>
<!-- Fallback sitemap - Contentful unavailable -->`

    return new NextResponse(fallbackSitemap, {
      headers: {
        'Content-Type': 'application/xml',
        'Cache-Control': 'no-store',
      },
    })
  }
}
