import crypto from 'crypto'
import { cookies, draftMode } from 'next/headers'
import { NextRequest, NextResponse } from 'next/server'
import { getBlogPost } from '@/lib/contentful'

function secretsMatch(provided: string, expected: string): boolean {
  const a = Buffer.from(provided)
  const b = Buffer.from(expected)
  if (a.length !== b.length) return false
  return crypto.timingSafeEqual(a, b)
}

function normalizeSlug(raw: string | null): string | null {
  if (!raw) return null
  const trimmed = raw.trim().replace(/^\/+|\/+$/g, '')
  if (!trimmed || !/^[a-zA-Z0-9\-_]+$/.test(trimmed)) return null
  return trimmed
}

/**
 * Enable Draft Mode and mark the bypass cookie SameSite=None; Secure so it
 * works inside Contentful Studio's cross-site preview iframe as well as in a
 * standalone browser tab.
 */
async function enableDraftModeForIframe() {
  const draft = await draftMode()
  draft.enable()

  const cookieStore = await cookies()
  const bypassCookie = cookieStore.get('__prerender_bypass')
  if (bypassCookie) {
    cookieStore.set({
      name: '__prerender_bypass',
      value: bypassCookie.value,
      httpOnly: true,
      path: '/',
      secure: true,
      sameSite: 'none',
      partitioned: true,
    })
  }
}

/**
 * Enable Contentful Draft Preview Mode
 *
 * Configure Contentful Content Preview URL as:
 *   https://<domain>/api/draft?secret=<CONTENTFUL_PREVIEW_SECRET>&slug={entry.fields.slug}
 *
 * Omit `slug` to preview the `/blog` listing with unpublished drafts included.
 */
export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url)
  const secret = searchParams.get('secret')
  const rawSlug = searchParams.get('slug')

  const expectedSecret = process.env.CONTENTFUL_PREVIEW_SECRET
  if (!expectedSecret) {
    return NextResponse.json(
      { error: 'Draft preview is not configured' },
      { status: 500 }
    )
  }

  if (!secret || !secretsMatch(secret, expectedSecret)) {
    return NextResponse.json(
      { error: 'Invalid preview secret' },
      { status: 401 }
    )
  }

  if (rawSlug) {
    const slug = normalizeSlug(rawSlug)
    if (!slug) {
      return NextResponse.json({ error: 'Invalid slug' }, { status: 400 })
    }

    const post = await getBlogPost(slug, { preview: true })
    if (!post) {
      return NextResponse.json(
        { error: `Draft post not found for slug "${slug}"` },
        { status: 404 }
      )
    }

    await enableDraftModeForIframe()
    return NextResponse.redirect(new URL(`/blog/${slug}`, request.url))
  }

  await enableDraftModeForIframe()
  return NextResponse.redirect(new URL('/blog', request.url))
}
