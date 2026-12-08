import { SITE_CONFIG } from '@/config/site'
import type { BlogPost, BlogPostFields } from '@/lib/contentful'
import { joinUrl } from '@/lib/url-utils'

export function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;')
}

export function formatSitemapDate(
  date: string | Date | null | undefined
): string {
  if (!date) return new Date().toISOString().split('T')[0]
  return new Date(date).toISOString().split('T')[0]
}

export function getPostLastMod(post: BlogPost): string {
  const fields = post.fields as unknown as BlogPostFields
  const publishTime = fields.publishDate
    ? new Date(fields.publishDate).getTime()
    : 0
  const updatedTime = post.sys?.updatedAt
    ? new Date(post.sys.updatedAt).getTime()
    : 0
  const latest = Math.max(publishTime, updatedTime)
  return formatSitemapDate(latest > 0 ? new Date(latest) : new Date())
}

export function buildSitemapXml(
  blogPosts: BlogPost[],
  trailingComment?: string
): string {
  const latestBlogDate =
    blogPosts.length > 0
      ? blogPosts.reduce((latest, post) => {
          const mod = getPostLastMod(post)
          return mod > latest ? mod : latest
        }, '')
      : formatSitemapDate(new Date())

  const staticEntries = SITE_CONFIG.staticPages
    .map((page) => {
      const lastmod =
        page.path === '/blog' ? latestBlogDate : formatSitemapDate(page.lastmod)

      return `  <url>
    <loc>${escapeXml(joinUrl(SITE_CONFIG.url, page.path))}</loc>
    <lastmod>${lastmod}</lastmod>
    <changefreq>${page.changefreq}</changefreq>
    <priority>${page.priority}</priority>
  </url>`
    })
    .join('\n')

  const postEntries = blogPosts
    .map((post) => {
      const fields = post.fields as unknown as BlogPostFields
      return `  <url>
    <loc>${escapeXml(joinUrl(SITE_CONFIG.url, `/blog/${fields.slug}`))}</loc>
    <lastmod>${getPostLastMod(post)}</lastmod>
    <changefreq>${SITE_CONFIG.blog.changefreq}</changefreq>
    <priority>${SITE_CONFIG.blog.priority}</priority>
  </url>`
    })
    .join('\n')

  const body = postEntries ? `${staticEntries}\n${postEntries}` : staticEntries
  const commentLine = trailingComment ? `\n<!-- ${trailingComment} -->` : ''

  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${body}
</urlset>${commentLine}`
}

export function buildFallbackSitemapXml(trailingComment?: string): string {
  const today = formatSitemapDate(new Date())
  const staticEntries = SITE_CONFIG.staticPages
    .map(
      (page) => `  <url>
    <loc>${escapeXml(joinUrl(SITE_CONFIG.url, page.path))}</loc>
    <lastmod>${today}</lastmod>
    <changefreq>${page.changefreq}</changefreq>
    <priority>${page.priority}</priority>
  </url>`
    )
    .join('\n')

  const commentLine = trailingComment ? `\n<!-- ${trailingComment} -->` : ''

  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${staticEntries}
</urlset>${commentLine}`
}
