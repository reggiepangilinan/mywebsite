'use client'

import { useEffect, useState } from 'react'
import { createHeadingSlug, type TocHeading } from '@/lib/toc'
import styles from './TableOfContents.module.css'

interface TableOfContentsProps {
  /** Server-extracted headings from Contentful Rich Text */
  initialHeadings: TocHeading[]
  /** ID of the article content container to scan as fallback / observe */
  contentContainerId?: string
}

export default function TableOfContents({
  initialHeadings,
  contentContainerId = 'blog-post-content',
}: TableOfContentsProps) {
  const headings = initialHeadings
  const [activeId, setActiveId] = useState<string>(headings[0]?.id || '')

  // Ensure rendered DOM headings have matching IDs (for legacy HTML posts)
  // and track the active section via IntersectionObserver + passive scroll.
  useEffect(() => {
    if (headings.length < 2) return

    const container = document.getElementById(contentContainerId)
    if (container) {
      const domHeadings = Array.from(
        container.querySelectorAll<HTMLHeadingElement>('h2, h3, h4')
      )
      const usedCounts = new Map<string, number>()
      for (const el of domHeadings) {
        const text = (el.textContent || '').trim()
        if (!text) continue
        if (!el.id) {
          el.id = createHeadingSlug(text, usedCounts)
        } else {
          usedCounts.set(el.id, (usedCounts.get(el.id) || 0) + 1)
        }
      }
    }

    const elements = headings
      .map((h) => document.getElementById(h.id))
      .filter((el): el is HTMLElement => el !== null)

    if (elements.length === 0) return

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)

        if (visible.length > 0) {
          setActiveId(visible[0].target.id)
        }
      },
      {
        rootMargin: '-96px 0px -65% 0px',
        threshold: 0,
      }
    )

    elements.forEach((el) => observer.observe(el))

    const handleScroll = () => {
      const scrollY = window.scrollY + 120
      let current = elements[0].id
      for (const el of elements) {
        if (el.offsetTop <= scrollY) {
          current = el.id
        } else {
          break
        }
      }
      setActiveId(current)
    }

    window.addEventListener('scroll', handleScroll, { passive: true })
    return () => {
      observer.disconnect()
      window.removeEventListener('scroll', handleScroll)
    }
  }, [headings, contentContainerId])

  if (headings.length < 2) {
    return null
  }

  const handleClick = (
    event: React.MouseEvent<HTMLAnchorElement>,
    id: string
  ) => {
    const target = document.getElementById(id)
    if (!target) return
    event.preventDefault()

    const prefersReducedMotion = window.matchMedia(
      '(prefers-reduced-motion: reduce)'
    ).matches
    target.scrollIntoView({
      behavior: prefersReducedMotion ? 'auto' : 'smooth',
      block: 'start',
    })
    window.history.replaceState(null, '', `#${id}`)
    setActiveId(id)
  }

  return (
    <aside className={styles.tocRail} aria-label="Table of contents">
      <nav className={styles.tocNav}>
        <p className={styles.tocHeading}>On this page</p>
        <ol className={styles.tocList}>
          {headings.map((heading) => {
            const isActive = heading.id === activeId
            const levelClass =
              heading.level === 3
                ? styles.level3
                : heading.level === 4
                  ? styles.level4
                  : styles.level2

            return (
              <li
                key={heading.id}
                className={`${styles.tocItem} ${levelClass}`}
              >
                <a
                  href={`#${heading.id}`}
                  onClick={(e) => handleClick(e, heading.id)}
                  aria-current={isActive ? 'location' : undefined}
                  className={`${styles.tocLink} ${isActive ? styles.active : ''}`}
                >
                  {heading.text}
                </a>
              </li>
            )
          })}
        </ol>
      </nav>
    </aside>
  )
}
