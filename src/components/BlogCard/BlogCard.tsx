import Link from 'next/link'
import Image from 'next/image'
import { optimizeContentfulImage } from '@/lib/contentful-image-optimizer'
import type { BlogPost, BlogPostFields } from '@/lib/contentful'
import { blogConfig } from '@/config/blog'
import styles from './BlogCard.module.css'

interface BlogCardProps {
  post: BlogPost
}

interface FeaturedAssetFields {
  title?: string
  file?: {
    url?: string
  }
}

export default function BlogCard({ post }: BlogCardProps) {
  const fields = post.fields as unknown as BlogPostFields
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

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    })
  }

  const truncateText = (text: string, maxLength: number) => {
    if (text.length <= maxLength) return text
    return text.slice(0, maxLength).trim() + '...'
  }

  const imageFields = featuredImage?.fields as FeaturedAssetFields | undefined

  const getOptimizedImageUrl = () => {
    const rawUrl = imageFields?.file?.url
    if (!rawUrl) return null
    const baseUrl = rawUrl.startsWith('//') ? `https:${rawUrl}` : rawUrl
    return optimizeContentfulImage(baseUrl, {
      width: 640,
      quality: 85,
      format: 'webp',
    })
  }

  const imageUrl = getOptimizedImageUrl()
  const imageAlt = imageFields?.title || title

  return (
    <article className={styles.card}>
      <Link href={`/blog/${slug}`} className={styles.cardLink}>
        {imageUrl && (
          <div className={styles.imageContainer}>
            <Image
              src={imageUrl}
              alt={imageAlt}
              fill
              sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
              className={styles.image}
              unoptimized
            />
          </div>
        )}

        <div className={styles.content}>
          <div className={styles.meta}>
            <time dateTime={publishDate} className={styles.date}>
              {formatDate(publishDate)}
            </time>
            {author && <span className={styles.author}>by {author}</span>}
          </div>

          <h2 className={styles.title}>{title}</h2>

          {subtitle && <p className={styles.subtitle}>{subtitle}</p>}

          <p className={styles.excerpt}>
            {truncateText(excerpt, blogConfig.excerptMaxLength)}
          </p>

          {Array.isArray(tags) && tags.length > 0 && (
            <div className={styles.tags}>
              {tags.map((tag: string) => (
                <span key={tag} className={styles.tag}>
                  {tag}
                </span>
              ))}
            </div>
          )}

          <div className={styles.readMore}>Read more →</div>
        </div>
      </Link>
    </article>
  )
}
