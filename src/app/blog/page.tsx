import { Suspense } from 'react'
import { draftMode } from 'next/headers'
import { BlogPost, BlogPostFields, getBlogPosts } from '@/lib/contentful'
import BlogPostList from '@/components/BlogPostList'
import BlogSearch from '@/components/BlogSearch'
import DraftPreviewBanner from '@/components/DraftPreviewBanner'
import PaginationControls from '@/components/PaginationControls'
import { blogConfig } from '@/config/blog'
import styles from './blog.module.css'

// Make blog list dynamic to show new posts immediately
// Individual blog posts still use ISR for performance
export const dynamic = 'force-dynamic'

/**
 * Strip heavy RichText body content before serializing posts into the client search bundle.
 */
function serializePostForList(post: BlogPost): BlogPost {
  const fields = post.fields as unknown as BlogPostFields & {
    featuredImage?: {
      fields?: { file?: { url?: string }; title?: string }
    }
  }

  return {
    sys: { id: post.sys.id },
    fields: {
      title: fields.title,
      subtitle: fields.subtitle,
      slug: fields.slug,
      excerpt: fields.excerpt,
      publishDate: fields.publishDate,
      tags: Array.isArray(fields.tags) ? fields.tags : [],
      author: fields.author,
      featuredImage: fields.featuredImage?.fields?.file?.url
        ? {
            fields: {
              file: { url: fields.featuredImage.fields.file.url },
              title: fields.featuredImage.fields.title,
            },
          }
        : undefined,
    },
  } as unknown as BlogPost
}

export default async function BlogPage() {
  const { isEnabled: isDraftMode } = await draftMode()
  const { items: rawPosts, total } = await getBlogPosts(
    blogConfig.search.maxCatalogPosts,
    0,
    {
      preview: isDraftMode,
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
