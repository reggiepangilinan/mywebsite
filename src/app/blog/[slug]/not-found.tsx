import Link from 'next/link'
import styles from '@/app/status-page.module.css'

export default function BlogPostNotFound() {
  return (
    <section className={styles.page} aria-labelledby="blog-not-found-title">
      <div className="container">
        <div className={styles.inner}>
          <p className={styles.eyebrow}>404 / Article Not Found</p>
          <h1 id="blog-not-found-title" className={styles.title}>
            I couldn&apos;t find that article.
          </h1>
          <p className={styles.description}>
            This post may have been unpublished, moved to a new slug, or the
            link might have a typo.
          </p>
          <div className={styles.actions}>
            <Link href="/blog" className={styles.primaryAction}>
              All Articles
            </Link>
            <Link href="/" className={styles.secondaryAction}>
              Back to Home
            </Link>
          </div>
        </div>
      </div>
    </section>
  )
}
