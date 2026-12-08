import { cache } from 'react'
import {
  createClient,
  Entry,
  EntrySkeletonType,
  Asset,
  EntriesQueries,
} from 'contentful'
import { Document } from '@contentful/rich-text-types'
import { logAppEvent } from './app-logger'

// Check if environment variables are available
const spaceId = process.env.CONTENTFUL_SPACE_ID
const accessToken = process.env.CONTENTFUL_ACCESS_TOKEN
const previewAccessToken = process.env.CONTENTFUL_PREVIEW_ACCESS_TOKEN

const client =
  spaceId && accessToken
    ? createClient({
        space: spaceId,
        accessToken: accessToken,
      })
    : null

const previewClient =
  spaceId && previewAccessToken
    ? createClient({
        space: spaceId,
        accessToken: previewAccessToken,
        host: 'preview.contentful.com',
      })
    : null

export function getContentfulClient(preview = false) {
  return preview ? previewClient : client
}

export interface ContentfulQueryOptions {
  preview?: boolean
}

export interface ContentfulSummaryOptions extends ContentfulQueryOptions {
  /** Include linked featuredImage asset (default true; set false for sitemap/RSS/llms/related) */
  includeFeaturedImage?: boolean
}

export interface BlogPostFields {
  title: string
  subtitle?: string
  slug: string
  excerpt: string
  content: string | Document
  featuredImage?: Asset
  publishDate: string
  tags?: string[]
  author?: string
}

export interface BlogPostSkeleton extends EntrySkeletonType {
  contentTypeId: 'blogPost'
  fields: BlogPostFields
}

export type BlogPost = Entry<BlogPostSkeleton>

export interface BlogPostsResponse {
  items: BlogPost[]
  total: number
}

const SUMMARY_SELECT_BASE = [
  'sys.id',
  'sys.createdAt',
  'sys.updatedAt',
  'fields.title',
  'fields.subtitle',
  'fields.slug',
  'fields.excerpt',
  'fields.publishDate',
  'fields.tags',
  'fields.author',
] as const

type BlogPostEntriesQuery = EntriesQueries<BlogPostSkeleton, undefined>

/**
 * Lightweight projection query that omits full RichText `fields.content` and
 * limits linked asset resolution. Ideal for `/blog`, sitemaps, RSS, `/llms.txt`,
 * `/api/search/index`, and related posts.
 */
export async function getBlogPostSummaries(
  limit = 10,
  skip = 0,
  options: ContentfulSummaryOptions = {}
): Promise<BlogPostsResponse> {
  const { preview = false, includeFeaturedImage = true } = options
  const activeClient = getContentfulClient(preview)

  if (!activeClient) {
    await logAppEvent(
      'Contentful',
      `${preview ? 'Preview client' : 'Client'} not configured - returning empty blog post summaries`
    )
    return {
      items: [],
      total: 0,
    }
  }

  try {
    await logAppEvent(
      'Contentful',
      `Fetching blog post summaries - limit: ${limit}, skip: ${skip}, preview: ${preview}, image: ${includeFeaturedImage}`
    )

    const select = includeFeaturedImage
      ? [...SUMMARY_SELECT_BASE, 'fields.featuredImage']
      : [...SUMMARY_SELECT_BASE]

    const query = {
      content_type: 'blogPost',
      limit,
      skip,
      select,
      order: ['-fields.publishDate', '-sys.createdAt'],
      include: includeFeaturedImage ? 1 : 0,
    } as unknown as BlogPostEntriesQuery

    const response = await activeClient.getEntries<BlogPostSkeleton>(query)

    await logAppEvent(
      'Contentful',
      `Blog post summaries fetched - ${response.items.length} items, total: ${response.total}, preview: ${preview}`
    )

    return {
      items: response.items,
      total: response.total,
    }
  } catch (error) {
    await logAppEvent('Error', 'Failed to fetch blog post summaries', {
      error: error instanceof Error ? error.message : error,
      preview,
    })
    return {
      items: [],
      total: 0,
    }
  }
}

export async function getBlogPosts(
  limit = 10,
  skip = 0,
  options: ContentfulQueryOptions = {}
): Promise<BlogPostsResponse> {
  const { preview = false } = options
  const activeClient = getContentfulClient(preview)

  if (!activeClient) {
    await logAppEvent(
      'Contentful',
      `${preview ? 'Preview client' : 'Client'} not configured - returning empty blog posts`
    )
    return {
      items: [],
      total: 0,
    }
  }

  try {
    await logAppEvent(
      'Contentful',
      `Fetching blog posts - limit: ${limit}, skip: ${skip}, preview: ${preview}`
    )

    const query = {
      content_type: 'blogPost',
      limit,
      skip,
      order: ['-fields.publishDate', '-sys.createdAt'],
      include: 2, // Include linked assets (featured images)
    } as unknown as BlogPostEntriesQuery

    const response = await activeClient.getEntries<BlogPostSkeleton>(query)

    await logAppEvent(
      'Contentful',
      `Blog posts fetched successfully - ${response.items.length} items, total: ${response.total}, preview: ${preview}`
    )

    return {
      items: response.items,
      total: response.total,
    }
  } catch (error) {
    await logAppEvent('Error', 'Failed to fetch blog posts', {
      error: error instanceof Error ? error.message : error,
      preview,
    })
    return {
      items: [],
      total: 0,
    }
  }
}

// Deduplicate per-request blog post fetches across generateMetadata() and page render
const fetchBlogPostBySlug = cache(
  async (slug: string, preview = false): Promise<BlogPost | null> => {
    const activeClient = getContentfulClient(preview)

    if (!activeClient) {
      await logAppEvent(
        'Contentful',
        `${preview ? 'Preview client' : 'Client'} not configured - returning null for blog post`
      )
      return null
    }

    try {
      await logAppEvent(
        'Contentful',
        `Fetching blog post - slug: ${slug}, preview: ${preview}`
      )

      const query = {
        content_type: 'blogPost',
        'fields.slug': slug,
        limit: 1,
        include: 2, // Include linked assets (featured images)
      } as unknown as BlogPostEntriesQuery

      const response = await activeClient.getEntries<BlogPostSkeleton>(query)

      if (response.items.length === 0) {
        await logAppEvent(
          'Contentful',
          `Blog post not found - slug: ${slug}, preview: ${preview}`
        )
        return null
      }

      await logAppEvent(
        'Contentful',
        `Blog post fetched successfully - slug: ${slug}, title: ${response.items[0].fields.title}, preview: ${preview}`
      )

      return response.items[0]
    } catch (error) {
      await logAppEvent('Error', `Failed to fetch blog post - slug: ${slug}`, {
        error: error instanceof Error ? error.message : error,
        preview,
      })
      return null
    }
  }
)

export async function getBlogPost(
  slug: string,
  options: ContentfulQueryOptions = {}
): Promise<BlogPost | null> {
  return fetchBlogPostBySlug(slug, options.preview ?? false)
}

export async function getBlogPostForISR(
  slug: string,
  options: ContentfulQueryOptions = {}
): Promise<BlogPost | null> {
  return fetchBlogPostBySlug(slug, options.preview ?? false)
}

export async function getAllBlogSlugs(): Promise<string[]> {
  if (!client) {
    console.log('Contentful client not configured - returning empty slugs')
    return []
  }

  try {
    const response = await client.getEntries<BlogPostSkeleton>({
      content_type: 'blogPost',
      select: ['fields.slug'],
      limit: 1000,
    })

    return response.items.map((item) => item.fields.slug)
  } catch (error) {
    console.error('Error fetching blog slugs:', error)
    return []
  }
}

export async function getRelatedBlogPosts(
  currentSlug: string,
  tags: string[] = [],
  limit = 3,
  options: ContentfulQueryOptions = {}
): Promise<BlogPost[]> {
  const { items } = await getBlogPostSummaries(100, 0, {
    preview: options.preview,
    includeFeaturedImage: false,
  })
  const normalizedTags = new Set(tags.map((t) => t.toLowerCase()))

  const candidates = items.filter((item) => {
    const fields = item.fields as unknown as BlogPostFields
    return fields.slug !== currentSlug
  })
  if (candidates.length === 0) return []

  const scored = candidates.map((post) => {
    const fields = post.fields as unknown as BlogPostFields
    const postTags = Array.isArray(fields.tags) ? fields.tags : []
    const sharedCount = postTags.reduce(
      (count, tag) =>
        normalizedTags.has(String(tag).toLowerCase()) ? count + 1 : count,
      0
    )
    return { post, sharedCount }
  })

  // Prefer posts with shared tags; if tags overlap, sort by highest overlap then recency
  const matching = scored.filter((entry) => entry.sharedCount > 0)
  const pool = matching.length > 0 ? matching : scored

  pool.sort((a, b) => b.sharedCount - a.sharedCount)
  return pool.slice(0, limit).map((entry) => entry.post)
}
