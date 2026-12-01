import styles from './blog-loading.module.css'

export default function BlogListLoading() {
  return (
    <div
      className={styles.page}
      aria-busy="true"
      aria-label="Loading blog posts"
    >
      <div className="container">
        <div className={styles.content}>
          {/* Masthead skeleton */}
          <div className={styles.header}>
            <div className={`${styles.shimmer} ${styles.eyebrow}`} />
            <div className={`${styles.shimmer} ${styles.title}`} />
            <div className={`${styles.shimmer} ${styles.intro}`} />
          </div>

          {/* Featured lead card skeleton */}
          <div className={styles.featuredCard}>
            <div className={`${styles.shimmer} ${styles.featuredMedia}`} />
            <div className={styles.featuredBody}>
              <div className={`${styles.shimmer} ${styles.meta}`} />
              <div className={`${styles.shimmer} ${styles.featuredTitle}`} />
              <div className={`${styles.shimmer} ${styles.line}`} />
              <div className={`${styles.shimmer} ${styles.lineShort}`} />
            </div>
          </div>

          {/* Editorial row skeletons */}
          <div className={styles.rows}>
            {[0, 1, 2].map((i) => (
              <div key={i} className={styles.row}>
                <div className={styles.rowBody}>
                  <div className={`${styles.shimmer} ${styles.meta}`} />
                  <div className={`${styles.shimmer} ${styles.rowTitle}`} />
                  <div className={`${styles.shimmer} ${styles.line}`} />
                  <div className={`${styles.shimmer} ${styles.lineShort}`} />
                </div>
                <div className={`${styles.shimmer} ${styles.rowMedia}`} />
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
