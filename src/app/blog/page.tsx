import { draftMode } from 'next/headers'
import { getBlogPosts } from '@/lib/contentful'
import BlogPostList from '@/components/BlogPostList'
import DraftPreviewBanner from '@/components/DraftPreviewBanner'
import PaginationControls from '@/components/PaginationControls'
import { blogConfig } from '@/config/blog'
import styles from './blog.module.css'

// Make blog list dynamic to show new posts immediately
// Individual blog posts still use ISR for performance
export const dynamic = 'force-dynamic'

export default async function BlogPage() {
  const { isEnabled: isDraftMode } = await draftMode()
  const { items: posts, total } = await getBlogPosts(
    blogConfig.postsPerPage,
    0,
    {
      preview: isDraftMode,
    }
  )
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
            </div>

            <div className={styles.titleRow}>
              <h1 className={styles.title}>Blog Posts</h1>
            </div>

            <p className={styles.intro}>
              Technical insights, tutorials, and thoughts on software
              engineering, leadership, and technology.
            </p>
          </header>

          <BlogPostList posts={posts} showFeaturedLead />

          <PaginationControls
            currentPage={1}
            totalPages={totalPages}
            totalPosts={total}
            postsPerPage={blogConfig.postsPerPage}
            basePath="/blog"
          />
        </div>
      </div>
    </div>
  )
}
