import Link from 'next/link'
import styles from './status-page.module.css'

export default function NotFound() {
  return (
    <section className={styles.page} aria-labelledby="not-found-title">
      <div className="container">
        <div className={styles.inner}>
          <p className={styles.eyebrow}>404 / Not Found</p>
          <h1 id="not-found-title" className={styles.title}>
            That page isn&apos;t here.
          </h1>
          <p className={styles.description}>
            I couldn&apos;t find the page you&apos;re looking for — it may have
            moved, been renamed, or never existed.
          </p>
          <div className={styles.actions}>
            <Link href="/" className={styles.primaryAction}>
              Back to Home
            </Link>
            <Link href="/blog" className={styles.secondaryAction}>
              Browse Blog
            </Link>
          </div>
        </div>
      </div>
    </section>
  )
}
