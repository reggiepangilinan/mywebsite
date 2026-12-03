import Link from 'next/link'
import { BlogPost, BlogPostFields } from '@/lib/contentful'
import { blogConfig } from '@/config/blog'
import styles from './RelatedPosts.module.css'

export interface RelatedPostsProps {
  posts: BlogPost[]
}

export default function RelatedPosts({ posts }: RelatedPostsProps) {
  if (!posts || posts.length === 0) {
    return null
  }

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString(
      'en-US',
      blogConfig.listDateFormat
    )
  }

  return (
    <section className={styles.section} aria-labelledby="related-posts-heading">
      <div className={styles.header}>
        <span className={styles.eyebrow}>Keep Reading</span>
        <h2 id="related-posts-heading" className={styles.heading}>
          Related Posts
        </h2>
      </div>

      <div className={styles.grid}>
        {posts.map((post) => {
          const { title, slug, excerpt, publishDate, tags } =
            post.fields as unknown as BlogPostFields
          const postTags = Array.isArray(tags) ? tags.slice(0, 2) : []

          return (
            <Link key={slug} href={`/blog/${slug}`} className={styles.card}>
              <time dateTime={publishDate} className={styles.date}>
                {formatDate(publishDate)}
              </time>
              <h3 className={styles.cardTitle}>{title}</h3>
              {excerpt && <p className={styles.excerpt}>{excerpt}</p>}
              {postTags.length > 0 && (
                <div className={styles.tags}>
                  {postTags.map((tag) => (
                    <span key={tag} className={styles.tag}>
                      {tag}
                    </span>
                  ))}
                </div>
              )}
            </Link>
          )
        })}
      </div>
    </section>
  )
}
