import { NextRequest, NextResponse } from 'next/server'
import { revalidatePath, revalidateTag } from 'next/cache'
import { timingSafeSecretMatch } from '@/lib/security'

/**
 * On-Demand Revalidation API Endpoint
 *
 * Triggers revalidation of specific pages, feeds, or cache tags when called
 * from Contentful webhooks or authenticated admin requests.
 *
 * Authentication:
 * - POST: `Authorization: Bearer <secret>`, `x-revalidation-secret` header, or JSON body `secret` (Contentful webhook compatibility)
 * - GET: `Authorization: Bearer <secret>` or `x-revalidation-secret` header (never query string)
 */

function extractHeaderSecret(request: NextRequest): string | null {
  const authHeader = request.headers.get('authorization')
  if (authHeader?.toLowerCase().startsWith('bearer ')) {
    const token = authHeader.slice(7).trim()
    if (token) return token
  }
  const customHeader = request.headers.get('x-revalidation-secret')?.trim()
  return customHeader || null
}

// Helper function to validate and clean slug
function validateSlug(slug: unknown): string | null {
  if (!slug) return null

  const cleanSlug = String(slug).trim()
  if (!cleanSlug) return null

  // Remove leading/trailing slashes and validate format
  const normalizedSlug = cleanSlug.replace(/^\/+|\/+$/g, '')

  // Basic slug validation (alphanumeric, hyphens, underscores)
  if (!/^[a-zA-Z0-9\-_]+$/.test(normalizedSlug)) {
    console.warn(`[REVALIDATION] Invalid slug format: "${normalizedSlug}"`)
    return null
  }

  return normalizedSlug
}

function isValidRevalidatePath(value: unknown): value is string {
  return (
    typeof value === 'string' &&
    value.startsWith('/') &&
    !value.startsWith('//') &&
    !value.includes('\\')
  )
}

function revalidateFeedsAndSeo(results: string[]) {
  try {
    revalidatePath('/sitemap.xml')
    revalidatePath('/sitemap-isr.xml')
    revalidatePath('/robots.txt')
    revalidatePath('/rss.xml')
    revalidatePath('/llms.txt')
    results.push('Revalidated sitemaps, robots.txt, rss.xml, and llms.txt')
  } catch (error) {
    console.error('[REVALIDATION ERROR] Failed to revalidate SEO/feeds:', error)
    results.push('ERROR: Failed to revalidate SEO/feeds')
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const {
      secret: bodySecret,
      path,
      tag,
      type = 'path',
      ...restPayload
    } = body
    const headerSecret = extractHeaderSecret(request)
    const providedSecret =
      headerSecret || (typeof bodySecret === 'string' ? bodySecret.trim() : '')

    // Enhanced logging for debugging webhook issues (never log secrets)
    console.log(`[REVALIDATION REQUEST] ${new Date().toISOString()}`)
    console.log(
      '[REVALIDATION REQUEST] Sanitized payload:',
      JSON.stringify(
        {
          hasSecret: Boolean(providedSecret),
          path,
          tag,
          type,
          ...restPayload,
        },
        null,
        2
      )
    )

    // Security: Verify the secret token using constant-time comparison
    const expectedSecret = process.env.REVALIDATION_SECRET?.trim()
    if (!expectedSecret) {
      console.error(
        '[REVALIDATION ERROR] Missing REVALIDATION_SECRET environment variable'
      )
      return NextResponse.json(
        { error: 'Revalidation not configured' },
        { status: 500 }
      )
    }

    if (
      !providedSecret ||
      !timingSafeSecretMatch(providedSecret, expectedSecret)
    ) {
      console.error('[REVALIDATION ERROR] Invalid secret token provided')
      return NextResponse.json(
        { error: 'Invalid secret token' },
        { status: 401 }
      )
    }

    const startTime = Date.now()
    const results: string[] = []

    // Revalidate by path (specific pages)
    if (type === 'path') {
      const pathsToRevalidate = Array.isArray(path) ? path : [path]

      for (const pathToRevalidate of pathsToRevalidate) {
        if (isValidRevalidatePath(pathToRevalidate)) {
          revalidatePath(pathToRevalidate)
          results.push(`Revalidated path: ${pathToRevalidate}`)
        }
      }
    }

    // Revalidate by tag (cache tags)
    if (type === 'tag') {
      const tagsToRevalidate = Array.isArray(tag) ? tag : [tag]

      for (const tagToRevalidate of tagsToRevalidate) {
        if (typeof tagToRevalidate === 'string' && tagToRevalidate.trim()) {
          revalidateTag(tagToRevalidate.trim(), 'max')
          results.push(`Revalidated tag: ${tagToRevalidate.trim()}`)
        }
      }
    }

    // Handle specific content types from Contentful webhooks
    if (type === 'contentful') {
      const { contentType, slug, entryId } = body

      console.log('[REVALIDATION] Contentful webhook processing:', {
        contentType,
        slug,
        entryId,
        hasSlug: !!slug,
        slugType: typeof slug,
      })

      if (contentType === 'blogPost' && slug) {
        // Validate and clean the slug
        const cleanSlug = validateSlug(slug)

        if (!cleanSlug) {
          console.error(
            '[REVALIDATION ERROR] Invalid slug provided for blog post:',
            slug
          )
          results.push('ERROR: Invalid slug provided for blog post')

          // Fallback: revalidate all blog content
          console.log(
            '[REVALIDATION] Falling back to revalidating all blog content'
          )
          revalidatePath('/blog', 'layout')
          results.push('Revalidated all blog content (fallback)')
          revalidateFeedsAndSeo(results)
        } else {
          // Revalidate specific blog post with multiple strategies
          console.log(
            `[REVALIDATION] Revalidating specific blog post: /blog/${cleanSlug}`
          )

          try {
            revalidatePath(`/blog/${cleanSlug}`)
            results.push(`Revalidated blog post: /blog/${cleanSlug}`)

            revalidatePath(`/blog/${cleanSlug}`, 'page')
            results.push(`Revalidated blog post (page): /blog/${cleanSlug}`)
          } catch (error) {
            console.error(
              `[REVALIDATION ERROR] Failed to revalidate blog post ${cleanSlug}:`,
              error
            )
            results.push(`ERROR: Failed to revalidate blog post ${cleanSlug}`)
          }

          // Also revalidate blog list to show updated content
          console.log('[REVALIDATION] Revalidating blog list: /blog')
          try {
            revalidatePath('/blog')
            revalidatePath('/blog', 'layout')
            results.push('Revalidated blog list: /blog')
          } catch (error) {
            console.error(
              '[REVALIDATION ERROR] Failed to revalidate blog list:',
              error
            )
            results.push('ERROR: Failed to revalidate blog list')
          }

          revalidateFeedsAndSeo(results)
        }
      } else if (contentType === 'blogPost') {
        // If no slug provided, revalidate all blog content
        console.log(
          '[REVALIDATION] No slug provided, revalidating all blog content'
        )
        revalidatePath('/blog', 'layout')
        results.push('Revalidated all blog content')

        revalidateFeedsAndSeo(results)
      } else {
        console.log(
          '[REVALIDATION] Non-blog content or unknown content type:',
          contentType
        )
      }
    }

    // Default: revalidate common pages if no specific target
    if (results.length === 0) {
      revalidatePath('/blog')
      revalidateFeedsAndSeo(results)
    }

    const duration = Date.now() - startTime

    console.log(
      `[REVALIDATION COMPLETE] ${new Date().toISOString()} - Duration: ${duration}ms`
    )
    console.log(`[REVALIDATION COMPLETE] Results: ${results.join(', ')}`)
    console.log(`[REVALIDATION COMPLETE] Total actions: ${results.length}`)

    return NextResponse.json({
      success: true,
      message: 'Revalidation completed',
      results,
      duration: `${duration}ms`,
      timestamp: new Date().toISOString(),
    })
  } catch (error) {
    console.error('[REVALIDATION ERROR]', error)

    return NextResponse.json(
      {
        error: 'Revalidation failed',
        timestamp: new Date().toISOString(),
      },
      { status: 500 }
    )
  }
}

// GET method for authenticated status checks (header auth only — no query-string secrets)
export async function GET(request: NextRequest) {
  const secret = extractHeaderSecret(request)

  const expectedSecret = process.env.REVALIDATION_SECRET?.trim()
  if (!expectedSecret) {
    return NextResponse.json(
      { error: 'Revalidation not configured' },
      { status: 500 }
    )
  }

  if (!secret || !timingSafeSecretMatch(secret, expectedSecret)) {
    return NextResponse.json(
      { error: 'Invalid or missing secret' },
      { status: 401 }
    )
  }

  return NextResponse.json({
    status: 'Revalidation endpoint is active',
    timestamp: new Date().toISOString(),
    environment: process.env.NODE_ENV,
    usage: {
      post: '/api/revalidate',
      methods: ['POST', 'GET'],
      authHeaders: ['Authorization: Bearer <secret>', 'x-revalidation-secret'],
    },
  })
}
