import Link from 'next/link'
import { cookies, draftMode } from 'next/headers'
import { notFound } from 'next/navigation'
import { Metadata } from 'next'
import { SITE_CONFIG } from '@/config/site'
import {
  type BlogPostFields,
  getBlogPost,
  getBlogPostForISR,
  getRelatedBlogPosts,
} from '@/lib/contentful'
import { optimizeContentfulImage } from '@/lib/contentful-image-optimizer'
import { resolveRichTextAssets } from '@/lib/rich-text-asset-resolver'
import { generateBlogPostJsonLd, generatePageMetadata } from '@/lib/seo'
import { estimateReadingTime } from '@/lib/reading-time'
import { DRAFT_SLUG_COOKIE, serializeJsonLd } from '@/lib/security'
import { joinUrl } from '@/lib/url-utils'
import { getTagTone } from '@/lib/tag-colors'
import BuyMeACoffee from '@/components/BuyMeACoffee'
import DraftPreviewBanner from '@/components/DraftPreviewBanner'
import RelatedPosts from '@/components/RelatedPosts'
import RichTextRenderer from '@/components/RichTextRenderer'
import PostShareBar from '@/components/PostShareBar'
import TableOfContents from '@/components/TableOfContents'
import { extractHeadingsFromRichText } from '@/lib/toc'
import { blogConfig } from '@/config/blog'
import { logAppEvent } from '@/lib/app-logger'
import { ISR_CONFIG } from '@/config/isr'
import BlogPostImage from './BlogPostImage'
import styles from './blog-post.module.css'

// Enable ISR with configurable revalidation
// NOTE: This value must match ISR_CONFIG.BLOG_POST_REVALIDATE (currently 86400)
export const revalidate = 86400 // 24 hours - update ISR_CONFIG.BLOG_POST_REVALIDATE when changing

// Allow new blog posts to be generated dynamically
export const dynamicParams = true

interface BlogPostPageProps {
  params: Promise<{
    slug: string
  }>
}

interface FeaturedImageAsset {
  fields?: {
    title?: string
    description?: string
    file?: {
      url?: string
      details?: {
        image?: {
          width?: number
          height?: number
        }
      }
    }
  }
}

/**
 * Only reads cookies() when Draft Mode is already active so normal ISR
 * rendering stays completely static/cacheable.
 */
async function isDraftAuthorizedForSlug(slug: string): Promise<boolean> {
  const { isEnabled } = await draftMode()
  if (!isEnabled) return false

  const cookieStore = await cookies()
  const scopedSlug = cookieStore.get(DRAFT_SLUG_COOKIE)?.value
  return !scopedSlug || scopedSlug === slug
}

function getOgImageUrl(featuredImage?: FeaturedImageAsset): string {
  if (!featuredImage?.fields?.file?.url) return SITE_CONFIG.images.ogDefault
  const rawUrl = featuredImage.fields.file.url
  const absoluteUrl = rawUrl.startsWith('//') ? `https:${rawUrl}` : rawUrl
  if (absoluteUrl.includes('ctfassets.net')) {
    return optimizeContentfulImage(absoluteUrl, {
      width: 1200,
      height: 630,
      fit: 'fill',
      focus: 'center',
      format: 'jpg',
      quality: 85,
    })
  }
  return absoluteUrl
}

export async function generateMetadata({
  params,
}: BlogPostPageProps): Promise<Metadata> {
  const { slug } = await params
  const isDraftMode = await isDraftAuthorizedForSlug(slug)
  const post = await getBlogPost(slug, { preview: isDraftMode })

  if (!post) {
    return generatePageMetadata({
      title: 'Post Not Found',
      description: 'The requested blog post could not be found.',
      url: `/blog/${slug}`,
    })
  }

  const fields = post.fields as unknown as BlogPostFields
  const { title, subtitle, excerpt, featuredImage, publishDate, tags, author } =
    fields
  const typedImage = featuredImage as unknown as FeaturedImageAsset | undefined

  const description = excerpt || subtitle || SITE_CONFIG.blog.description
  const imageUrl = getOgImageUrl(typedImage)

  const metadata = generatePageMetadata({
    title,
    description,
    keywords: tags || [],
    author: author || SITE_CONFIG.author,
    publishDate,
    image: imageUrl,
    url: `/blog/${slug}`,
    type: 'article',
  })

  if (isDraftMode) {
    return {
      ...metadata,
      robots: {
        index: false,
        follow: false,
      },
    }
  }

  return metadata
}

export default async function BlogPostPage({ params }: BlogPostPageProps) {
  const { slug } = await params
  const isDraftMode = await isDraftAuthorizedForSlug(slug)

  // Validate revalidate matches config
  ISR_CONFIG.validatePageRevalidate('blog-post', revalidate)

  await logAppEvent(
    'Page',
    `Individual blog post render started - slug: ${slug}, preview: ${isDraftMode}`
  )

  // Deduplicated via React cache() with generateMetadata()
  const post = await getBlogPostForISR(slug, { preview: isDraftMode })

  if (!post) {
    await logAppEvent(
      'Page',
      `Blog post not found, returning 404 - slug: ${slug}, preview: ${isDraftMode}`
    )
    notFound()
  }

  await logAppEvent(
    'Page',
    `Individual blog post render completed - slug: ${slug}, title: ${post.fields.title}, preview: ${isDraftMode}`
  )

  const fields = post.fields as unknown as BlogPostFields

  const {
    title,
    subtitle,
    excerpt,
    content,
    featuredImage,
    publishDate,
    tags,
    author,
  } = fields
  const typedImage = featuredImage as unknown as FeaturedImageAsset | undefined

  // Resolve rich text assets and fetch related posts in parallel
  const [resolvedContent, relatedPosts] = await Promise.all([
    typeof content === 'string'
      ? Promise.resolve(content)
      : resolveRichTextAssets(content, { preview: isDraftMode }),
    getRelatedBlogPosts(slug, Array.isArray(tags) ? tags : [], 3, {
      preview: isDraftMode,
    }),
  ])

  const readingTime = estimateReadingTime(resolvedContent)
  const tocHeadings = extractHeadingsFromRichText(resolvedContent)
  const canonicalUrl = joinUrl(SITE_CONFIG.url, `/blog/${slug}`)

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString(
      'en-US',
      blogConfig.listDateFormat
    )
  }

  const getImageUrl = () => {
    if (!typedImage?.fields?.file?.url) return null
    const url = typedImage.fields.file.url
    return url.startsWith('//') ? `https:${url}` : url
  }

  const getImageDimensions = () => {
    const file = typedImage?.fields?.file
    return {
      width: file?.details?.image?.width || 1200,
      height: file?.details?.image?.height || 600,
    }
  }

  const imageUrl = getImageUrl()
  const hasFeaturedImage = !!imageUrl
  const imageAlt =
    typedImage?.fields?.title || typedImage?.fields?.description || title
  const imageCaption = typedImage?.fields?.description
  const { width, height } = getImageDimensions()

  const jsonLd = generateBlogPostJsonLd({
    title,
    description: subtitle ? `${subtitle} - ${excerpt}` : excerpt || title,
    author: author || SITE_CONFIG.author,
    publishDate,
    modifiedDate: post.sys?.updatedAt || publishDate,
    url: `/blog/${slug}`,
    image: getOgImageUrl(typedImage),
    tags: Array.isArray(tags) ? tags : [],
  })

  return (
    <div className={styles.main}>
      {isDraftMode && <DraftPreviewBanner currentPath={`/blog/${slug}`} />}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(jsonLd) }}
      />
      <div className="container">
        <div className={styles.blogPostLayout}>
          <article className={styles.blogPostSection}>
            <nav className={styles.breadcrumb} aria-label="Blog navigation">
              <Link href="/blog" className={styles.backLink}>
                <span className={styles.backArrow} aria-hidden="true">
                  ←
                </span>
                <span>Back to Blog</span>
              </Link>
            </nav>

            <header className={styles.header}>
              <h1 className={styles.title}>{title}</h1>

              {subtitle && <p className={styles.subtitle}>{subtitle}</p>}

              <div className={styles.metaBar}>
                <div className={styles.meta}>
                  <time dateTime={publishDate} className={styles.date}>
                    {formatDate(publishDate)}
                  </time>
                  {author && (
                    <>
                      <span className={styles.metaDot} aria-hidden="true">
                        ·
                      </span>
                      <span className={styles.author}>{author}</span>
                    </>
                  )}
                  <span className={styles.metaDot} aria-hidden="true">
                    ·
                  </span>
                  <span className={styles.readingTime}>{readingTime}</span>
                </div>

                <PostShareBar
                  title={title}
                  url={canonicalUrl}
                  variant="compact"
                />
              </div>
            </header>

            {hasFeaturedImage && (
              <BlogPostImage
                src={imageUrl}
                alt={imageAlt}
                width={width}
                height={height}
                caption={imageCaption}
              />
            )}

            <div id="blog-post-content" className={styles.content}>
              {typeof resolvedContent === 'string' ? (
                <div dangerouslySetInnerHTML={{ __html: resolvedContent }} />
              ) : (
                <RichTextRenderer content={resolvedContent} />
              )}
            </div>

            <BuyMeACoffee />

            <RelatedPosts posts={relatedPosts} />

            <footer className={styles.articleFooter}>
              {tags && tags.length > 0 && (
                <div className={styles.footerTags}>
                  <span className={styles.footerTagsLabel}>Topics</span>
                  <div className={styles.tags} aria-label="Post tags">
                    {tags.map((tag: string) => (
                      <Link
                        key={tag}
                        href={`/blog?tag=${encodeURIComponent(tag)}`}
                        data-tag-tone={getTagTone(tag)}
                        className={styles.tag}
                      >
                        {tag}
                      </Link>
                    ))}
                  </div>
                </div>
              )}

              <div className={styles.footerShareRow}>
                <div className={styles.footerPrompt}>
                  <p className={styles.footerHeading}>Share this article</p>
                  <p className={styles.footerSubtext}>
                    Found this helpful? Copy the link or scan the QR code to
                    share it.
                  </p>
                </div>
                <PostShareBar
                  title={title}
                  url={canonicalUrl}
                  variant="footer"
                />
              </div>

              <div className={styles.footerNav}>
                <Link href="/blog" className={styles.backLink}>
                  <span className={styles.backArrow} aria-hidden="true">
                    ←
                  </span>
                  <span>All blog posts</span>
                </Link>
              </div>
            </footer>
          </article>

          <TableOfContents
            initialHeadings={tocHeadings}
            contentContainerId="blog-post-content"
          />
        </div>
      </div>
    </div>
  )
}
