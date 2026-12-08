import {
  SITE_SEARCH_PAGES,
  SITE_SEARCH_STARTER_PROMPTS,
  SiteSearchPage,
} from '@/config/profile-knowledge'
import {
  AiSearchMatch,
  runLocalBlogSearch,
  SearchableBlogPost,
} from '@/lib/blog-search-local'

export interface SitePageMatch {
  href: string
  title: string
  reason: string
  external?: boolean
}

export interface SiteSearchResponse {
  mode: 'ai' | 'fallback'
  intent: 'profile' | 'blog' | 'mixed' | 'out_of_scope'
  query: string
  answer: string | null
  matchedPages: SitePageMatch[]
  matchedPosts: AiSearchMatch[]
  suggestedQueries: string[]
  fallbackReason?: string
}

/**
 * Fast local lexical search across allowlisted site pages and published blog posts.
 * Used for 0 ms instant client filtering and zero-secret server fallback.
 */
export function runLocalSiteSearch(
  query: string,
  catalog: SearchableBlogPost[],
  pages: SiteSearchPage[] = SITE_SEARCH_PAGES
): SiteSearchResponse {
  const trimmed = query.trim()
  if (!trimmed) {
    const quickLinks = pages.filter(
      (p) => p.href === '/about' || p.href === '/blog'
    )
    return {
      mode: 'fallback',
      intent: 'mixed',
      query: '',
      answer: null,
      matchedPages: (quickLinks.length > 0
        ? quickLinks
        : pages.slice(0, 2)
      ).map((p) => ({
        href: p.href,
        title: p.title,
        reason: p.description,
        external: p.external,
      })),
      matchedPosts: [],
      suggestedQueries: SITE_SEARCH_STARTER_PROMPTS.slice(0, 2),
    }
  }

  const lower = trimmed.toLowerCase()
  const tokens = lower
    .replace(/[^a-z0-9.#+-]+/g, ' ')
    .trim()
    .split(/\s+/)
    .filter((t) => t.length >= 2)

  const matchedPages: SitePageMatch[] = pages
    .map((page) => {
      let score = 0
      const titleLower = page.title.toLowerCase()
      const descLower = page.description.toLowerCase()
      if (titleLower.includes(lower)) score += 12
      if (descLower.includes(lower)) score += 6
      for (const token of tokens) {
        if (titleLower.includes(token)) score += 6
        if (descLower.includes(token)) score += 3
        if (page.keywords.some((k) => k.toLowerCase().includes(token))) {
          score += 5
        }
      }
      return { page, score }
    })
    .filter((item) => item.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, 3)
    .map(({ page }) => ({
      href: page.href,
      title: page.title,
      reason: page.description,
      external: page.external,
    }))

  const blogLocal = runLocalBlogSearch(trimmed, catalog)
  const matchedPosts = blogLocal.results.slice(0, 5)

  const intent: SiteSearchResponse['intent'] =
    matchedPages.length > 0 && matchedPosts.length === 0
      ? 'profile'
      : matchedPosts.length > 0 && matchedPages.length === 0
        ? 'blog'
        : 'mixed'

  return {
    mode: 'fallback',
    intent,
    query: trimmed,
    answer: null,
    matchedPages,
    matchedPosts,
    suggestedQueries: [],
  }
}
