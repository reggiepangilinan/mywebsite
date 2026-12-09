'use client'

import { useEffect } from 'react'
import Link from 'next/link'
import styles from './status-page.module.css'

interface ErrorPageProps {
  error: Error & { digest?: string }
  reset: () => void
}

export default function GlobalError({ error, reset }: ErrorPageProps) {
  useEffect(() => {
    console.error('Route error:', error)
  }, [error])

  return (
    <section
      className={styles.page}
      role="alert"
      aria-labelledby="route-error-title"
    >
      <div className="container">
        <div className={styles.inner}>
          <p className={styles.eyebrow}>500 / Unexpected Error</p>
          <h1 id="route-error-title" className={styles.title}>
            Something broke on my end.
          </h1>
          <p className={styles.description}>
            Sorry about that — this page ran into an unexpected error. Try
            reloading it, or head back to the home page.
          </p>
          <div className={styles.actions}>
            <button
              type="button"
              onClick={reset}
              className={styles.primaryAction}
            >
              Try Again
            </button>
            <Link href="/" className={styles.secondaryAction}>
              Back to Home
            </Link>
          </div>
        </div>
      </div>
    </section>
  )
}
