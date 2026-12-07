/**
 * Deterministic, zero-AI caption builders using each blog post's existing
 * Open Graph summary (title + subtitle/excerpt + tags + canonical URL),
 * formatted cleanly for each Buffer channel service (Instagram, Threads, X,
 * LinkedIn, Bluesky, Mastodon, etc.).
 */

const INSTAGRAM_MAX_CHARS = 2200
const THREADS_MAX_UTF8_BYTES = 490 // Safety margin under Meta's 500-byte cap
const TWITTER_MAX_WEIGHTED_CHARS = 275 // Safety margin under X's 280-char cap (URLs = 23 chars via t.co)
const TWITTER_URL_WEIGHT = 23
const BLUESKY_MAX_CHARS = 295
const MASTODON_MAX_CHARS = 490
const DEFAULT_MAX_CHARS = 1500

/**
 * Formats a tag array into clean hashtags.
 */
function formatHashtags(tags = [], maxCount = 8) {
  const seen = new Set()
  const hashtags = []

  for (const raw of tags) {
    const cleaned = String(raw || '')
      .replace(/[^a-zA-Z0-9]+/g, '')
      .trim()
    if (!cleaned) continue
    const key = cleaned.toLowerCase()
    if (seen.has(key)) continue
    seen.add(key)
    hashtags.push(`#${cleaned}`)
    if (hashtags.length >= maxCount) break
  }

  return hashtags
}

/**
 * Truncates text at a word boundary so its UTF-8 byte length fits within maxBytes.
 */
function truncateUtf8(text, maxBytes) {
  if (Buffer.byteLength(text, 'utf8') <= maxBytes) {
    return text
  }

  const ellipsis = '…'
  const ellipsisBytes = Buffer.byteLength(ellipsis, 'utf8')
  const budget = Math.max(0, maxBytes - ellipsisBytes)

  let result = ''
  for (const char of text) {
    const next = result + char
    if (Buffer.byteLength(next, 'utf8') > budget) break
    result = next
  }

  const lastSpace = result.lastIndexOf(' ')
  if (lastSpace > Math.floor(result.length * 0.6)) {
    result = result.slice(0, lastSpace)
  }

  return `${result.trimEnd()}${ellipsis}`
}

/**
 * Truncates text at a word boundary so its character length fits within maxChars.
 */
function truncateChars(text, maxChars) {
  if (text.length <= maxChars) return text
  const budget = Math.max(0, maxChars - 1)
  let result = text.slice(0, budget)
  const lastSpace = result.lastIndexOf(' ')
  if (lastSpace > Math.floor(result.length * 0.6)) {
    result = result.slice(0, lastSpace)
  }
  return `${result.trimEnd()}…`
}

/**
 * Builds the Open Graph summary matching src/app/blog/[slug]/page.tsx:
 * subtitle + excerpt (deduplicated), falling back to subtitle or excerpt.
 */
function buildOgSummary(post) {
  const subtitle = String(post.subtitle || '').trim()
  const excerpt = String(post.excerpt || '').trim()

  if (subtitle && excerpt) {
    if (excerpt.toLowerCase().includes(subtitle.toLowerCase())) {
      return excerpt
    }
    if (subtitle.toLowerCase().includes(excerpt.toLowerCase())) {
      return subtitle
    }
    return `${subtitle} — ${excerpt}`
  }

  return subtitle || excerpt || ''
}

function buildInstagramCaption(post) {
  const title = String(post.title || '').trim()
  const summary = buildOgSummary(post)
  const hashtags = formatHashtags(post.tags, 8)
  const urlLine = `Read the full post: ${post.url}`

  const sections = [title]
  if (summary && summary.toLowerCase() !== title.toLowerCase()) {
    sections.push(summary)
  }
  sections.push(urlLine)
  if (hashtags.length > 0) {
    sections.push(hashtags.join(' '))
  }

  let caption = sections.join('\n\n')
  if (caption.length > INSTAGRAM_MAX_CHARS) {
    const footer = [urlLine, hashtags.join(' ')].filter(Boolean).join('\n\n')
    const maxBody = Math.max(
      100,
      INSTAGRAM_MAX_CHARS - footer.length - title.length - 10
    )
    const trimmedSummary = truncateChars(summary, maxBody)
    caption = [title, trimmedSummary, footer].filter(Boolean).join('\n\n')
  }

  return caption.slice(0, INSTAGRAM_MAX_CHARS)
}

function buildThreadsCaption(post) {
  const title = String(post.title || '').trim()
  const summary = buildOgSummary(post)
  const url = String(post.url || '').trim()
  const hashtags = formatHashtags(post.tags, 3)

  const footerParts = [url, hashtags.join(' ')].filter(Boolean)
  const footerSuffix =
    footerParts.length > 0 ? `\n\n${footerParts.join('\n\n')}` : ''
  const suffixBytes = Buffer.byteLength(footerSuffix, 'utf8')
  const bodyBudget = Math.max(80, THREADS_MAX_UTF8_BYTES - suffixBytes)

  let body = title
  if (summary && summary.toLowerCase() !== title.toLowerCase()) {
    body = `${title}\n\n${summary}`
  }

  return `${truncateUtf8(body, bodyBudget)}${footerSuffix}`
}

function buildTwitterCaption(post) {
  const title = String(post.title || '').trim()
  const summary = buildOgSummary(post)
  const url = String(post.url || '').trim()
  const hashtags = formatHashtags(post.tags, 3)
  const tagLine = hashtags.join(' ')

  const footerParts = [url, tagLine].filter(Boolean)
  const footerSuffix =
    footerParts.length > 0 ? `\n\n${footerParts.join('\n')}` : ''

  // X counts any URL as 23 characters via t.co shortening
  const urlWeight = url ? TWITTER_URL_WEIGHT : 0
  const tagWeight = tagLine ? (url ? 1 : 0) + tagLine.length : 0
  const suffixWeight = footerParts.length > 0 ? 2 + urlWeight + tagWeight : 0
  const bodyBudget = Math.max(60, TWITTER_MAX_WEIGHTED_CHARS - suffixWeight)

  let body = title
  if (summary && summary.toLowerCase() !== title.toLowerCase()) {
    body = `${title}\n\n${summary}`
  }

  return `${truncateChars(body, bodyBudget)}${footerSuffix}`
}

function buildGenericCaption(
  post,
  maxChars = DEFAULT_MAX_CHARS,
  maxHashtags = 5
) {
  const title = String(post.title || '').trim()
  const summary = buildOgSummary(post)
  const url = String(post.url || '').trim()
  const hashtags = formatHashtags(post.tags, maxHashtags)

  const footerParts = [url, hashtags.join(' ')].filter(Boolean)
  const footerSuffix =
    footerParts.length > 0 ? `\n\n${footerParts.join('\n\n')}` : ''
  const bodyBudget = Math.max(80, maxChars - footerSuffix.length)

  let body = title
  if (summary && summary.toLowerCase() !== title.toLowerCase()) {
    body = `${title}\n\n${summary}`
  }

  return `${truncateChars(body, bodyBudget)}${footerSuffix}`
}

/**
 * Formats a blog post's OG summary for a given Buffer channel service.
 */
function buildCaptionForService(service, post) {
  const key = String(service || '').toLowerCase()
  switch (key) {
    case 'instagram':
      return buildInstagramCaption(post)
    case 'threads':
      return buildThreadsCaption(post)
    case 'twitter':
    case 'x':
      return buildTwitterCaption(post)
    case 'bluesky':
      return buildGenericCaption(post, BLUESKY_MAX_CHARS, 3)
    case 'mastodon':
      return buildGenericCaption(post, MASTODON_MAX_CHARS, 5)
    default:
      return buildGenericCaption(post, DEFAULT_MAX_CHARS, 5)
  }
}

module.exports = {
  buildOgSummary,
  buildInstagramCaption,
  buildThreadsCaption,
  buildTwitterCaption,
  buildCaptionForService,
  formatHashtags,
  truncateUtf8,
  truncateChars,
}
