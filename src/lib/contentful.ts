/* eslint-disable @typescript-eslint/no-explicit-any */
import { cache } from 'react'
import { createClient, Entry, EntrySkeletonType, Asset } from 'contentful'
import {
  createClient as createManagementClient,
  isPublished,
} from 'contentful-management'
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

function getContentfulClient(preview = false) {
  return preview ? previewClient : client
}

export interface ContentfulQueryOptions {
  preview?: boolean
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

    const response = await activeClient.getEntries<BlogPostSkeleton>({
      content_type: 'blogPost',
      limit,
      skip,
      order: ['-fields.publishDate', '-sys.createdAt'] as any,
      include: 2, // Include linked assets (featured images)
    })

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

      const response = await activeClient.getEntries<BlogPostSkeleton>({
        content_type: 'blogPost',
        'fields.slug[match]': slug,
        limit: 1,
        include: 2, // Include linked assets (featured images)
      } as any)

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
  const { items } = await getBlogPosts(50, 0, options)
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

// Management API for deletion operations
export async function deleteAllBlogPosts(
  spaceId: string,
  managementToken: string
): Promise<{ success: boolean; deletedCount: number; errors: string[] }> {
  try {
    await logAppEvent('Bulk', 'Starting bulk deletion of all blog posts')

    const managementClient = createManagementClient(
      {
        accessToken: managementToken,
      },
      {
        type: 'plain',
        defaults: {
          spaceId,
          environmentId: 'master',
        },
      }
    )

    // Get all blog post entries
    const entries = await managementClient.entry.getMany({
      query: {
        content_type: 'blogPost',
        limit: 1000, // Contentful max limit
      },
    })

    await logAppEvent(
      'Bulk',
      `Found ${entries.items.length} blog posts to delete`
    )

    const errors: string[] = []
    let deletedCount = 0

    // Delete each entry
    for (const entry of entries.items) {
      try {
        // First unpublish if published
        if (isPublished(entry)) {
          await managementClient.entry.unpublish({ entryId: entry.sys.id })
          await logAppEvent(
            'Bulk',
            `Unpublished entry: ${entry.fields.title?.['en-US'] || entry.sys.id}`
          )
        }

        // Then delete
        await managementClient.entry.delete({ entryId: entry.sys.id })
        deletedCount++
        await logAppEvent(
          'Bulk',
          `Deleted entry: ${entry.fields.title?.['en-US'] || entry.sys.id}`
        )
      } catch (error) {
        const errorMsg = `Failed to delete entry ${entry.sys.id}: ${error instanceof Error ? error.message : error}`
        errors.push(errorMsg)
        await logAppEvent('Error', errorMsg)
      }
    }

    await logAppEvent(
      'Bulk',
      `Bulk deletion completed - ${deletedCount} deleted, ${errors.length} errors`
    )

    return {
      success: errors.length === 0,
      deletedCount,
      errors,
    }
  } catch (error) {
    const errorMsg = `Bulk deletion failed: ${error instanceof Error ? error.message : error}`
    await logAppEvent('Error', errorMsg)
    return {
      success: false,
      deletedCount: 0,
      errors: [errorMsg],
    }
  }
}
