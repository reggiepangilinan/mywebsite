import { blogConfig } from '@/config/blog'
import type { BlogPost, BlogPostFields } from '@/lib/contentful'
import { extractPlainText } from '@/lib/rich-text-plain-text'

export interface SearchableBlogPost {
  id: string
  slug: string
  title: string
  subtitle?: string
  excerpt: string
  tags: string[]
  publishDate: string
  author?: string
  bodySnippet: string
}

export interface AiSearchMatch {
  slug: string
  relevanceReason: string
}

export interface AiSearchResponse {
  mode: 'ai' | 'fallback'
  query: string
  answer: string | null
  results: AiSearchMatch[]
  suggestedQueries: string[]
  fallbackReason?: string
}

const STOP_WORDS = new Set([
  'a',
  'an',
  'and',
  'are',
  'as',
  'at',
  'be',
  'by',
  'can',
  'do',
  'does',
  'for',
  'from',
  'how',
  'i',
  'in',
  'is',
  'it',
  'my',
  'of',
  'on',
  'or',
  'that',
  'the',
  'this',
  'to',
  'use',
  'using',
  'what',
  'when',
  'where',
  'which',
  'who',
  'why',
  'with',
  'you',
  'your',
])

export function buildSearchableCatalog(
  posts: BlogPost[],
  includeBody = true
): SearchableBlogPost[] {
  return posts
    .map((post) => {
      const fields = post.fields as unknown as BlogPostFields
      if (!fields?.slug || !fields?.title) return null

      return {
        id: post.sys.id,
        slug: fields.slug,
        title: fields.title,
        subtitle: fields.subtitle,
        excerpt: fields.excerpt || '',
        tags: Array.isArray(fields.tags)
          ? fields.tags.map((t) => String(t))
          : [],
        publishDate: fields.publishDate || '',
        author: fields.author,
        bodySnippet: includeBody
          ? extractPlainText(
              fields.content,
              blogConfig.search.maxBodyCharsPerPost
            )
          : '',
      } as SearchableBlogPost
    })
    .filter((entry): entry is SearchableBlogPost => entry !== null)
}

function tokenizeQuery(query: string): string[] {
  const rawTokens = query
    .toLowerCase()
    .replace(/[^a-z0-9.#+-]+/g, ' ')
    .trim()
    .split(/\s+/)
    .filter((t) => t.length >= 2)

  const meaningful = rawTokens.filter((t) => !STOP_WORDS.has(t))
  return meaningful.length > 0 ? meaningful : rawTokens
}

function buildFallbackReason(
  matchedFields: Set<string>,
  matchedTags: string[]
): string {
  if (matchedTags.length > 0) {
    return `Matches topic ${matchedTags.slice(0, 2).join(', ')} and article content.`
  }
  if (matchedFields.has('title')) {
    return 'Directly matches the article title.'
  }
  if (matchedFields.has('subtitle') || matchedFields.has('excerpt')) {
    return 'Matches key terms in the article summary.'
  }
  return 'Mentions related terms in the article body.'
}

/**
 * Deterministic weighted lexical + tag search used for instant client filtering
 * and zero-secret server fallback when GEMINI_API_KEY is unset or unavailable.
 */
export function runLocalBlogSearch(
  query: string,
  catalog: SearchableBlogPost[],
  activeTag?: string
): AiSearchResponse {
  const trimmedQuery = query.trim()
  const normalizedTag = activeTag?.trim().toLowerCase()

  const tagFiltered = normalizedTag
    ? catalog.filter((post) =>
        post.tags.some((t) => t.toLowerCase() === normalizedTag)
      )
    : catalog

  if (!trimmedQuery) {
    return {
      mode: 'fallback',
      query: '',
      answer: null,
      results: tagFiltered.map((post) => ({
        slug: post.slug,
        relevanceReason: normalizedTag
          ? `Tagged with ${activeTag}.`
          : 'Recent article.',
      })),
      suggestedQueries: [],
    }
  }

  const lowerQuery = trimmedQuery.toLowerCase()
  const tokens = tokenizeQuery(trimmedQuery)

  const scored = tagFiltered
    .map((post) => {
      let score = 0
      const matchedFields = new Set<string>()
      const matchedTags: string[] = []

      const titleLower = post.title.toLowerCase()
      const subtitleLower = (post.subtitle || '').toLowerCase()
      const excerptLower = post.excerpt.toLowerCase()
      const bodyLower = post.bodySnippet.toLowerCase()

      if (titleLower.includes(lowerQuery)) {
        score += 18
        matchedFields.add('title')
      }
      if (excerptLower.includes(lowerQuery)) {
        score += 10
        matchedFields.add('excerpt')
      }

      for (const token of tokens) {
        if (titleLower.includes(token)) {
          score += 8
          matchedFields.add('title')
        }
        if (subtitleLower.includes(token)) {
          score += 5
          matchedFields.add('subtitle')
        }
        for (const tag of post.tags) {
          if (tag.toLowerCase().includes(token)) {
            score += 7
            matchedFields.add('tags')
            if (!matchedTags.includes(tag)) {
              matchedTags.push(tag)
            }
          }
        }
        if (excerptLower.includes(token)) {
          score += 4
          matchedFields.add('excerpt')
        }
        if (bodyLower && bodyLower.includes(token)) {
          score += 2
          matchedFields.add('body')
        }
      }

      return {
        post,
        score,
        matchedFields,
        matchedTags,
      }
    })
    .filter((item) => item.score > 0)
    .sort((a, b) => b.score - a.score)

  return {
    mode: 'fallback',
    query: trimmedQuery,
    answer: null,
    results: scored.map((item) => ({
      slug: item.post.slug,
      relevanceReason: buildFallbackReason(
        item.matchedFields,
        item.matchedTags
      ),
    })),
    suggestedQueries: [],
  }
}
