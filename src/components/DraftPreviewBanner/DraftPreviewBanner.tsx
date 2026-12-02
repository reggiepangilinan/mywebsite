import styles from './DraftPreviewBanner.module.css'

export interface DraftPreviewBannerProps {
  currentPath: string
}

export default function DraftPreviewBanner({
  currentPath,
}: DraftPreviewBannerProps) {
  const exitHref = `/api/disable-draft?redirect=${encodeURIComponent(currentPath)}`

  return (
    <div
      className={styles.banner}
      role="status"
      aria-live="polite"
      aria-label="Draft preview mode active"
    >
      <div className={styles.inner}>
        <div className={styles.message}>
          <span className={styles.badge}>Draft Preview</span>
          <span className={styles.text}>
            Viewing unpublished Contentful draft content.
          </span>
        </div>
        <a href={exitHref} className={styles.exitLink}>
          Exit Preview
        </a>
      </div>
    </div>
  )
}
