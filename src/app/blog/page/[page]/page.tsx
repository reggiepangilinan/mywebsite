import { Suspense } from 'react'
import { getBlogPostSummaries } from '@/lib/contentful'
import { serializePostForList } from '@/lib/blog-post-serializer'
import BlogPostList from '@/components/BlogPostList'
import BlogSearch from '@/components/BlogSearch'
import PaginationControls from '@/components/PaginationControls'
import { blogConfig } from '@/config/blog'
import { SITE_CONFIG } from '@/config/site'
import { joinUrl } from '@/lib/url-utils'
import styles from '../../blog.module.css'
import { notFound } from 'next/navigation'

// Use ISR for paginated pages (pages 2+) for cost efficiency
export const revalidate = 3600 // 1 hour

const POSTS_PER_PAGE = blogConfig.postsPerPage

export default async function BlogPagePaginated({
  params,
}: {
  params: Promise<{ page: string }>
}) {
  const resolvedParams = await params
  const pageNumber = parseInt(resolvedParams.page)

  // Validate page number
  if (isNaN(pageNumber) || pageNumber < 2) {
    notFound()
  }

  const skip = (pageNumber - 1) * POSTS_PER_PAGE
  const { items: rawPosts, total } = await getBlogPostSummaries(
    blogConfig.search.maxCatalogPosts,
    0,
    { includeFeaturedImage: true }
  )

  // If page number is too high, return 404
  const totalPages = Math.ceil(total / POSTS_PER_PAGE)
  if (pageNumber > totalPages && total > 0) {
    notFound()
  }

  const allPosts = rawPosts.map(serializePostForList)
  const posts = allPosts.slice(skip, skip + POSTS_PER_PAGE)
  const pageEmptyState = {
    title: 'No posts found',
    description: "This page doesn't contain any blog posts.",
    showBackToFirst: true,
  }

  return (
    <div className={styles.page}>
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
              <span className={styles.pageIndicator}>Page {pageNumber}</span>
            </div>

            <p className={styles.intro}>
              Technical insights, tutorials, and thoughts on software
              engineering, leadership, and technology.
            </p>
          </header>

          <Suspense
            fallback={
              <>
                <BlogPostList
                  posts={posts}
                  showFeaturedLead={false}
                  emptyState={pageEmptyState}
                />
                <PaginationControls
                  currentPage={pageNumber}
                  totalPages={totalPages}
                  totalPosts={total}
                  postsPerPage={POSTS_PER_PAGE}
                  basePath="/blog"
                />
              </>
            }
          >
            <BlogSearch
              initialPosts={posts}
              allPosts={allPosts}
              totalPosts={total}
              totalPages={totalPages}
              postsPerPage={POSTS_PER_PAGE}
              currentPage={pageNumber}
              showFeaturedLead={false}
              showStarterPrompts={false}
              emptyState={pageEmptyState}
            />
          </Suspense>
        </div>
      </div>
    </div>
  )
}

// Generate static params for known pages (helps with prerendering)
export async function generateStaticParams() {
  try {
    const { total } = await getBlogPostSummaries(1, 0, {
      includeFeaturedImage: false,
    }) // Just get total count
    const totalPages = Math.ceil(total / POSTS_PER_PAGE)

    // Generate params for first 5 pages (most commonly accessed)
    const pages = Math.min(totalPages, 5)
    const params = []

    for (let i = 2; i <= pages; i++) {
      params.push({ page: i.toString() })
    }

    return params
  } catch (error) {
    console.error('Error generating static params for blog pagination:', error)
    return []
  }
}

// Generate metadata for each page
export async function generateMetadata({
  params,
}: {
  params: Promise<{ page: string }>
}) {
  const resolvedParams = await params
  const pageNumber = parseInt(resolvedParams.page)
  const canonicalUrl = joinUrl(SITE_CONFIG.url, `/blog/page/${pageNumber}`)

  return {
    title: `Blog Posts - Page ${pageNumber} | ${SITE_CONFIG.name}`,
    description: `Browse ${SITE_CONFIG.blog.description.toLowerCase()} Page ${pageNumber} of blog posts.`,
    alternates: {
      canonical: canonicalUrl,
    },
    robots: 'noindex, follow', // Keep /blog and individual posts indexed; let crawlers follow pagination links
  }
}
