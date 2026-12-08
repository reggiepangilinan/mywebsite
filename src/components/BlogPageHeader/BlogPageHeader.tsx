import styles from './BlogPageHeader.module.css'

export interface BlogPageHeaderProps {
  total: number
  pageNumber?: number
}

export default function BlogPageHeader({
  total,
  pageNumber,
}: BlogPageHeaderProps) {
  return (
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
        {pageNumber && pageNumber > 1 && (
          <span className={styles.pageIndicator}>Page {pageNumber}</span>
        )}
      </div>

      <p className={styles.intro}>
        Technical insights, tutorials, and thoughts on software engineering,
        leadership, and technology.
      </p>
    </header>
  )
}
