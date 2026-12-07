import Link from 'next/link'
import BlogListImage from '@/components/BlogListImage'
import { BlogPost } from '@/lib/contentful'
import { blogConfig } from '@/config/blog'
import { joinUrl } from '@/lib/url-utils'
import { getTagTone } from '@/lib/tag-colors'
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
  activeTag?: string
  onTagClick?: (tag: string) => void
  matchReasons?: Record<string, string>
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
): { url: string | null; alt: string; isSquare: boolean } {
  const image = featuredImage as {
    fields?: {
      file?: {
        url?: string
        details?: { image?: { width?: number; height?: number } }
      }
      title?: string
    }
  }
  const rawUrl = image?.fields?.file?.url
  const dims = image?.fields?.file?.details?.image
  const isSquare = Boolean(
    dims?.width && dims?.height && dims.width / dims.height <= 1.25
  )
  return {
    url: rawUrl
      ? rawUrl.startsWith('http')
        ? rawUrl
        : `https:${rawUrl}`
      : null,
    alt: image?.fields?.title || fallbackAlt,
    isSquare,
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
  activeTag,
  onTagClick,
  matchReasons,
}: BlogPostListProps) {
  if (posts.length === 0) {
    return (
      <div className={styles.emptyState}>
        <h2 className={styles.emptyTitle}>{emptyState.title}</h2>
        <p className={styles.emptyDescription}>{emptyState.description}</p>
        {emptyState.showBackToFirst && (
          <Link href="/blog" className={styles.backToFirst}>
            <span aria-hidden="true">←</span> Back to first page
          </Link>
        )}
      </div>
    )
  }

  const normalizedActiveTag = activeTag?.toLowerCase()

  const renderTags = (tags?: string[]) => {
    if (!tags || tags.length === 0) return null
    return (
      <div className={styles.tags} aria-label="Post tags">
        {tags.map((tag: string) => {
          const isTagActive = normalizedActiveTag === tag.toLowerCase()
          const tagClass = `${styles.tag} ${styles.tagInteractive} ${
            isTagActive ? styles.tagActive : ''
          }`

          const tagTone = getTagTone(tag)

          if (onTagClick) {
            return (
              <button
                key={tag}
                type="button"
                data-tag-tone={tagTone}
                className={tagClass}
                onClick={() => onTagClick(tag)}
                aria-pressed={isTagActive}
                aria-label={
                  isTagActive
                    ? `Clear topic filter ${tag}`
                    : `Filter posts by ${tag}`
                }
              >
                {tag}
              </button>
            )
          }

          return (
            <Link
              key={tag}
              href={`/blog?tag=${encodeURIComponent(tag)}`}
              data-tag-tone={tagTone}
              className={tagClass}
            >
              {tag}
            </Link>
          )
        })}
      </div>
    )
  }

  const renderMatchReason = (slug: string) => {
    const reason = matchReasons?.[slug]
    if (!reason) return null
    return (
      <div
        className={styles.matchReason}
        role="note"
        aria-label="Why this article matches"
      >
        <span className={styles.matchReasonLabel}>
          <span aria-hidden="true">✦</span> Why this matches
        </span>
        <p className={styles.matchReasonText}>{reason}</p>
      </div>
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
    const {
      url: imageUrl,
      alt: imageAlt,
      isSquare,
    } = getImageDetails(featuredImage, title)

    return (
      <article
        key={post.sys.id}
        className={`${styles.featuredPost} ${
          imageUrl ? styles.featuredPostWithImage : ''
        }`}
      >
        {imageUrl && (
          <div
            className={`${styles.featuredMedia} ${
              isSquare ? styles.featuredMediaSquare : ''
            }`}
          >
            <BlogListImage
              src={imageUrl}
              alt={imageAlt}
              href={postHref}
              linkClassName={styles.mediaLink}
              className={styles.mediaImage}
              width={isSquare ? 800 : 960}
              height={isSquare ? 800 : 540}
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
            {subtitle && <p className={styles.featuredSubtitle}>{subtitle}</p>}
          </div>

          {excerpt && (
            <p className={styles.featuredExcerpt}>
              {truncateText(excerpt, blogConfig.excerptMaxLength)}
            </p>
          )}

          {renderMatchReason(slug)}

          <div className={styles.featuredFooter}>
            {renderTags(tags)}

            <Link href={postHref} className={styles.readMore}>
              <span>Read article</span>
              <span className={styles.arrow} aria-hidden="true">
                →
              </span>
            </Link>
          </div>
        </div>
      </article>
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
          {listPosts.map((post) => {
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
            const {
              url: imageUrl,
              alt: imageAlt,
              isSquare,
            } = getImageDetails(featuredImage, title)

            return (
              <article
                key={post.sys.id}
                className={`${styles.postRow} ${
                  imageUrl ? styles.postRowWithImage : ''
                }`}
              >
                {imageUrl && (
                  <div
                    className={`${styles.rowMedia} ${
                      isSquare ? styles.rowMediaSquare : ''
                    }`}
                  >
                    <BlogListImage
                      src={imageUrl}
                      alt={imageAlt}
                      href={postHref}
                      linkClassName={styles.mediaLink}
                      className={styles.mediaImage}
                      width={640}
                      height={isSquare ? 480 : 360}
                      sizes="(max-width: 768px) 100vw, 320px"
                    />
                  </div>
                )}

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

                  {renderMatchReason(slug)}

                  <div className={styles.rowFooter}>
                    {renderTags(tags)}

                    <Link href={postHref} className={styles.readMore}>
                      <span>Read article</span>
                      <span className={styles.arrow} aria-hidden="true">
                        →
                      </span>
                    </Link>
                  </div>
                </div>
              </article>
            )
          })}
        </div>
      )}
    </div>
  )
}
