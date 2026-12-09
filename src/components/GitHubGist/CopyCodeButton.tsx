'use client'

import { useState } from 'react'
import styles from './GitHubGist.module.css'

interface CopyCodeButtonProps {
  code: string
}

export default function CopyCodeButton({ code }: CopyCodeButtonProps) {
  const [copied, setCopied] = useState(false)

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch (err) {
      console.error('Failed to copy to clipboard:', err)
    }
  }

  return (
    <button
      type="button"
      onClick={handleCopy}
      className={styles.copyButton}
      title="Copy code to clipboard"
      aria-label={
        copied ? 'Copied code to clipboard' : 'Copy code to clipboard'
      }
    >
      {copied ? (
        <svg
          width="16"
          height="16"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          aria-hidden="true"
        >
          <polyline points="20,6 9,17 4,12" />
        </svg>
      ) : (
        <svg
          width="16"
          height="16"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          aria-hidden="true"
        >
          <rect x="9" y="9" width="13" height="13" rx="2" ry="2" />
          <path d="M5,15H4a2,2 0,0 1,-2-2V4A2,2 0,0 1,4,2H15a2,2 0,0 1,2,2V5" />
        </svg>
      )}
      <span className={styles.copyText}>{copied ? 'Copied!' : 'Copy'}</span>
    </button>
  )
}
