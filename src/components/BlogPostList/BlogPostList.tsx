import Link from 'next/link'
import AnimatedSection from '@/components/AnimatedSection'
import BlogListImage from '@/components/BlogListImage'
import { BlogPost } from '@/lib/contentful'
import { blogConfig } from '@/config/blog'
import { joinUrl } from '@/lib/url-utils'
import styles from './BlogPostList.module.css'

interface BlogPostFieldsShape {
  title: string
  subtitle?: string
  slug: string
  excerpt: string
  featuredImage?: unknown
  publishDate: string
  tags?: string[]
  author?: string
}

interface EmptyStateConfig {
  title: string
  description: string
  showBackToFirst?: boolean
}

export interface BlogPostListProps {
  posts: BlogPost[]
  showFeaturedLead?: boolean
  emptyState?: EmptyStateConfig
}

const DEFAULT_EMPTY_STATE: EmptyStateConfig = {
  title: 'Coming Soon',
  description:
    'Blog posts are being prepared. Check back soon for technical insights and tutorials!',
  showBackToFirst: false,
}

function formatListDate(dateString: string): string {
  return new Date(dateString).toLocaleDateString(
    'en-US',
    blogConfig.listDateFormat
  )
}

function getImageDetails(
  featuredImage: unknown,
  fallbackAlt: string
): { url: string | null; alt: string } {
  const image = featuredImage as {
    fields?: { file?: { url?: string }; title?: string }
  }
  const rawUrl = image?.fields?.file?.url
  return {
    url: rawUrl ? `https:${rawUrl}` : null,
    alt: image?.fields?.title || fallbackAlt,
  }
}

function truncateText(text: string, maxLength: number): string {
  if (!text || text.length <= maxLength) return text
  return text.slice(0, maxLength).trim() + '...'
}

export default function BlogPostList({
  posts,
  showFeaturedLead = false,
  emptyState = DEFAULT_EMPTY_STATE,
}: BlogPostListProps) {
  if (posts.length === 0) {
    return (
      <AnimatedSection delay={150}>
        <div className={styles.emptyState}>
          <h2 className={styles.emptyTitle}>{emptyState.title}</h2>
          <p className={styles.emptyDescription}>{emptyState.description}</p>
          {emptyState.showBackToFirst && (
            <Link href="/blog" className={styles.backToFirst}>
              <span aria-hidden="true">←</span> Back to first page
            </Link>
          )}
        </div>
      </AnimatedSection>
    )
  }

  const featuredPost = showFeaturedLead ? posts[0] : null
  const listPosts = showFeaturedLead ? posts.slice(1) : posts

  const renderFeaturedPost = (post: BlogPost) => {
    const fields = post.fields as unknown as BlogPostFieldsShape
    const {
      title,
      subtitle,
      slug,
      excerpt,
      featuredImage,
      publishDate,
      tags,
      author,
    } = fields
    const postHref = joinUrl('/blog', slug)
    const { url: imageUrl, alt: imageAlt } = getImageDetails(
      featuredImage,
      title
    )

    return (
      <AnimatedSection key={post.sys.id} delay={100}>
        <article
          className={`${styles.featuredPost} ${
            imageUrl ? styles.featuredPostWithImage : ''
          }`}
        >
          {imageUrl && (
            <div className={styles.featuredMedia}>
              <BlogListImage
                src={imageUrl}
                alt={imageAlt}
                href={postHref}
                linkClassName={styles.mediaLink}
                className={styles.mediaImage}
                width={960}
                height={600}
                sizes="(max-width: 860px) 100vw, 560px"
                priority
              />
            </div>
          )}

          <div className={styles.featuredBody}>
            <div className={styles.metaRow}>
              <span className={styles.latestBadge}>Latest</span>
              <time dateTime={publishDate} className={styles.date}>
                {formatListDate(publishDate)}
              </time>
              {author && (
                <>
                  <span className={styles.metaDot} aria-hidden="true">
                    ·
                  </span>
                  <span className={styles.author}>{author}</span>
                </>
              )}
            </div>

            <div className={styles.headingGroup}>
              <Link href={postHref} className={styles.titleLink}>
                <h2 className={styles.featuredTitle}>{title}</h2>
              </Link>
              {subtitle && (
                <p className={styles.featuredSubtitle}>{subtitle}</p>
              )}
            </div>

            {excerpt && (
              <p className={styles.featuredExcerpt}>
                {truncateText(excerpt, blogConfig.excerptMaxLength)}
              </p>
            )}

            <div className={styles.featuredFooter}>
              {tags && tags.length > 0 && (
                <div className={styles.tags} aria-label="Post tags">
                  {tags.map((tag: string) => (
                    <span key={tag} className={styles.tag}>
                      {tag}
                    </span>
                  ))}
                </div>
              )}

              <Link href={postHref} className={styles.readMore}>
                <span>Read article</span>
                <span className={styles.arrow} aria-hidden="true">
                  →
                </span>
              </Link>
            </div>
          </div>
        </article>
      </AnimatedSection>
    )
  }

  return (
    <div className={styles.feed}>
      {featuredPost && renderFeaturedPost(featuredPost)}

      {listPosts.length > 0 && (
        <div
          className={`${styles.rowsList} ${
            featuredPost ? styles.rowsListAfterFeatured : ''
          }`}
        >
          {listPosts.map((post, index) => {
            const fields = post.fields as unknown as BlogPostFieldsShape
            const {
              title,
              subtitle,
              slug,
              excerpt,
              featuredImage,
              publishDate,
              tags,
              author,
            } = fields
            const postHref = joinUrl('/blog', slug)
            const { url: imageUrl, alt: imageAlt } = getImageDetails(
              featuredImage,
              title
            )
            const animationDelay = Math.min(150 + index * 60, 450)

            return (
              <AnimatedSection key={post.sys.id} delay={animationDelay}>
                <article
                  className={`${styles.postRow} ${
                    imageUrl ? styles.postRowWithImage : ''
                  }`}
                >
                  <div className={styles.rowBody}>
                    <div className={styles.metaRow}>
                      <time dateTime={publishDate} className={styles.date}>
                        {formatListDate(publishDate)}
                      </time>
                      {author && (
                        <>
                          <span className={styles.metaDot} aria-hidden="true">
                            ·
                          </span>
                          <span className={styles.author}>{author}</span>
                        </>
                      )}
                    </div>

                    <div className={styles.headingGroup}>
                      <Link href={postHref} className={styles.titleLink}>
                        <h2 className={styles.postTitle}>{title}</h2>
                      </Link>
                      {subtitle && (
                        <p className={styles.postSubtitle}>{subtitle}</p>
                      )}
                    </div>

                    {excerpt && (
                      <p className={styles.postExcerpt}>
                        {truncateText(excerpt, blogConfig.excerptMaxLength)}
                      </p>
                    )}

                    <div className={styles.rowFooter}>
                      {tags && tags.length > 0 && (
                        <div className={styles.tags} aria-label="Post tags">
                          {tags.map((tag: string) => (
                            <span key={tag} className={styles.tag}>
                              {tag}
                            </span>
                          ))}
                        </div>
                      )}

                      <Link href={postHref} className={styles.readMore}>
                        <span>Read article</span>
                        <span className={styles.arrow} aria-hidden="true">
                          →
                        </span>
                      </Link>
                    </div>
                  </div>

                  {imageUrl && (
                    <div className={styles.rowMedia}>
                      <BlogListImage
                        src={imageUrl}
                        alt={imageAlt}
                        href={postHref}
                        linkClassName={styles.mediaLink}
                        className={styles.mediaImage}
                        width={520}
                        height={325}
                        sizes="(max-width: 768px) 100vw, 260px"
                      />
                    </div>
                  )}
                </article>
              </AnimatedSection>
            )
          })}
        </div>
      )}
    </div>
  )
}
