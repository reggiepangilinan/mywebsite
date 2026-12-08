import { BLOCKS, Document } from '@contentful/rich-text-types'

export interface TocHeading {
  id: string
  text: string
  level: 2
}

export interface RichTextNodeLike {
  nodeType?: string
  value?: string
  content?: RichTextNodeLike[]
}

/**
 * Strips emojis and presentation/joiner characters from TOC labels
 * while preserving plain numbers, letters, and punctuation.
 */
export function stripEmojis(text: string): string {
  return text
    .replace(/[0-9#*]\uFE0F?\u20E3/g, '')
    .replace(
      /[\p{Extended_Pictographic}\p{Emoji_Presentation}\p{Emoji_Modifier}\p{Regional_Indicator}\uFE0E\uFE0F\u200D\u20E3]/gu,
      ''
    )
    .replace(/\s+/g, ' ')
    .trim()
}

/**
 * Recursively extracts plain text from a Contentful Rich Text node.
 */
export function extractNodePlainText(
  node: RichTextNodeLike | null | undefined
): string {
  if (!node) return ''
  if (typeof node.value === 'string') return node.value
  if (Array.isArray(node.content)) {
    return node.content.map(extractNodePlainText).join('')
  }
  return ''
}

/**
 * Generates a deterministic, URL-safe anchor ID from heading text,
 * deduplicating repeated headings via a shared count map.
 */
export function createHeadingSlug(
  rawText: string,
  usedCounts: Map<string, number>
): string {
  const base =
    rawText
      .toLowerCase()
      .normalize('NFKD')
      .replace(/[^\p{L}\p{N}\s-]/gu, '')
      .trim()
      .replace(/\s+/g, '-')
      .replace(/-+/g, '-')
      .slice(0, 80) || 'section'

  const prev = usedCounts.get(base) || 0
  usedCounts.set(base, prev + 1)
  return prev === 0 ? base : `${base}-${prev + 1}`
}

const HEADING_LEVEL_MAP: Record<string, 2 | 3 | 4> = {
  [BLOCKS.HEADING_2]: 2,
  [BLOCKS.HEADING_3]: 3,
  [BLOCKS.HEADING_4]: 4,
}

/**
 * Extracts top-level H2 headings with deterministic anchor IDs and clean
 * emoji-free labels from a Contentful Rich Text Document or legacy HTML string.
 * H3/H4 headings still advance the shared slug counter so IDs stay in sync
 * with RichTextRenderer.
 */
export function extractHeadingsFromRichText(
  content: Document | string | null | undefined
): TocHeading[] {
  if (!content) return []
  const usedCounts = new Map<string, number>()
  const headings: TocHeading[] = []

  if (typeof content === 'string') {
    const matches = content.matchAll(/<h([2-4])[^>]*>([\s\S]*?)<\/h\1>/gi)
    for (const match of matches) {
      const level = Number(match[1]) as 2 | 3 | 4
      const rawText = match[2].replace(/<[^>]+>/g, '').trim()
      if (!rawText) continue
      const id = createHeadingSlug(rawText, usedCounts)
      if (level !== 2) continue
      const label = stripEmojis(rawText)
      if (!label) continue
      headings.push({ id, text: label, level: 2 })
    }
    return headings
  }

  const nodes = Array.isArray(content.content)
    ? (content.content as unknown as RichTextNodeLike[])
    : []
  for (const node of nodes) {
    const level = node?.nodeType ? HEADING_LEVEL_MAP[node.nodeType] : undefined
    if (!level) continue
    const rawText = extractNodePlainText(node).trim()
    if (!rawText) continue
    const id = createHeadingSlug(rawText, usedCounts)
    if (level !== 2) continue
    const label = stripEmojis(rawText)
    if (!label) continue
    headings.push({ id, text: label, level: 2 })
  }

  return headings
}
