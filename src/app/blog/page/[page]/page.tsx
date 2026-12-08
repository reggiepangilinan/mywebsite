import { Suspense } from 'react'
import { notFound } from 'next/navigation'
import { getBlogPostSummaries } from '@/lib/contentful'
import { serializePostForList } from '@/lib/blog-post-serializer'
import BlogPageHeader from '@/components/BlogPageHeader'
import BlogPostList from '@/components/BlogPostList'
import BlogSearch from '@/components/BlogSearch'
import PaginationControls from '@/components/PaginationControls'
import { blogConfig } from '@/config/blog'
import { ISR_CONFIG } from '@/config/isr'
import { SITE_CONFIG } from '@/config/site'
import { joinUrl } from '@/lib/url-utils'
import styles from '../../blog.module.css'

// Use ISR for paginated pages (pages 2+) for cost efficiency
// NOTE: Must match ISR_CONFIG.BLOG_PAGINATION_REVALIDATE (3600)
export const revalidate = 3600 // 1 hour

const POSTS_PER_PAGE = blogConfig.postsPerPage

function parsePageParam(raw: string): number | null {
  if (!/^\d+$/.test(raw)) return null
  const num = Number.parseInt(raw, 10)
  return Number.isSafeInteger(num) ? num : null
}

export default async function BlogPagePaginated({
  params,
}: {
  params: Promise<{ page: string }>
}) {
  const resolvedParams = await params
  const pageNumber = parsePageParam(resolvedParams.page)

  // Validate page number strictly (reject malformed slugs like "2abc")
  if (pageNumber === null || pageNumber < 2) {
    notFound()
  }

  ISR_CONFIG.validatePageRevalidate('blog-pagination', revalidate)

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
          <BlogPageHeader total={total} pageNumber={pageNumber} />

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
  const pageNumber = parsePageParam(resolvedParams.page) ?? 2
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
