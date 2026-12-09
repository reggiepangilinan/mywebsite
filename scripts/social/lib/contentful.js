/**
 * Fetches live published blog posts directly from the website's public
 * `/api/search/index` endpoint — zero Contentful secrets required, and
 * guarantees only posts actually live on the blog are syndicated.
 *
 * Also supports a local fallback from published/<slug>/index.md when offline
 * during `--dry-run` tests.
 */
const fs = require('fs')
const path = require('path')
const { getSiteUrl } = require('./site-config')

/**
 * Normalizes a Contentful asset URL to https:// and requests JPEG conversion
 * at 1440px width (16:9 landscape) via Contentful's Images API.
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

/**
 * Transforms a Contentful asset URL into a 1080x1080 (1:1) JPEG with a
 * gallery-black (#0a0a0a) matte frame via Contentful's fit=pad so 16:9 Swiss
 * posters are never cropped on Instagram's grid.
 */
function toContentfulSquareJpegUrl(rawUrl) {
  if (!rawUrl) return null
  const normalized = rawUrl.startsWith('//') ? `https:${rawUrl}` : rawUrl
  try {
    const parsed = new URL(normalized)
    if (parsed.hostname.includes('ctfassets.net')) {
      parsed.searchParams.set('fm', 'jpg')
      parsed.searchParams.set('q', '90')
      parsed.searchParams.set('w', '1080')
      parsed.searchParams.set('h', '1080')
      parsed.searchParams.set('fit', 'pad')
      parsed.searchParams.set('bg', 'rgb:0a0a0a')
    }
    return parsed.toString()
  } catch {
    return normalized
  }
}

function normalizeBlogPost(entry, siteUrl) {
  const fields = entry?.fields || {}
  const slug = String(fields.slug || '').trim()
  if (!slug) return null

  const title = String(fields.title || '').trim()
  const subtitle = String(fields.subtitle || '').trim()
  const excerpt = String(fields.excerpt || '').trim()
  const tags = Array.isArray(fields.tags) ? fields.tags.filter(Boolean) : []
  const publishDate =
    fields.publishDate || entry?.sys?.createdAt || new Date().toISOString()

  const rawImageUrl = fields.featuredImage?.fields?.file?.url || null
  const imageUrlJpeg = toContentfulJpegUrl(rawImageUrl)
  const imageUrlSquareJpeg = toContentfulSquareJpegUrl(rawImageUrl)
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
    imageUrlSquareJpeg,
    imageAlt,
  }
}

function sortPosts(posts, order) {
  return [...posts].sort((a, b) => {
    const cmp = String(a.publishDate).localeCompare(String(b.publishDate))
    return order === 'newest' ? -cmp : cmp
  })
}

/**
 * Fetches all live published blog posts from `${siteUrl}/api/search/index`.
 */
async function fetchPublishedPosts({ order = 'oldest' } = {}) {
  const siteUrl = getSiteUrl()
  const indexUrl = `${siteUrl}/api/search/index?includeImages=1`

  const res = await fetch(indexUrl, {
    headers: { Accept: 'application/json' },
  })
  if (!res.ok) {
    throw new Error(
      `Failed to fetch live blog posts from ${indexUrl} (HTTP ${res.status})`
    )
  }

  const data = await res.json()
  const rawPosts = Array.isArray(data?.posts) ? data.posts : []
  const normalized = rawPosts
    .map((entry) => normalizeBlogPost(entry, siteUrl))
    .filter(Boolean)

  return sortPosts(normalized, order)
}

/**
 * Parses YAML frontmatter from published/<slug>/index.md for offline local
 * dry-run previews when the live blog cannot be reached.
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

    let tags = []
    const inlineTagsMatch = fm.match(/^tags:\s*\[([^\]]*)\]/m)
    if (inlineTagsMatch) {
      tags = inlineTagsMatch[1]
        .split(',')
        .map((t) => t.trim().replace(/^["']|["']$/g, ''))
        .filter(Boolean)
    } else {
      const blockTagsMatch = fm.match(/^tags:\s*\r?\n((?:\s*-\s*.+\r?\n?)+)/m)
      if (blockTagsMatch) {
        tags = blockTagsMatch[1]
          .split(/\r?\n/)
          .map((line) =>
            line
              .replace(/^\s*-\s*/, '')
              .trim()
              .replace(/^["']|["']$/g, '')
          )
          .filter(Boolean)
      }
    }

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
      imageUrlSquareJpeg: hasLocalHero
        ? `https://images.ctfassets.net/<space>/<asset>/hero.png?fm=jpg&q=90&w=1080&h=1080&fit=pad&bg=rgb:0a0a0a`
        : null,
      imageAlt: title,
    })
  }

  return sortPosts(posts, order)
}

module.exports = {
  toContentfulJpegUrl,
  toContentfulSquareJpegUrl,
  fetchPublishedPosts,
  loadLocalPublishedPostsFallback,
}
