import { Document } from '@contentful/rich-text-types'

interface RichTextLikeNode {
  nodeType?: string
  value?: string
  content?: RichTextLikeNode[]
}

const BLOCK_NODE_TYPES = new Set([
  'paragraph',
  'heading-1',
  'heading-2',
  'heading-3',
  'heading-4',
  'heading-5',
  'heading-6',
  'blockquote',
  'list-item',
])

const SKIPPED_NODE_TYPES = new Set([
  'embedded-asset-block',
  'embedded-entry-block',
  'embedded-entry-inline',
  'hr',
])

function collectText(node: RichTextLikeNode, parts: string[]): void {
  if (!node || (node.nodeType && SKIPPED_NODE_TYPES.has(node.nodeType))) {
    return
  }

  if (node.nodeType === 'text' && typeof node.value === 'string') {
    const trimmed = node.value.trim()
    if (trimmed) {
      parts.push(trimmed)
    }
    return
  }

  if (Array.isArray(node.content)) {
    for (const child of node.content) {
      collectText(child, parts)
    }
    if (node.nodeType && BLOCK_NODE_TYPES.has(node.nodeType)) {
      parts.push('\n')
    }
  }
}

function stripHtmlTags(raw: string): string {
  return raw.replace(/<[^>]+>/g, ' ')
}

/**
 * Extracts normalized plain text from Contentful RichText documents or string content
 * and trims at a word boundary to keep AI search prompts compact.
 */
export function extractPlainText(
  content: string | Document | null | undefined,
  maxLength = 1800
): string {
  if (!content) return ''

  let rawText = ''
  if (typeof content === 'string') {
    rawText = stripHtmlTags(content)
  } else {
    const parts: string[] = []
    collectText(content as unknown as RichTextLikeNode, parts)
    rawText = parts.join(' ')
  }

  const normalized = rawText
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n{2,}/g, '\n')
    .replace(/[ \t]{2,}/g, ' ')
    .trim()

  if (normalized.length <= maxLength) {
    return normalized
  }

  const slice = normalized.slice(0, maxLength)
  const lastSpace = slice.lastIndexOf(' ')
  const cut = lastSpace > maxLength * 0.7 ? slice.slice(0, lastSpace) : slice
  return `${cut.trim()}…`
}
