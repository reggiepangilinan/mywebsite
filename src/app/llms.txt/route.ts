import { NextResponse } from 'next/server'
import { SITE_CONFIG } from '@/config/site'
import { BlogPostFields, getBlogPostSummaries } from '@/lib/contentful'
import { joinUrl } from '@/lib/url-utils'

export const dynamic = 'force-dynamic'

/**
 * Dynamic /llms.txt endpoint following the llms.txt specification.
 * Gives AI search engines and LLM agents a clean, Markdown-formatted map
 * of the site, author identity, and every published blog post.
 */
export async function GET() {
  const { items: posts } = await getBlogPostSummaries(1000, 0, {
    includeFeaturedImage: false,
  })

  const postLines =
    posts.length > 0
      ? posts.map((post) => {
          const fields = post.fields as unknown as BlogPostFields
          const url = joinUrl(SITE_CONFIG.url, `/blog/${fields.slug}`)
          const date = fields.publishDate
            ? new Date(fields.publishDate).toISOString().split('T')[0]
            : ''
          const tags =
            Array.isArray(fields.tags) && fields.tags.length > 0
              ? ` [Tags: ${fields.tags.join(', ')}]`
              : ''
          const summary = fields.excerpt || fields.subtitle || ''
          return `- [${fields.title}](${url})${date ? ` (${date})` : ''}: ${summary}${tags}`
        })
      : ['- No published posts available yet.']

  const content = [
    `# ${SITE_CONFIG.name}`,
    '',
    `> ${SITE_CONFIG.description}. Technical writing on Next.js, TypeScript, React, Contentful, Netlify, software architecture, SEO, and engineering leadership.`,
    '',
    '## Core Pages',
    '',
    `- [Home](${SITE_CONFIG.url}): Overview and introduction to ${SITE_CONFIG.name}`,
    `- [About](${joinUrl(SITE_CONFIG.url, '/about')}): Background, engineering leadership experience, and technical skills`,
    `- [Blog](${joinUrl(SITE_CONFIG.url, '/blog')}): Technical articles, architecture deep-dives, and engineering lessons`,
    '',
    '## Machine-Readable Feeds',
    '',
    `- [Sitemap XML](${joinUrl(SITE_CONFIG.url, '/sitemap.xml')})`,
    `- [RSS Feed](${joinUrl(SITE_CONFIG.url, '/rss.xml')})`,
    '',
    '## Profiles',
    '',
    `- [GitHub](${SITE_CONFIG.social.github})`,
    `- [LinkedIn](${SITE_CONFIG.social.linkedin})`,
    '',
    '## Published Blog Posts',
    '',
    ...postLines,
    '',
  ].join('\n')

  return new NextResponse(content, {
    headers: {
      'Content-Type': 'text/markdown; charset=utf-8',
      'Cache-Control':
        'public, max-age=0, s-maxage=300, stale-while-revalidate=600',
    },
  })
}
