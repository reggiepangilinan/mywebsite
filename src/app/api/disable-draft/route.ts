import { cookies, draftMode } from 'next/headers'
import { NextRequest, NextResponse } from 'next/server'
import { DRAFT_SLUG_COOKIE, getSafeRedirectPath } from '@/lib/security'

/**
 * Disable Next.js Draft Mode and redirect back to the live page.
 * Clears both standard and CHIPS-partitioned (SameSite=None; Secure; Partitioned)
 * cookies so "Exit preview" works in Chrome after Contentful Studio iframe previews.
 */
export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url)
  const redirectPath = getSafeRedirectPath(searchParams.get('redirect'))

  const draft = await draftMode()
  draft.disable()

  const cookieStore = await cookies()
  cookieStore.delete(DRAFT_SLUG_COOKIE)

  const response = NextResponse.redirect(new URL(redirectPath, request.url))
  const expiredPartitioned = {
    value: '',
    httpOnly: true,
    path: '/',
    secure: true,
    sameSite: 'none' as const,
    partitioned: true,
    maxAge: 0,
    expires: new Date(0),
  }

  response.cookies.set('__prerender_bypass', '', expiredPartitioned)
  response.cookies.set(DRAFT_SLUG_COOKIE, '', expiredPartitioned)

  return response
}
