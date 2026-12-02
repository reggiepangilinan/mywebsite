import { Document } from '@contentful/rich-text-types'

interface RichTextNodeLike {
  value?: string
  content?: RichTextNodeLike[]
}

function extractTextFromRichText(node: RichTextNodeLike | undefined): string {
  if (!node) return ''
  let text = typeof node.value === 'string' ? node.value : ''
  if (Array.isArray(node.content)) {
    for (const child of node.content) {
      const childText = extractTextFromRichText(child)
      if (childText) {
        text += (text ? ' ' : '') + childText
      }
    }
  }
  return text
}

/**
 * Estimate reading time from a Contentful RichText Document or HTML string.
 * Assumes an average technical reading speed of ~220 words per minute.
 */
export function estimateReadingTime(content: string | Document): string {
  const plainText =
    typeof content === 'string'
      ? content.replace(/<[^>]+>/g, ' ')
      : extractTextFromRichText(content as unknown as RichTextNodeLike)

  const words = plainText.trim().split(/\s+/).filter(Boolean).length
  const minutes = Math.max(1, Math.round(words / 220))
  return `${minutes} min read`
}
