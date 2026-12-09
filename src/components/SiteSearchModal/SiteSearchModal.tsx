'use client'

import {
  FormEvent,
  KeyboardEvent as ReactKeyboardEvent,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react'
import { createPortal } from 'react-dom'
import Link from 'next/link'
import { blogConfig, pickRandomPrompts } from '@/config/blog'
import {
  SITE_SEARCH_PAGES,
  SITE_SEARCH_STARTER_PROMPTS,
  SiteSearchPage,
} from '@/config/profile-knowledge'
import { useFocusTrap } from '@/hooks/useFocusTrap'
import type { BlogPost, BlogPostFields } from '@/lib/contentful'
import { buildSearchableCatalog } from '@/lib/blog-search-local'
import { runLocalSiteSearch, SiteSearchResponse } from '@/lib/site-search-local'
import { joinUrl } from '@/lib/url-utils'
import { lockBodyScroll } from '@/lib/scroll-lock'
import styles from './SiteSearchModal.module.css'

export const OPEN_SITE_SEARCH_EVENT = 'open-site-search'

/**
 * Triggers the global SiteSearchModal from any page or component without
 * adding heavy providers or breaking Static Site Generation.
 */
export function openSiteSearch(initialQuery?: string): void {
  if (typeof window === 'undefined') return
  window.dispatchEvent(
    new CustomEvent(OPEN_SITE_SEARCH_EVENT, {
      detail: { query: initialQuery },
    })
  )
}

interface SearchIndexPayload {
  pages: SiteSearchPage[]
  posts: BlogPost[]
}

export default function SiteSearchModal() {
  const [isOpen, setIsOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [indexPosts, setIndexPosts] = useState<BlogPost[]>([])
  const [indexPages, setIndexPages] =
    useState<SiteSearchPage[]>(SITE_SEARCH_PAGES)
  const [hasLoadedIndex, setHasLoadedIndex] = useState(false)
  const [isLoadingIndex, setIsLoadingIndex] = useState(false)
  const [aiResponse, setAiResponse] = useState<SiteSearchResponse | null>(null)
  const [isLoadingAi, setIsLoadingAi] = useState(false)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [starterPrompts, setStarterPrompts] = useState<string[]>(() =>
    SITE_SEARCH_STARTER_PROMPTS.slice(0, 2)
  )

  const dialogRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const abortControllerRef = useRef<AbortController | null>(null)

  useFocusTrap(dialogRef, isOpen, inputRef)

  const postsBySlug = useMemo(() => {
    const map = new Map<string, BlogPost>()
    for (const post of indexPosts) {
      const fields = post.fields as unknown as BlogPostFields
      if (fields?.slug) {
        map.set(fields.slug, post)
      }
    }
    return map
  }, [indexPosts])

  const clientCatalog = useMemo(
    () => buildSearchableCatalog(indexPosts, false),
    [indexPosts]
  )

  const loadIndexIfNeeded = useCallback(async () => {
    if (hasLoadedIndex || isLoadingIndex) return
    setIsLoadingIndex(true)
    try {
      const res = await fetch('/api/search/index')
      if (res.ok) {
        const data = (await res.json()) as SearchIndexPayload
        if (Array.isArray(data.pages) && data.pages.length > 0) {
          setIndexPages(data.pages)
        }
        if (Array.isArray(data.posts)) {
          setIndexPosts(data.posts)
        }
        setHasLoadedIndex(true)
      }
    } catch {
      // Keep static SITE_SEARCH_PAGES fallback
    } finally {
      setIsLoadingIndex(false)
    }
  }, [hasLoadedIndex, isLoadingIndex])

  const executeAiSearch = useCallback(async (rawQuery: string) => {
    const trimmed = rawQuery.trim()
    if (!trimmed) {
      setAiResponse(null)
      setErrorMessage(null)
      return
    }

    abortControllerRef.current?.abort()
    const controller = new AbortController()
    abortControllerRef.current = controller

    setIsLoadingAi(true)
    setErrorMessage(null)

    try {
      const res = await fetch('/api/search', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query: trimmed }),
        signal: controller.signal,
      })

      if (!res.ok) {
        const data = (await res.json().catch(() => ({}))) as { error?: string }
        throw new Error(data.error || 'Search request failed.')
      }

      const data = (await res.json()) as SiteSearchResponse
      setAiResponse(data)
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        return
      }
      setErrorMessage(
        err instanceof Error
          ? err.message
          : 'Unable to run AI search right now. Showing instant matches instead.'
      )
      setAiResponse(null)
    } finally {
      if (abortControllerRef.current === controller) {
        setIsLoadingAi(false)
      }
    }
  }, [])

  const handleClose = useCallback(() => {
    abortControllerRef.current?.abort()
    setIsOpen(false)
    setIsLoadingAi(false)
  }, [])

  const handleOpen = useCallback(
    (prefillQuery?: string) => {
      setStarterPrompts(pickRandomPrompts(SITE_SEARCH_STARTER_PROMPTS, 2))
      setIsOpen(true)
      void loadIndexIfNeeded()
      if (prefillQuery && prefillQuery.trim()) {
        setQuery(prefillQuery.trim())
        void executeAiSearch(prefillQuery.trim())
      }
      setTimeout(() => {
        inputRef.current?.focus({ preventScroll: true })
      }, 40)
    },
    [executeAiSearch, loadIndexIfNeeded]
  )

  // Listen for ⌘K / Ctrl+K keyboard shortcut and custom open-site-search events
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault()
        if (isOpen) {
          handleClose()
        } else {
          handleOpen()
        }
      } else if (event.key === 'Escape' && isOpen) {
        event.preventDefault()
        handleClose()
      }
    }

    const onCustomOpen = (event: Event) => {
      const custom = event as CustomEvent<{ query?: string }>
      handleOpen(custom.detail?.query)
    }

    window.addEventListener('keydown', onKeyDown)
    window.addEventListener(OPEN_SITE_SEARCH_EVENT, onCustomOpen)

    return () => {
      window.removeEventListener('keydown', onKeyDown)
      window.removeEventListener(OPEN_SITE_SEARCH_EVENT, onCustomOpen)
    }
  }, [handleClose, handleOpen, isOpen])

  // Lock background scrolling when modal is open
  useEffect(() => {
    if (!isOpen) return
    return lockBodyScroll()
  }, [isOpen])

  useEffect(() => {
    return () => {
      abortControllerRef.current?.abort()
    }
  }, [])

  const handleInputChange = (value: string) => {
    setQuery(value)
    setErrorMessage(null)
    if (aiResponse && aiResponse.query !== value.trim()) {
      setAiResponse(null)
    }
  }

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    void executeAiSearch(query)
  }

  const handlePromptClick = (promptText: string) => {
    setQuery(promptText)
    void executeAiSearch(promptText)
  }

  const handleClear = () => {
    abortControllerRef.current?.abort()
    setQuery('')
    setAiResponse(null)
    setErrorMessage(null)
    setIsLoadingAi(false)
    inputRef.current?.focus({ preventScroll: true })
  }

  // Instant 0 ms local matches when typing (before or without AI answer)
  const localResults = useMemo(
    () => runLocalSiteSearch(query, clientCatalog, indexPages),
    [query, clientCatalog, indexPages]
  )

  const activePages =
    aiResponse && aiResponse.query === query.trim()
      ? aiResponse.matchedPages
      : localResults.matchedPages

  const activePosts = useMemo(() => {
    const matches =
      aiResponse && aiResponse.query === query.trim()
        ? aiResponse.matchedPosts
        : localResults.matchedPosts

    return matches
      .map((match) => {
        const post = postsBySlug.get(match.slug)
        if (!post) return null
        const fields = post.fields as unknown as BlogPostFields
        return {
          slug: match.slug,
          title: fields.title,
          excerpt: fields.excerpt,
          reason: aiResponse?.mode === 'ai' ? match.relevanceReason : undefined,
        }
      })
      .filter(
        (
          item
        ): item is {
          slug: string
          title: string
          excerpt: string
          reason: string | undefined
        } => item !== null
      )
  }, [aiResponse, localResults.matchedPosts, postsBySlug, query])

  const handleDialogKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return
    const dialog = dialogRef.current
    if (!dialog) return

    const navigableItems = Array.from(
      dialog.querySelectorAll<HTMLElement>(
        `.${styles.body} a[href], .${styles.body} button:not([disabled])`
      )
    )
    if (navigableItems.length === 0) return

    const active = document.activeElement as HTMLElement | null
    const currentIndex = active ? navigableItems.indexOf(active) : -1

    event.preventDefault()
    if (event.key === 'ArrowDown') {
      const nextIndex =
        currentIndex < 0 ? 0 : (currentIndex + 1) % navigableItems.length
      navigableItems[nextIndex]?.focus()
    } else {
      if (currentIndex <= 0) {
        inputRef.current?.focus()
      } else {
        navigableItems[currentIndex - 1]?.focus()
      }
    }
  }

  if (!isOpen || typeof document === 'undefined') return null

  const hasQuery = query.trim().length > 0

  return createPortal(
    <div
      className={styles.backdrop}
      onClick={(e) => {
        if (e.target === e.currentTarget) handleClose()
      }}
      role="presentation"
    >
      <div
        ref={dialogRef}
        className={styles.dialog}
        role="dialog"
        aria-modal="true"
        aria-label="Site-wide AI search"
        onKeyDown={handleDialogKeyDown}
      >
        <div className={styles.header}>
          <form
            className={styles.searchForm}
            onSubmit={handleSubmit}
            role="search"
          >
            <div
              className={`${styles.searchBarFrame} ${
                isLoadingAi ? styles.searchBarFrameLoading : ''
              }`}
            >
              <div className={styles.inputGroup}>
                <svg
                  className={styles.searchIcon}
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <circle cx="11" cy="11" r="8" />
                  <line x1="21" y1="21" x2="16.65" y2="16.65" />
                </svg>

                <input
                  ref={inputRef}
                  type="text"
                  inputMode="search"
                  enterKeyHint="search"
                  autoComplete="off"
                  value={query}
                  onChange={(e) => handleInputChange(e.target.value)}
                  maxLength={blogConfig.search.maxQueryLength}
                  placeholder="Ask about Reggie, skills, or search articles…"
                  aria-label="Ask about Reggie or search the site"
                  className={styles.searchInput}
                />

                {query && (
                  <button
                    type="button"
                    onClick={handleClear}
                    className={styles.clearButton}
                    aria-label="Clear query"
                  >
                    ×
                  </button>
                )}

                <button
                  type="submit"
                  className={styles.askButton}
                  disabled={!hasQuery || isLoadingAi}
                >
                  <svg
                    className={styles.sparkleIcon}
                    viewBox="0 0 24 24"
                    fill="currentColor"
                    aria-hidden="true"
                  >
                    <path d="M12 2l2.1 6.2L20 10.3l-5.9 2.1L12 18.6l-2.1-6.2L4 10.3l5.9-2.1L12 2z" />
                  </svg>
                  <span>{isLoadingAi ? 'Thinking…' : 'Ask AI'}</span>
                </button>
              </div>
            </div>
          </form>

          <button
            type="button"
            onClick={handleClose}
            className={styles.closeButton}
            aria-label="Close search"
          >
            <span className={styles.closeEsc}>ESC</span>
            <span className={styles.closeX} aria-hidden="true">
              ×
            </span>
          </button>
        </div>

        <div className={styles.body}>
          {isLoadingAi && (
            <div
              className={styles.aiCard}
              role="status"
              aria-live="polite"
              aria-label="Generating AI answer"
            >
              <div className={styles.aiCardHeader}>
                <span className={styles.aiBadge}>AI Search</span>
                <span className={styles.aiMeta}>
                  Searching profile &amp; articles…
                </span>
              </div>
              <div className={styles.skeletonLine} />
              <div className={styles.skeletonLineShort} />
            </div>
          )}

          {errorMessage && !isLoadingAi && (
            <div className={styles.errorBanner} role="alert">
              {errorMessage}
            </div>
          )}

          {aiResponse &&
            aiResponse.mode === 'ai' &&
            aiResponse.answer &&
            !isLoadingAi && (
              <div
                className={styles.aiCard}
                role="region"
                aria-label="AI answer"
              >
                <div className={styles.aiCardHeader}>
                  <span className={styles.aiBadge}>AI Answer</span>
                  <span className={styles.aiMeta}>
                    Grounded in profile &amp; articles
                  </span>
                  <button
                    type="button"
                    onClick={handleClear}
                    className={styles.resetLink}
                  >
                    Clear
                  </button>
                </div>

                <p className={styles.aiAnswer}>{aiResponse.answer}</p>

                {aiResponse.suggestedQueries.length > 0 && (
                  <div className={styles.followUpRow}>
                    <span className={styles.sectionLabel}>Follow-ups</span>
                    <div className={styles.followUpChips}>
                      {aiResponse.suggestedQueries.map((suggestion) => (
                        <button
                          key={suggestion}
                          type="button"
                          className={styles.followUpChip}
                          onClick={() => handlePromptClick(suggestion)}
                        >
                          {suggestion}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

          {!hasQuery && !isLoadingAi && (
            <div className={styles.section}>
              <div className={styles.sectionHeader}>
                <span className={styles.sectionLabel}>✦ Try asking AI</span>
              </div>
              <div className={styles.starterGrid}>
                {starterPrompts.map((prompt) => (
                  <button
                    key={prompt}
                    type="button"
                    className={styles.starterChip}
                    onClick={() => handlePromptClick(prompt)}
                  >
                    <span>{prompt}</span>
                    <svg
                      className={styles.arrow}
                      width="13"
                      height="13"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.8"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden="true"
                    >
                      <path d="M7 17L17 7" />
                      <path d="M8 7h9v9" />
                    </svg>
                  </button>
                ))}
              </div>
            </div>
          )}

          {activePages.length > 0 && !isLoadingAi && (
            <div className={styles.section}>
              <span className={styles.sectionLabel}>
                {hasQuery ? 'Relevant Pages' : 'Quick Links'}
              </span>
              <div className={styles.resultList}>
                {activePages.map((page) =>
                  page.external ? (
                    <a
                      key={page.href}
                      href={page.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={styles.resultItem}
                      onClick={handleClose}
                    >
                      <div className={styles.resultItemMain}>
                        <span className={styles.resultTitle}>{page.title}</span>
                        <span className={styles.resultDesc}>{page.reason}</span>
                      </div>
                      <svg
                        className={styles.arrow}
                        width="14"
                        height="14"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        aria-hidden="true"
                      >
                        <line x1="7" y1="17" x2="17" y2="7" />
                        <polyline points="7 7 17 7 17 17" />
                      </svg>
                    </a>
                  ) : (
                    <Link
                      key={page.href}
                      href={page.href}
                      className={styles.resultItem}
                      onClick={handleClose}
                    >
                      <div className={styles.resultItemMain}>
                        <span className={styles.resultTitle}>{page.title}</span>
                        <span className={styles.resultDesc}>{page.reason}</span>
                      </div>
                      <span className={styles.arrow} aria-hidden="true">
                        →
                      </span>
                    </Link>
                  )
                )}
              </div>
            </div>
          )}

          {activePosts.length > 0 && !isLoadingAi && (
            <div className={styles.section}>
              <span className={styles.sectionLabel}>Articles</span>
              <div className={styles.resultList}>
                {activePosts.map((post) => (
                  <Link
                    key={post.slug}
                    href={joinUrl('/blog', post.slug)}
                    className={styles.resultItem}
                    onClick={handleClose}
                  >
                    <div className={styles.resultItemMain}>
                      <span className={styles.resultTitle}>{post.title}</span>
                      {post.reason ? (
                        <span className={styles.matchNote}>
                          <span aria-hidden="true">✦</span> {post.reason}
                        </span>
                      ) : (
                        post.excerpt && (
                          <span className={styles.resultDesc}>
                            {post.excerpt}
                          </span>
                        )
                      )}
                    </div>
                    <span className={styles.arrow} aria-hidden="true">
                      →
                    </span>
                  </Link>
                ))}
              </div>
            </div>
          )}

          {hasQuery &&
            !isLoadingAi &&
            activePages.length === 0 &&
            activePosts.length === 0 &&
            !aiResponse?.answer && (
              <div className={styles.emptyState}>
                <p>
                  No instant matches for &ldquo;{query.trim()}&rdquo;. Press{' '}
                  <strong>Enter</strong> or click <strong>Ask AI</strong> for
                  semantic search across Reggie&apos;s background and articles.
                </p>
              </div>
            )}
        </div>

        <div className={styles.footer}>
          <span>Press Enter to ask Gemini AI</span>
          <span>ESC to close</span>
        </div>
      </div>
    </div>,
    document.body
  )
}
