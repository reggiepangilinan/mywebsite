import { draftMode } from 'next/headers'
import { NextRequest, NextResponse } from 'next/server'

function getSafeRedirectPath(raw: string | null): string {
  if (!raw) return '/blog'
  const trimmed = raw.trim()
  // Allow only relative paths starting with a single "/" (prevent open redirects)
  if (!trimmed.startsWith('/') || trimmed.startsWith('//')) {
    return '/blog'
  }
  return trimmed
}

/**
 * Disable Next.js Draft Mode and redirect back to the live page.
 */
export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url)
  const redirectPath = getSafeRedirectPath(searchParams.get('redirect'))

  const draft = await draftMode()
  draft.disable()

  return NextResponse.redirect(new URL(redirectPath, request.url))
}
