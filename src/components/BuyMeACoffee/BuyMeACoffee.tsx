import { SITE_CONFIG } from '@/config/site'
import styles from './BuyMeACoffee.module.css'

export default function BuyMeACoffee() {
  return (
    <aside className={styles.section} aria-labelledby="buy-me-a-coffee-heading">
      <div className={styles.copy}>
        <span className={styles.eyebrow}>Support My Writing</span>
        <h2 id="buy-me-a-coffee-heading" className={styles.heading}>
          Enjoyed this post? Buy me a coffee
        </h2>
        <p className={styles.description}>
          If this article saved you time or sparked a useful idea, you can
          support my writing on Ko-fi.
        </p>
      </div>

      <a
        href={SITE_CONFIG.social.kofi}
        target="_blank"
        rel="noopener noreferrer"
        className={styles.button}
      >
        <svg
          className={styles.icon}
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth={1.9}
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="M17 8h1a4 4 0 1 1 0 8h-1" />
          <path d="M3 8h14v9a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4Z" />
          <line x1="6" y1="2" x2="6" y2="4" />
          <line x1="10" y1="2" x2="10" y2="4" />
          <line x1="14" y1="2" x2="14" y2="4" />
        </svg>
        <span>Buy me a coffee</span>
        <span className={styles.arrow} aria-hidden="true">
          ↗
        </span>
      </a>
    </aside>
  )
}
