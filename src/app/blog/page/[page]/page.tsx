import { getBlogPosts } from '@/lib/contentful'
import AnimatedSection from '@/components/AnimatedSection'
import BlogPostList from '@/components/BlogPostList'
import PaginationControls from '@/components/PaginationControls'
import { blogConfig } from '@/config/blog'
import { SITE_CONFIG } from '@/config/site'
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
  const { items: posts, total } = await getBlogPosts(POSTS_PER_PAGE, skip)

  // If page number is too high, return 404
  const totalPages = Math.ceil(total / POSTS_PER_PAGE)
  if (pageNumber > totalPages && total > 0) {
    notFound()
  }

  return (
    <div className={styles.page}>
      <div className="container">
        <div className={styles.content}>
          <AnimatedSection delay={0}>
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
          </AnimatedSection>

          <BlogPostList
            posts={posts}
            showFeaturedLead={false}
            emptyState={{
              title: 'No posts found',
              description: "This page doesn't contain any blog posts.",
              showBackToFirst: true,
            }}
          />

          <AnimatedSection delay={250}>
            <PaginationControls
              currentPage={pageNumber}
              totalPages={totalPages}
              totalPosts={total}
              postsPerPage={POSTS_PER_PAGE}
              basePath="/blog"
            />
          </AnimatedSection>
        </div>
      </div>
    </div>
  )
}

// Generate static params for known pages (helps with prerendering)
export async function generateStaticParams() {
  try {
    const { total } = await getBlogPosts(1, 0) // Just get total count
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

  return {
    title: `Blog Posts - Page ${pageNumber} | ${SITE_CONFIG.name}`,
    description: `Browse ${SITE_CONFIG.blog.description.toLowerCase()} Page ${pageNumber} of blog posts.`,
    robots: pageNumber > 3 ? 'noindex, follow' : 'index, follow', // Don't index deep pages
  }
}
