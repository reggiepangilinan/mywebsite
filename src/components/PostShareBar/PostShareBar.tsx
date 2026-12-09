'use client'

import {
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
  useSyncExternalStore,
} from 'react'
import { createPortal } from 'react-dom'
import { useFocusTrap } from '@/hooks/useFocusTrap'
import { lockBodyScroll } from '@/lib/scroll-lock'
import styles from './PostShareBar.module.css'

export interface PostShareBarProps {
  title: string
  url: string
  variant?: 'compact' | 'footer'
}

const emptySubscribe = () => () => {}

function LinkIcon() {
  return (
    <svg
      width="15"
      height="15"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71" />
      <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71" />
    </svg>
  )
}

function CheckIcon() {
  return (
    <svg
      width="15"
      height="15"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <polyline points="20 6 9 17 4 12" />
    </svg>
  )
}

function QrIcon() {
  return (
    <svg
      width="15"
      height="15"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <rect x="3" y="3" width="7" height="7" rx="1" />
      <rect x="14" y="3" width="7" height="7" rx="1" />
      <rect x="3" y="14" width="7" height="7" rx="1" />
      <path d="M14 14h3v3h-3z" />
      <path d="M20 14h1v4h-4v-1" />
      <path d="M14 20h7" />
    </svg>
  )
}

function ShareIcon() {
  return (
    <svg
      width="15"
      height="15"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8" />
      <polyline points="16 6 12 2 8 6" />
      <line x1="12" y1="2" x2="12" y2="15" />
    </svg>
  )
}

function DownloadIcon() {
  return (
    <svg
      width="15"
      height="15"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
      <polyline points="7 10 12 15 17 10" />
      <line x1="12" y1="15" x2="12" y2="3" />
    </svg>
  )
}

function CloseIcon() {
  return (
    <svg
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <line x1="18" y1="6" x2="6" y2="18" />
      <line x1="6" y1="6" x2="18" y2="18" />
    </svg>
  )
}

export default function PostShareBar({
  title,
  url,
  variant = 'compact',
}: PostShareBarProps) {
  const [copied, setCopied] = useState(false)
  const [isQrOpen, setIsQrOpen] = useState(false)
  const [qrSvg, setQrSvg] = useState<string>('')
  const [qrPngUrl, setQrPngUrl] = useState<string>('')
  const closeButtonRef = useRef<HTMLButtonElement | null>(null)
  const triggerButtonRef = useRef<HTMLButtonElement | null>(null)
  const qrDialogRef = useRef<HTMLDivElement | null>(null)
  const dialogTitleId = useId()

  useFocusTrap(qrDialogRef, isQrOpen, closeButtonRef)

  // Safely detect Web Share API after hydration without SSR mismatch
  const canNativeShare = useSyncExternalStore(
    emptySubscribe,
    () =>
      typeof navigator !== 'undefined' && typeof navigator.share === 'function',
    () => false
  )

  const handleCopyLink = useCallback(async () => {
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(url)
      } else {
        const textarea = document.createElement('textarea')
        textarea.value = url
        textarea.style.position = 'fixed'
        textarea.style.opacity = '0'
        document.body.appendChild(textarea)
        textarea.select()
        document.execCommand('copy')
        document.body.removeChild(textarea)
      }
      setCopied(true)
      window.setTimeout(() => setCopied(false), 2000)
    } catch {
      setCopied(false)
    }
  }, [url])

  const handleNativeShare = useCallback(async () => {
    try {
      await navigator.share({ title, url })
    } catch {
      // User cancelled share sheet; ignore gracefully
    }
  }, [title, url])

  const handleOpenQr = useCallback(async () => {
    setIsQrOpen(true)
    if (!qrSvg) {
      try {
        const QRCode = (await import('qrcode')).default
        const [svgMarkup, pngDataUrl] = await Promise.all([
          QRCode.toString(url, {
            type: 'svg',
            margin: 2,
            width: 240,
            errorCorrectionLevel: 'M',
            color: {
              dark: '#0a0a0a',
              light: '#ffffff',
            },
          }),
          QRCode.toDataURL(url, {
            margin: 3,
            width: 600,
            errorCorrectionLevel: 'M',
            color: {
              dark: '#0a0a0a',
              light: '#ffffff',
            },
          }),
        ])
        setQrSvg(svgMarkup)
        setQrPngUrl(pngDataUrl)
      } catch {
        setQrSvg('')
      }
    }
  }, [qrSvg, url])

  const handleCloseQr = useCallback(() => {
    setIsQrOpen(false)
    triggerButtonRef.current?.focus({ preventScroll: true })
  }, [])

  // Handle Escape key, background scroll lock, and focus inside QR modal
  useEffect(() => {
    if (!isQrOpen) return

    const unlock = lockBodyScroll()
    closeButtonRef.current?.focus({ preventScroll: true })

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        handleCloseQr()
      }
    }

    document.addEventListener('keydown', onKeyDown)
    return () => {
      unlock()
      document.removeEventListener('keydown', onKeyDown)
    }
  }, [isQrOpen, handleCloseQr])

  const downloadFilename =
    title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '')
      .slice(0, 60) || 'blog-post'

  return (
    <>
      <div
        className={`${styles.shareBar} ${
          variant === 'footer' ? styles.footerVariant : styles.compactVariant
        }`}
        role="group"
        aria-label="Share this article"
      >
        <button
          type="button"
          onClick={handleCopyLink}
          className={`${styles.actionButton} ${copied ? styles.copied : ''}`}
          aria-label={copied ? 'Link copied to clipboard' : 'Copy article link'}
        >
          {copied ? <CheckIcon /> : <LinkIcon />}
          <span>{copied ? 'Copied' : 'Copy link'}</span>
        </button>

        <button
          ref={triggerButtonRef}
          type="button"
          onClick={handleOpenQr}
          className={styles.actionButton}
          aria-label="Share via QR code"
          aria-haspopup="dialog"
          aria-expanded={isQrOpen}
        >
          <QrIcon />
          <span>QR code</span>
        </button>

        {canNativeShare && (
          <button
            type="button"
            onClick={handleNativeShare}
            className={styles.actionButton}
            aria-label="Share using device share sheet"
          >
            <ShareIcon />
            <span>Share</span>
          </button>
        )}

        <span className={styles.srOnly} aria-live="polite">
          {copied ? 'Article link copied to clipboard' : ''}
        </span>
      </div>

      {isQrOpen &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            className={styles.modalBackdrop}
            onClick={handleCloseQr}
            role="presentation"
          >
            <div
              ref={qrDialogRef}
              className={styles.modal}
              role="dialog"
              aria-modal="true"
              aria-labelledby={dialogTitleId}
              onClick={(event) => event.stopPropagation()}
            >
              <div className={styles.modalHeader}>
                <div>
                  <p className={styles.modalEyebrow}>Scan to read</p>
                  <h2 id={dialogTitleId} className={styles.modalTitle}>
                    {title}
                  </h2>
                </div>
                <button
                  ref={closeButtonRef}
                  type="button"
                  onClick={handleCloseQr}
                  className={styles.closeButton}
                  aria-label="Close QR code dialog"
                >
                  <CloseIcon />
                </button>
              </div>

              <div className={styles.qrFrame}>
                {qrSvg ? (
                  <div
                    className={styles.qrSvg}
                    dangerouslySetInnerHTML={{ __html: qrSvg }}
                    aria-label={`QR code for ${title}`}
                  />
                ) : (
                  <div className={styles.qrPlaceholder}>Generating QR…</div>
                )}
              </div>

              <p className={styles.modalUrl} title={url}>
                {url}
              </p>

              <div className={styles.modalActions}>
                <button
                  type="button"
                  onClick={handleCopyLink}
                  className={`${styles.modalPrimaryButton} ${
                    copied ? styles.copied : ''
                  }`}
                >
                  {copied ? <CheckIcon /> : <LinkIcon />}
                  <span>{copied ? 'Link copied' : 'Copy link'}</span>
                </button>

                {qrPngUrl && (
                  <a
                    href={qrPngUrl}
                    download={`${downloadFilename}-qr.png`}
                    className={styles.modalSecondaryButton}
                  >
                    <DownloadIcon />
                    <span>Download PNG</span>
                  </a>
                )}
              </div>
            </div>
          </div>,
          document.body
        )}
    </>
  )
}
