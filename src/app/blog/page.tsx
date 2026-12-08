import { Suspense } from 'react'
import type { Metadata } from 'next'
import { cookies, draftMode } from 'next/headers'
import { getBlogPostSummaries } from '@/lib/contentful'
import { serializePostForList } from '@/lib/blog-post-serializer'
import BlogPostList from '@/components/BlogPostList'
import BlogSearch from '@/components/BlogSearch'
import DraftPreviewBanner from '@/components/DraftPreviewBanner'
import PaginationControls from '@/components/PaginationControls'
import { blogConfig } from '@/config/blog'
import { SITE_CONFIG } from '@/config/site'
import { DRAFT_SLUG_COOKIE } from '@/lib/security'
import { joinUrl } from '@/lib/url-utils'
import styles from './blog.module.css'

// Make blog list dynamic to show new posts immediately
// Individual blog posts still use ISR for performance
export const dynamic = 'force-dynamic'

interface BlogPageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}

export async function generateMetadata({
  searchParams,
}: BlogPageProps): Promise<Metadata> {
  const params = await searchParams
  const hasFilterParam = Boolean(params.tag || params.q)
  const canonicalUrl = joinUrl(SITE_CONFIG.url, '/blog')

  return {
    alternates: {
      canonical: canonicalUrl,
    },
    robots: hasFilterParam
      ? { index: false, follow: true }
      : { index: true, follow: true },
  }
}

export default async function BlogPage() {
  const { isEnabled: rawDraftMode } = await draftMode()
  let isDraftMode = rawDraftMode
  if (rawDraftMode) {
    const cookieStore = await cookies()
    // Signed PR preview links are scoped to a single slug and must not expose all drafts on /blog
    if (cookieStore.get(DRAFT_SLUG_COOKIE)?.value) {
      isDraftMode = false
    }
  }
  const { items: rawPosts, total } = await getBlogPostSummaries(
    blogConfig.search.maxCatalogPosts,
    0,
    {
      preview: isDraftMode,
      includeFeaturedImage: true,
    }
  )

  const allPosts = rawPosts.map(serializePostForList)
  const initialPosts = allPosts.slice(0, blogConfig.postsPerPage)
  const totalPages = Math.ceil(total / blogConfig.postsPerPage)

  return (
    <div className={styles.page}>
      {isDraftMode && <DraftPreviewBanner currentPath="/blog" />}
      <div className="container">
        <div className={styles.content}>
          <header className={styles.pageHeader}>
            <div className={styles.eyebrowRow}>
              <span className={styles.eyebrow}>Writing</span>
              {total > 0 && (
                <>
                  <span className={styles.eyebrowDot} aria-hidden="true">
                    ·
                  </span>
                  <span className={styles.postCount}>
                    {total} {total === 1 ? 'article' : 'articles'}
                  </span>
                </>
              )}
              <span className={styles.eyebrowDot} aria-hidden="true">
                ·
              </span>
              <a
                href="/rss.xml"
                className={styles.rssLink}
                aria-label="Subscribe via RSS feed"
              >
                <svg
                  className={styles.rssIcon}
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M4 11a9 9 0 0 1 9 9" />
                  <path d="M4 4a16 16 0 0 1 16 16" />
                  <circle cx="5" cy="19" r="1" />
                </svg>
                <span>RSS</span>
              </a>
            </div>

            <div className={styles.titleRow}>
              <h1 className={styles.title}>Blog Posts</h1>
            </div>

            <p className={styles.intro}>
              Technical insights, tutorials, and thoughts on software
              engineering, leadership, and technology.
            </p>
          </header>

          <Suspense
            fallback={
              <>
                <BlogPostList posts={initialPosts} showFeaturedLead />
                <PaginationControls
                  currentPage={1}
                  totalPages={totalPages}
                  totalPosts={total}
                  postsPerPage={blogConfig.postsPerPage}
                  basePath="/blog"
                />
              </>
            }
          >
            <BlogSearch
              initialPosts={initialPosts}
              allPosts={allPosts}
              totalPosts={total}
              totalPages={totalPages}
              postsPerPage={blogConfig.postsPerPage}
            />
          </Suspense>
        </div>
      </div>
    </div>
  )
}
