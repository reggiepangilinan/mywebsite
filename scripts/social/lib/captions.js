/**
 * Deterministic, zero-AI caption builders using each blog post's existing
 * Open Graph summary (title + subtitle/excerpt + tags + canonical URL).
 */

const INSTAGRAM_MAX_CHARS = 2200
const THREADS_MAX_UTF8_BYTES = 490 // Safety margin under Meta's 500-byte cap

/**
 * Formats a tag array into clean Instagram hashtags (max 8).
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
 * Sanitizes a primary tag into a valid Threads topic_tag
 * (1-50 chars, no periods or ampersands).
 */
function buildThreadsTopicTag(tags = []) {
  for (const raw of tags) {
    const cleaned = String(raw || '')
      .replace(/[.&]+/g, ' ')
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, 50)
    if (cleaned.length >= 1) {
      return cleaned
    }
  }
  return null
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

  // Trim back to the last space if possible to avoid cutting mid-word
  const lastSpace = result.lastIndexOf(' ')
  if (lastSpace > Math.floor(result.length * 0.6)) {
    result = result.slice(0, lastSpace)
  }

  return `${result.trimEnd()}${ellipsis}`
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

/**
 * Instagram Feed caption (max 2,200 chars).
 * Includes title, OG summary, canonical blog URL, and clean hashtags.
 */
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
    const trimmedSummary =
      summary.length > maxBody
        ? `${summary.slice(0, maxBody - 1).trimEnd()}…`
        : summary
    caption = [title, trimmedSummary, footer].filter(Boolean).join('\n\n')
  }

  return caption.slice(0, INSTAGRAM_MAX_CHARS)
}

/**
 * Threads post text (strictly <= 490 UTF-8 bytes) + optional topic_tag.
 * Preserves the full clickable blog URL at the end.
 */
function buildThreadsPayload(post) {
  const title = String(post.title || '').trim()
  const summary = buildOgSummary(post)
  const url = String(post.url || '').trim()
  const topicTag = buildThreadsTopicTag(post.tags)

  const urlSuffix = url ? `\n\n${url}` : ''
  const suffixBytes = Buffer.byteLength(urlSuffix, 'utf8')
  const bodyBudget = Math.max(80, THREADS_MAX_UTF8_BYTES - suffixBytes)

  let body = title
  if (summary && summary.toLowerCase() !== title.toLowerCase()) {
    body = `${title}\n\n${summary}`
  }

  const trimmedBody = truncateUtf8(body, bodyBudget)
  const text = `${trimmedBody}${urlSuffix}`

  return {
    text,
    topicTag,
  }
}

module.exports = {
  buildOgSummary,
  buildInstagramCaption,
  buildThreadsPayload,
  buildThreadsTopicTag,
  formatHashtags,
  truncateUtf8,
}
