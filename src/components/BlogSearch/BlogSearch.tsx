'use client'

import {
  FormEvent,
  KeyboardEvent,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from 'react'
import { useSearchParams } from 'next/navigation'
import BlogPostList from '@/components/BlogPostList'
import PaginationControls from '@/components/PaginationControls'
import { blogConfig, pickRandomPrompts } from '@/config/blog'
import type { BlogPost, BlogPostFields } from '@/lib/contentful'
import {
  AiSearchResponse,
  buildSearchableCatalog,
  runLocalBlogSearch,
} from '@/lib/blog-search-local'
import { getTagTone } from '@/lib/tag-colors'
import styles from './BlogSearch.module.css'

const noopSubscribe = () => () => {}
const DEFAULT_BLOG_PROMPTS = blogConfig.search.starterPrompts.slice(0, 2)
let cachedClientBlogPrompts: string[] | null = null

function getClientBlogPrompts(): string[] {
  if (!cachedClientBlogPrompts) {
    cachedClientBlogPrompts = pickRandomPrompts(
      blogConfig.search.starterPrompts,
      2
    )
  }
  return cachedClientBlogPrompts
}

function getServerBlogPrompts(): string[] {
  return DEFAULT_BLOG_PROMPTS
}

export interface BlogSearchProps {
  initialPosts: BlogPost[]
  allPosts: BlogPost[]
  totalPosts: number
  totalPages: number
  postsPerPage: number
  currentPage?: number
  showFeaturedLead?: boolean
  showStarterPrompts?: boolean
  emptyState?: {
    title: string
    description: string
    showBackToFirst?: boolean
  }
}

interface TagSummary {
  name: string
  count: number
}

export default function BlogSearch({
  initialPosts,
  allPosts,
  totalPosts,
  totalPages,
  postsPerPage,
  currentPage = 1,
  showFeaturedLead = true,
  showStarterPrompts = true,
  emptyState,
}: BlogSearchProps) {
  const searchParams = useSearchParams()
  const initialUrlQuery = searchParams.get('q') || ''
  const initialUrlTag = searchParams.get('tag') || ''

  const [query, setQuery] = useState(initialUrlQuery)
  const [activeTag, setActiveTag] = useState(initialUrlTag)
  const [isTopicsOpen, setIsTopicsOpen] = useState(false)
  const [aiResponse, setAiResponse] = useState<AiSearchResponse | null>(null)
  const [isLoadingAi, setIsLoadingAi] = useState(false)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)

  const starterPrompts = useSyncExternalStore(
    noopSubscribe,
    getClientBlogPrompts,
    getServerBlogPrompts
  )

  const inputRef = useRef<HTMLInputElement>(null)
  const abortControllerRef = useRef<AbortController | null>(null)
  const didRunInitialQueryRef = useRef(false)

  // Map slug -> BlogPost for O(1) lookup of ranked results
  const postsBySlug = useMemo(() => {
    const map = new Map<string, BlogPost>()
    for (const post of allPosts) {
      const fields = post.fields as unknown as BlogPostFields
      if (fields?.slug) {
        map.set(fields.slug, post)
      }
    }
    return map
  }, [allPosts])

  // Lightweight client-side catalog (without full body) for 0ms instant filtering
  const clientCatalog = useMemo(
    () => buildSearchableCatalog(allPosts, false),
    [allPosts]
  )

  // Unique tags sorted by frequency then alphabetically
  const availableTags: TagSummary[] = useMemo(() => {
    const counts = new Map<string, { name: string; count: number }>()
    for (const post of clientCatalog) {
      for (const tag of post.tags) {
        const key = tag.toLowerCase()
        const existing = counts.get(key)
        if (existing) {
          existing.count += 1
        } else {
          counts.set(key, { name: tag, count: 1 })
        }
      }
    }
    return Array.from(counts.values()).sort(
      (a, b) => b.count - a.count || a.name.localeCompare(b.name)
    )
  }, [clientCatalog])

  // Keep URL query params (?q=...&tag=...) synced without triggering full page reloads
  const syncUrlParams = useCallback(
    (nextQuery: string, nextTag: string) => {
      if (typeof window === 'undefined') return
      const params = new URLSearchParams()
      if (nextQuery.trim()) {
        params.set('q', nextQuery.trim())
      }
      if (nextTag.trim()) {
        params.set('tag', nextTag.trim())
      }
      const qs = params.toString()
      const idlePath = currentPage > 1 ? `/blog/page/${currentPage}` : '/blog'
      const nextUrl = qs ? `/blog?${qs}` : idlePath
      window.history.replaceState(null, '', nextUrl)
    },
    [currentPage]
  )

  const executeAiSearch = useCallback(
    async (rawQuery: string, tagFilter: string) => {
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
      syncUrlParams(trimmed, tagFilter)

      try {
        const res = await fetch('/api/blog/search', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            query: trimmed,
            tag: tagFilter || undefined,
          }),
          signal: controller.signal,
        })

        if (!res.ok) {
          const data = (await res.json().catch(() => ({}))) as {
            error?: string
          }
          throw new Error(data.error || 'Search request failed.')
        }

        const data = (await res.json()) as AiSearchResponse
        setAiResponse(data)
      } catch (err) {
        if (err instanceof DOMException && err.name === 'AbortError') {
          return
        }
        setErrorMessage(
          err instanceof Error
            ? err.message
            : 'Unable to run AI search right now. Showing instant keyword matches instead.'
        )
        setAiResponse(null)
      } finally {
        if (abortControllerRef.current === controller) {
          setIsLoadingAi(false)
        }
      }
    },
    [syncUrlParams]
  )

  // Auto-run AI search once if the visitor landed on /blog?q=... (e.g., via SearchAction or shared link)
  useEffect(() => {
    if (!didRunInitialQueryRef.current && initialUrlQuery.trim()) {
      didRunInitialQueryRef.current = true
      void executeAiSearch(initialUrlQuery, initialUrlTag)
    }
  }, [executeAiSearch, initialUrlQuery, initialUrlTag])

  useEffect(() => {
    return () => {
      abortControllerRef.current?.abort()
    }
  }, [])

  const handleInputChange = (value: string) => {
    setQuery(value)
    setErrorMessage(null)
    // Clear stale AI panel while typing a new query so instant results reflect keystrokes immediately
    if (aiResponse && aiResponse.query !== value.trim()) {
      setAiResponse(null)
    }
    syncUrlParams(value, activeTag)
  }

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    void executeAiSearch(query, activeTag)
  }

  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Escape') {
      handleClearAll()
      inputRef.current?.blur()
    }
  }

  const handleTagToggle = (tag: string) => {
    const isSame = activeTag.toLowerCase() === tag.toLowerCase()
    const nextTag = isSame ? '' : tag
    setActiveTag(nextTag)
    syncUrlParams(query, nextTag)

    if (query.trim() && aiResponse) {
      void executeAiSearch(query, nextTag)
    }
  }

  const handlePromptClick = (promptText: string) => {
    setQuery(promptText)
    void executeAiSearch(promptText, activeTag)
  }

  const handleClearQuery = () => {
    abortControllerRef.current?.abort()
    setQuery('')
    setAiResponse(null)
    setErrorMessage(null)
    setIsLoadingAi(false)
    syncUrlParams('', activeTag)
    inputRef.current?.focus()
  }

  const handleClearAll = () => {
    abortControllerRef.current?.abort()
    setQuery('')
    setActiveTag('')
    setAiResponse(null)
    setErrorMessage(null)
    setIsLoadingAi(false)
    syncUrlParams('', '')
  }

  const isFiltering = Boolean(query.trim() || activeTag.trim())

  // Compute displayed posts and optional AI match reasons
  const { displayedPosts, matchReasons } = useMemo(() => {
    if (!isFiltering) {
      return {
        displayedPosts: initialPosts,
        matchReasons: undefined,
      }
    }

    if (aiResponse && aiResponse.query === query.trim()) {
      const ranked: BlogPost[] = []
      const reasons: Record<string, string> = {}

      for (const match of aiResponse.results) {
        const found = postsBySlug.get(match.slug)
        if (found) {
          ranked.push(found)
          if (match.relevanceReason) {
            reasons[match.slug] = match.relevanceReason
          }
        }
      }

      return {
        displayedPosts: ranked,
        matchReasons: reasons,
      }
    }

    // Instant client-side filtering (0ms)
    const local = runLocalBlogSearch(query, clientCatalog, activeTag)
    const matchedPosts: BlogPost[] = []
    for (const match of local.results) {
      const found = postsBySlug.get(match.slug)
      if (found) {
        matchedPosts.push(found)
      }
    }

    return {
      displayedPosts: matchedPosts,
      matchReasons: undefined,
    }
  }, [
    isFiltering,
    initialPosts,
    aiResponse,
    query,
    postsBySlug,
    clientCatalog,
    activeTag,
  ])

  const hasPosts = allPosts.length > 0

  return (
    <div className={styles.wrapper}>
      {hasPosts && (
        <section
          className={styles.searchSection}
          aria-label="Search and filter blog posts"
        >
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
                  type="search"
                  value={query}
                  onChange={(e) => handleInputChange(e.target.value)}
                  onKeyDown={handleKeyDown}
                  maxLength={blogConfig.search.maxQueryLength}
                  placeholder="Search articles or ask Gemini a question…"
                  aria-label="Search blog posts or ask an AI question"
                  className={styles.searchInput}
                />

                {query && (
                  <button
                    type="button"
                    onClick={handleClearQuery}
                    className={styles.clearButton}
                    aria-label="Clear search query"
                  >
                    ×
                  </button>
                )}

                <button
                  type="submit"
                  className={styles.askButton}
                  disabled={!query.trim() || isLoadingAi}
                >
                  <svg
                    className={styles.sparkleIcon}
                    viewBox="0 0 24 24"
                    fill="currentColor"
                    aria-hidden="true"
                  >
                    <path d="M12 2l2.1 6.2L20 10.3l-5.9 2.1L12 18.6l-2.1-6.2L4 10.3l5.9-2.1L12 2zm7 13l1 2.8 2.8 1-2.8 1-1 2.8-1-2.8-2.8-1 2.8-1 1-2.8z" />
                  </svg>
                  <span>{isLoadingAi ? 'Thinking…' : 'Ask AI'}</span>
                </button>
              </div>
            </div>
          </form>

          {showStarterPrompts && !isFiltering && !isLoadingAi && (
            <div className={styles.starterBox}>
              <div className={styles.starterHeader}>
                <svg
                  className={styles.starterSparkle}
                  viewBox="0 0 24 24"
                  fill="currentColor"
                  aria-hidden="true"
                >
                  <path d="M12 2l2.1 6.2L20 10.3l-5.9 2.1L12 18.6l-2.1-6.2L4 10.3l5.9-2.1L12 2z" />
                </svg>
                <span className={styles.starterLabel}>Try asking AI</span>
              </div>
              <div className={styles.starterChips}>
                {starterPrompts.map((prompt) => (
                  <button
                    key={prompt}
                    type="button"
                    className={styles.starterChip}
                    onClick={() => handlePromptClick(prompt)}
                  >
                    <span className={styles.starterChipText}>{prompt}</span>
                    <svg
                      className={styles.starterChipArrow}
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

          {availableTags.length > 0 && (
            <div className={styles.topicsWrapper}>
              <div className={styles.topicsControlRow}>
                <button
                  type="button"
                  className={`${styles.topicsToggle} ${
                    isTopicsOpen ? styles.topicsToggleOpen : ''
                  }`}
                  onClick={() => setIsTopicsOpen((prev) => !prev)}
                  aria-expanded={isTopicsOpen}
                  aria-controls="blog-topics-drawer"
                >
                  <svg
                    className={styles.topicsIcon}
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <path d="M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z" />
                    <line x1="7" y1="7" x2="7.01" y2="7" />
                  </svg>
                  <span>Browse topics</span>
                  <span className={styles.topicsCount}>
                    {availableTags.length}
                  </span>
                  <svg
                    className={`${styles.topicsChevron} ${
                      isTopicsOpen ? styles.topicsChevronOpen : ''
                    }`}
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <polyline points="6 9 12 15 18 9" />
                  </svg>
                </button>

                {activeTag && !isTopicsOpen && (
                  <button
                    type="button"
                    data-tag-tone={getTagTone(activeTag)}
                    className={`${styles.tagPill} ${styles.tagPillColored} ${styles.tagPillColoredActive}`}
                    onClick={() => handleTagToggle(activeTag)}
                    aria-label={`Clear topic filter ${activeTag}`}
                  >
                    <span>{activeTag}</span>
                    <span className={styles.activeTagClear} aria-hidden="true">
                      ×
                    </span>
                  </button>
                )}
              </div>

              {isTopicsOpen && (
                <div
                  id="blog-topics-drawer"
                  className={styles.topicsDrawer}
                  role="group"
                  aria-label="Filter articles by topic"
                >
                  <button
                    type="button"
                    className={`${styles.tagPill} ${styles.tagPillAll} ${
                      !activeTag ? styles.tagPillAllActive : ''
                    }`}
                    onClick={() => {
                      setActiveTag('')
                      syncUrlParams(query, '')
                      if (query.trim() && aiResponse) {
                        void executeAiSearch(query, '')
                      }
                    }}
                    aria-pressed={!activeTag}
                  >
                    <span>All</span>
                    <span className={styles.tagCount}>{allPosts.length}</span>
                  </button>

                  {availableTags.map((tag) => {
                    const isActive =
                      activeTag.toLowerCase() === tag.name.toLowerCase()
                    return (
                      <button
                        key={tag.name}
                        type="button"
                        data-tag-tone={getTagTone(tag.name)}
                        className={`${styles.tagPill} ${styles.tagPillColored} ${
                          isActive ? styles.tagPillColoredActive : ''
                        }`}
                        onClick={() => handleTagToggle(tag.name)}
                        aria-pressed={isActive}
                      >
                        <span>{tag.name}</span>
                        <span className={styles.tagCount}>{tag.count}</span>
                      </button>
                    )
                  })}
                </div>
              )}
            </div>
          )}

          {isLoadingAi && (
            <div
              className={styles.aiCard}
              role="status"
              aria-live="polite"
              aria-label="Generating AI search answer"
            >
              <div className={styles.aiCardHeader}>
                <span className={styles.aiBadge}>AI Search</span>
                <span className={styles.aiStatusText}>Analyzing articles…</span>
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
                aria-label="AI search summary"
              >
                <div className={styles.aiCardHeader}>
                  <span className={styles.aiBadge}>AI Answer</span>
                  <span className={styles.aiMeta}>
                    Grounded in published articles
                  </span>
                  <button
                    type="button"
                    onClick={handleClearAll}
                    className={styles.resetLink}
                  >
                    Clear
                  </button>
                </div>

                <p className={styles.aiAnswer}>{aiResponse.answer}</p>

                {aiResponse.suggestedQueries.length > 0 && (
                  <div className={styles.followUpRow}>
                    <span className={styles.followUpLabel}>Follow-ups</span>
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

          {isFiltering && !isLoadingAi && (
            <div className={styles.resultsBar}>
              <span className={styles.resultsSummary}>
                {aiResponse?.mode === 'ai' && aiResponse.answer ? (
                  <>
                    {displayedPosts.length} recommended{' '}
                    {displayedPosts.length === 1 ? 'article' : 'articles'}
                    {activeTag ? ` in ${activeTag}` : ''}
                  </>
                ) : (
                  <>
                    Showing {displayedPosts.length}{' '}
                    {displayedPosts.length === 1 ? 'article' : 'articles'}
                    {activeTag ? ` in ${activeTag}` : ''}
                    {query.trim() ? ` for “${query.trim()}”` : ''}
                  </>
                )}
              </span>

              {!(aiResponse?.mode === 'ai' && aiResponse.answer) && (
                <div className={styles.resultsActions}>
                  {query.trim() && !aiResponse && (
                    <button
                      type="button"
                      className={styles.inlineAiAction}
                      onClick={() => void executeAiSearch(query, activeTag)}
                    >
                      Ask AI instead →
                    </button>
                  )}
                  <button
                    type="button"
                    className={styles.resetLink}
                    onClick={handleClearAll}
                  >
                    Reset filters
                  </button>
                </div>
              )}
            </div>
          )}
        </section>
      )}

      <BlogPostList
        posts={displayedPosts}
        showFeaturedLead={!isFiltering && showFeaturedLead}
        activeTag={activeTag || undefined}
        onTagClick={handleTagToggle}
        matchReasons={matchReasons}
        emptyState={
          isFiltering
            ? {
                title: 'No matching articles',
                description: query.trim()
                  ? `No articles matched “${query.trim()}”. Try pressing Ask AI for semantic matching or clearing your filters.`
                  : `No articles found with the topic “${activeTag}”.`,
                showBackToFirst: false,
              }
            : emptyState
        }
      />

      {!isFiltering && (
        <PaginationControls
          currentPage={currentPage}
          totalPages={totalPages}
          totalPosts={totalPosts}
          postsPerPage={postsPerPage}
          basePath="/blog"
        />
      )}
    </div>
  )
}
