/* eslint-disable @typescript-eslint/no-explicit-any */
import { BLOCKS, Document } from '@contentful/rich-text-types'

export interface TocHeading {
  id: string
  text: string
  level: 2 | 3 | 4
}

/**
 * Recursively extracts plain text from a Contentful Rich Text node.
 */
export function extractNodePlainText(node: any): string {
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
 * Extracts all H2, H3, and H4 headings with deterministic anchor IDs
 * from a Contentful Rich Text Document or legacy HTML string.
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
      const text = match[2].replace(/<[^>]+>/g, '').trim()
      if (!text) continue
      const id = createHeadingSlug(text, usedCounts)
      headings.push({ id, text, level })
    }
    return headings
  }

  const nodes = Array.isArray(content.content) ? content.content : []
  for (const node of nodes) {
    const level = HEADING_LEVEL_MAP[node?.nodeType]
    if (!level) continue
    const text = extractNodePlainText(node).trim()
    if (!text) continue
    const id = createHeadingSlug(text, usedCounts)
    headings.push({ id, text, level })
  }

  return headings
}
