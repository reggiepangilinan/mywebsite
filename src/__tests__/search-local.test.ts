import { describe, expect, it } from 'vitest'
import {
  runLocalBlogSearch,
  type SearchableBlogPost,
} from '@/lib/blog-search-local'
import { buildRankedCatalogContext } from '@/lib/blog-search'
import { runLocalSiteSearch } from '@/lib/site-search-local'

function makeCatalog(count: number): SearchableBlogPost[] {
  return Array.from({ length: count }, (_, idx) => ({
    id: `post-${idx + 1}`,
    slug: `article-${idx + 1}`,
    title:
      idx === 24
        ? 'Deep Dive into Contentful ISR Caching'
        : `Engineering Article ${idx + 1}`,
    excerpt: `Summary for article ${idx + 1}`,
    tags: idx === 24 ? ['Contentful', 'Next.js'] : ['General'],
    publishDate: `2026-01-${String((idx % 28) + 1).padStart(2, '0')}T00:00:00Z`,
    bodySnippet: `UNIQUE_BODY_${idx + 1} ` + 'x'.repeat(500),
  }))
}

describe('local blog and site search', () => {
  it('ranks title and tag matches highest in runLocalBlogSearch', () => {
    const catalog = makeCatalog(30)
    const res = runLocalBlogSearch('Contentful ISR', catalog)
    expect(res.mode).toBe('fallback')
    expect(res.results[0]?.slug).toBe('article-25')
  })

  it('filters strictly by activeTag when provided', () => {
    const catalog = makeCatalog(5)
    catalog[1].tags = ['Security']
    const res = runLocalBlogSearch('', catalog, 'security')
    expect(res.results.map((r) => r.slug)).toEqual(['article-2'])
  })

  it('returns quick links when site search query is empty and matches pages + posts when populated', () => {
    const catalog = makeCatalog(3)
    const empty = runLocalSiteSearch('', catalog)
    expect(empty.matchedPages.length).toBeGreaterThan(0)
    expect(empty.matchedPosts).toEqual([])

    const aboutMatch = runLocalSiteSearch('about career experience', catalog)
    expect(aboutMatch.matchedPages.some((p) => p.href === '/about')).toBe(true)
  })

  it('pre-ranks top candidates and omits bodySnippet for posts beyond maxDetailedPosts', () => {
    const catalog = makeCatalog(30)
    const context = buildRankedCatalogContext(
      'Contentful ISR',
      catalog,
      undefined,
      10
    )

    // Top matching post (#25) must appear with full bodySnippet
    expect(context).toContain('slug: article-25')
    expect(context).toContain('UNIQUE_BODY_25')

    // Remaining 20 posts must appear in metadata summary without bodySnippet
    expect(context).toContain(
      'ADDITIONAL PUBLISHED ARTICLES (METADATA SUMMARY)'
    )
    const bodySnippetCount = (context.match(/UNIQUE_BODY_/g) || []).length
    expect(bodySnippetCount).toBe(10)
    expect(context).toContain('slug: article-30')
  })
})
