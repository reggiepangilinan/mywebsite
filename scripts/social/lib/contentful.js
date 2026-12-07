/**
 * Fetches published blog posts from Contentful Delivery API and normalizes
 * canonical URLs + Contentful CDN JPEG URLs (?fm=jpg&q=90&w=1440) for
 * Instagram (which strictly requires JPEG) and Threads.
 *
 * Also supports a local fallback from published/<slug>/index.md during
 * zero-secret --dry-run tests.
 */
const fs = require('fs')
const path = require('path')
const { createClient } = require('contentful')
const { getSiteUrl } = require('./site-config')

/**
 * Normalizes a Contentful asset URL to https:// and requests JPEG conversion
 * at 1440px width via Contentful's Images API.
 */
function toContentfulJpegUrl(rawUrl) {
  if (!rawUrl) return null
  const normalized = rawUrl.startsWith('//') ? `https:${rawUrl}` : rawUrl
  try {
    const parsed = new URL(normalized)
    if (parsed.hostname.includes('ctfassets.net')) {
      parsed.searchParams.set('fm', 'jpg')
      parsed.searchParams.set('q', '90')
      parsed.searchParams.set('w', '1440')
    }
    return parsed.toString()
  } catch {
    return normalized
  }
}

function normalizeContentfulEntry(entry, siteUrl) {
  const fields = entry.fields || {}
  const slug = String(fields.slug || '').trim()
  if (!slug) return null

  const title = String(fields.title || '').trim()
  const subtitle = String(fields.subtitle || '').trim()
  const excerpt = String(fields.excerpt || '').trim()
  const tags = Array.isArray(fields.tags) ? fields.tags.filter(Boolean) : []
  const publishDate =
    fields.publishDate || entry.sys?.createdAt || new Date().toISOString()

  const rawImageUrl = fields.featuredImage?.fields?.file?.url || null
  const imageUrlJpeg = toContentfulJpegUrl(rawImageUrl)
  const imageAlt = String(
    fields.featuredImage?.fields?.description ||
      fields.featuredImage?.fields?.title ||
      title
  )
    .trim()
    .slice(0, 1000)

  return {
    slug,
    title,
    subtitle,
    excerpt,
    tags,
    publishDate,
    url: `${siteUrl}/blog/${slug}`,
    imageUrlJpeg,
    imageAlt,
  }
}

/**
 * Fetches all published blogPost entries from Contentful Delivery API.
 */
async function fetchPublishedPosts({ order = 'oldest' } = {}) {
  const siteUrl = getSiteUrl()
  const space = process.env.CONTENTFUL_SPACE_ID
  const accessToken = process.env.CONTENTFUL_ACCESS_TOKEN

  if (!space || !accessToken) {
    return null
  }

  const client = createClient({ space, accessToken })
  const allEntries = []
  const pageSize = 100
  let skip = 0

  while (true) {
    const res = await client.getEntries({
      content_type: 'blogPost',
      order: order === 'newest' ? '-fields.publishDate' : 'fields.publishDate',
      limit: pageSize,
      skip,
      include: 2,
    })

    allEntries.push(...res.items)
    if (allEntries.length >= res.total || res.items.length === 0) {
      break
    }
    skip += pageSize
  }

  return allEntries
    .map((entry) => normalizeContentfulEntry(entry, siteUrl))
    .filter(Boolean)
}

/**
 * Parses YAML frontmatter from published/<slug>/index.md for zero-secret local
 * dry-run previews when Contentful credentials are not configured.
 */
function loadLocalPublishedPostsFallback({ order = 'oldest' } = {}) {
  const siteUrl = getSiteUrl()
  const publishedDir = path.resolve(process.cwd(), 'published')
  if (!fs.existsSync(publishedDir)) return []

  const posts = []
  for (const entry of fs.readdirSync(publishedDir, { withFileTypes: true })) {
    if (!entry.isDirectory()) continue
    const mdPath = path.join(publishedDir, entry.name, 'index.md')
    if (!fs.existsSync(mdPath)) continue

    const raw = fs.readFileSync(mdPath, 'utf8')
    const fmMatch = raw.match(/^---\r?\n([\s\S]*?)\r?\n---/)
    if (!fmMatch) continue

    const fm = fmMatch[1]
    const getField = (name) => {
      const m = fm.match(new RegExp(`^${name}:\\s*(.+)$`, 'm'))
      return m ? m[1].trim().replace(/^["']|["']$/g, '') : ''
    }

    const tagsMatch = fm.match(/^tags:\s*\[([^\]]*)\]/m)
    const tags = tagsMatch
      ? tagsMatch[1]
          .split(',')
          .map((t) => t.trim().replace(/^["']|["']$/g, ''))
          .filter(Boolean)
      : []

    const slug = getField('slug') || entry.name
    const title = getField('title') || slug
    const subtitle = getField('subtitle')
    const excerpt = getField('excerpt')
    const publishDate = getField('publishDate') || '2026-01-01'
    const hasLocalHero = fs.existsSync(
      path.join(publishedDir, entry.name, 'images/hero.png')
    )

    posts.push({
      slug,
      title,
      subtitle,
      excerpt,
      tags,
      publishDate,
      url: `${siteUrl}/blog/${slug}`,
      imageUrlJpeg: hasLocalHero
        ? `https://images.ctfassets.net/<space>/<asset>/hero.png?fm=jpg&q=90&w=1440`
        : null,
      imageAlt: title,
    })
  }

  posts.sort((a, b) => {
    const cmp = String(a.publishDate).localeCompare(String(b.publishDate))
    return order === 'newest' ? -cmp : cmp
  })

  return posts
}

module.exports = {
  toContentfulJpegUrl,
  fetchPublishedPosts,
  loadLocalPublishedPostsFallback,
}
