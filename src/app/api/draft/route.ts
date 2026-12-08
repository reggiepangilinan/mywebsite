import crypto from 'crypto'
import { cookies, draftMode } from 'next/headers'
import { NextRequest, NextResponse } from 'next/server'
import { getBlogPost } from '@/lib/contentful'
import { DRAFT_SLUG_COOKIE, timingSafeSecretMatch } from '@/lib/security'

function normalizeSlug(raw: string | null): string | null {
  if (!raw) return null
  const trimmed = raw.trim().replace(/^\/+|\/+$/g, '')
  if (!trimmed || !/^[a-zA-Z0-9\-_]+$/.test(trimmed)) return null
  return trimmed
}

/**
 * Enable Draft Mode and mark the bypass cookie SameSite=None; Secure so it
 * works inside Contentful Studio's cross-site preview iframe as well as in a
 * standalone browser tab. When `scopedSlug` is provided (signed PR preview link),
 * restricts Draft Mode visibility to that single slug.
 */
async function enableDraftModeForIframe(scopedSlug?: string) {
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

  if (scopedSlug) {
    cookieStore.set({
      name: DRAFT_SLUG_COOKIE,
      value: scopedSlug,
      httpOnly: true,
      path: '/',
      secure: true,
      sameSite: 'none',
      partitioned: true,
    })
  } else {
    cookieStore.delete(DRAFT_SLUG_COOKIE)
  }
}

function verifySignedPreview(
  slug: string,
  expParam: string | null,
  sigParam: string | null,
  expectedSecret: string
): boolean {
  if (!expParam || !sigParam) return false
  if (!/^\d+$/.test(expParam) || !/^[a-f0-9]{64}$/i.test(sigParam)) {
    return false
  }
  const exp = Number.parseInt(expParam, 10)
  const nowSeconds = Math.floor(Date.now() / 1000)
  if (!Number.isFinite(exp) || exp <= nowSeconds) {
    return false
  }
  const expectedSig = crypto
    .createHmac('sha256', expectedSecret)
    .update(`${slug}:${exp}`)
    .digest('hex')
  return timingSafeSecretMatch(sigParam.toLowerCase(), expectedSig)
}

/**
 * Enable Contentful Draft Preview Mode
 *
 * Supported authorization modes:
 * 1. Contentful Content Preview URL:
 *    https://<domain>/api/draft?secret=<CONTENTFUL_PREVIEW_SECRET>&slug={entry.fields.slug}
 * 2. Signed, single-slug expiring PR preview link (safe in public PRs):
 *    https://<domain>/api/draft?slug=<slug>&exp=<unixSeconds>&sig=<hmacSha256Hex>
 *
 * Omit `slug` (with `secret`) to preview the `/blog` listing with unpublished drafts included.
 */
export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url)
  const secret = searchParams.get('secret')
  const rawSlug = searchParams.get('slug')
  const expParam = searchParams.get('exp')
  const sigParam = searchParams.get('sig')

  const expectedSecret = process.env.CONTENTFUL_PREVIEW_SECRET?.trim()
  if (!expectedSecret) {
    return NextResponse.json(
      { error: 'Draft preview is not configured' },
      { status: 500 }
    )
  }

  const trimmedSecret = secret?.trim()
  const hasValidSecret = Boolean(
    trimmedSecret && timingSafeSecretMatch(trimmedSecret, expectedSecret)
  )

  if (rawSlug) {
    const slug = normalizeSlug(rawSlug)
    if (!slug) {
      return NextResponse.json({ error: 'Invalid slug' }, { status: 400 })
    }

    const hasValidSignedLink = verifySignedPreview(
      slug,
      expParam,
      sigParam,
      expectedSecret
    )

    if (!hasValidSecret && !hasValidSignedLink) {
      return NextResponse.json(
        { error: 'Invalid or expired preview token' },
        { status: 401 }
      )
    }

    const post = await getBlogPost(slug, { preview: true })
    if (!post) {
      return NextResponse.json(
        { error: `Draft post not found for slug "${slug}"` },
        { status: 404 }
      )
    }

    await enableDraftModeForIframe(hasValidSecret ? undefined : slug)
    return NextResponse.redirect(new URL(`/blog/${slug}`, request.url))
  }

  if (!hasValidSecret) {
    return NextResponse.json(
      { error: 'Invalid preview secret' },
      { status: 401 }
    )
  }

  await enableDraftModeForIframe()
  return NextResponse.redirect(new URL('/blog', request.url))
}
