import { cookies, draftMode } from 'next/headers'
import { NextRequest, NextResponse } from 'next/server'
import { DRAFT_SLUG_COOKIE, getSafeRedirectPath } from '@/lib/security'

/**
 * Disable Next.js Draft Mode and redirect back to the live page.
 */
export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url)
  const redirectPath = getSafeRedirectPath(searchParams.get('redirect'))

  const draft = await draftMode()
  draft.disable()

  const cookieStore = await cookies()
  cookieStore.delete(DRAFT_SLUG_COOKIE)

  return NextResponse.redirect(new URL(redirectPath, request.url))
}
