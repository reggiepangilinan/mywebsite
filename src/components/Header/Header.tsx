'use client'
import Link from 'next/link'
import { useState, useEffect, useRef, useSyncExternalStore } from 'react'
import { usePathname } from 'next/navigation'
import { SITE_CONFIG } from '@/config/site'
import styles from './Header.module.css'
import ThemeToggle from '@/components/ThemeToggle'
import SiteSearchModal, { openSiteSearch } from '@/components/SiteSearchModal'
import { normalizePathname } from '@/lib/url-utils'
import { lockBodyScroll } from '@/lib/scroll-lock'

const emptySubscribe = () => () => {}

export default function Header() {
  const [menuOpenPath, setMenuOpenPath] = useState<string | null>(null)
  const mounted = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  )
  const pathname = usePathname()
  const isMenuOpen = menuOpenPath === pathname
  const menuButtonRef = useRef<HTMLButtonElement>(null)
  const firstMenuItemRef = useRef<HTMLAnchorElement>(null)

  const closeMenu = () => {
    setMenuOpenPath(null)
  }

  // Normalize paths to handle trailing slashes consistently
  const normalizePath = (path: string): string => {
    return normalizePathname(path)
  }

  // Check if a navigation link is active - always return false on server to prevent hydration mismatch
  const isActive = (path: string): boolean => {
    // Always return false during SSR to prevent hydration mismatch
    if (typeof window === 'undefined' || !mounted) return false

    const normalizedPathname = normalizePath(pathname)
    const normalizedPath = normalizePath(path)

    // For exact home page match
    if (path === '/' || normalizedPath === '/') {
      return normalizedPathname === '/' || normalizedPathname === ''
    }

    // For other paths, check if the current path starts with the navigation path
    // This allows nested routes to highlight their parent navigation item
    return normalizedPathname.startsWith(normalizedPath)
  }

  const handleNavClick = () => {
    closeMenu()
  }

  const toggleMenu = () => {
    const nextOpen = !isMenuOpen
    setMenuOpenPath(nextOpen ? pathname : null)
    // Focus management for accessibility (preventScroll avoids mobile jump)
    if (nextOpen) {
      setTimeout(() => {
        firstMenuItemRef.current?.focus({ preventScroll: true })
      }, 100)
    } else {
      menuButtonRef.current?.focus({ preventScroll: true })
    }
  }

  // Handle keyboard navigation
  const handleKeyDown = (event: React.KeyboardEvent) => {
    if (event.key === 'Escape' && isMenuOpen) {
      closeMenu()
      menuButtonRef.current?.focus({ preventScroll: true })
    }
  }

  // Lock background scroll safely without shifting sticky header off-screen,
  // close on Escape anywhere, and auto-close when resizing to desktop
  useEffect(() => {
    if (!isMenuOpen) return

    const unlock = lockBodyScroll()

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setMenuOpenPath(null)
        menuButtonRef.current?.focus({ preventScroll: true })
      }
    }

    const mediaQuery = window.matchMedia('(min-width: 769px)')
    const onViewportChange = (event: MediaQueryListEvent) => {
      if (event.matches) {
        setMenuOpenPath(null)
      }
    }

    document.addEventListener('keydown', onKeyDown)
    mediaQuery.addEventListener('change', onViewportChange)

    return () => {
      unlock()
      document.removeEventListener('keydown', onKeyDown)
      mediaQuery.removeEventListener('change', onViewportChange)
    }
  }, [isMenuOpen])

  return (
    <>
      <header className={styles.header}>
        <nav className={styles.nav} onKeyDown={handleKeyDown}>
          <div className={styles.navContent}>
            <Link href="/" className={styles.logo} onClick={handleNavClick}>
              Reggie Pangilinan
            </Link>

            <div className={styles.mobileControls}>
              <button
                type="button"
                className={styles.mobileSearchButton}
                onClick={() => {
                  closeMenu()
                  openSiteSearch()
                }}
                aria-label="Ask AI or search site"
              >
                <svg
                  className={styles.mobileGeminiIcon}
                  viewBox="0 0 24 24"
                  fill="none"
                  aria-hidden="true"
                >
                  <defs>
                    <linearGradient
                      id="header-gemini-mobile"
                      x1="2"
                      y1="2"
                      x2="22"
                      y2="22"
                      gradientUnits="userSpaceOnUse"
                    >
                      <stop offset="0%" stopColor="#4285F4" />
                      <stop offset="50%" stopColor="#9B72CB" />
                      <stop offset="100%" stopColor="#D96570" />
                    </linearGradient>
                  </defs>
                  <path
                    d="M12 2L14.5 9.5L22 12L14.5 14.5L12 22L9.5 14.5L2 12L9.5 9.5L12 2Z"
                    fill="url(#header-gemini-mobile)"
                  />
                </svg>
              </button>

              <button
                ref={menuButtonRef}
                className={styles.hamburger}
                onClick={toggleMenu}
                aria-label="Toggle navigation menu"
                aria-expanded={isMenuOpen}
                aria-controls="navigation-menu"
              >
                <span
                  className={`${styles.hamburgerLine} ${isMenuOpen ? styles.hamburgerOpen : ''}`}
                ></span>
                <span
                  className={`${styles.hamburgerLine} ${isMenuOpen ? styles.hamburgerOpen : ''}`}
                ></span>
                <span
                  className={`${styles.hamburgerLine} ${isMenuOpen ? styles.hamburgerOpen : ''}`}
                ></span>
              </button>
            </div>

            <div
              className={`${styles.navRight} ${isMenuOpen ? styles.navRightOpen : ''}`}
            >
              <div
                className={styles.navLinks}
                suppressHydrationWarning
                id="navigation-menu"
                role="menu"
                aria-label="Main navigation"
              >
                <Link
                  ref={firstMenuItemRef}
                  href="/"
                  className={`${styles.navLink} ${isActive('/') ? styles.active : ''}`}
                  onClick={handleNavClick}
                  suppressHydrationWarning
                  role="menuitem"
                >
                  Home
                </Link>
                <Link
                  href="/blog"
                  className={`${styles.navLink} ${isActive('/blog') ? styles.active : ''}`}
                  onClick={handleNavClick}
                  suppressHydrationWarning
                  role="menuitem"
                >
                  Blog
                </Link>
                <Link
                  href="/about"
                  className={`${styles.navLink} ${isActive('/about') ? styles.active : ''}`}
                  onClick={handleNavClick}
                  suppressHydrationWarning
                  role="menuitem"
                >
                  About
                </Link>
              </div>
              <div
                className={styles.mobileSocialLinks}
                suppressHydrationWarning
              >
                <a
                  href={SITE_CONFIG.social.github}
                  className={styles.mobileSocialLink}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={handleNavClick}
                  suppressHydrationWarning
                  aria-label="Visit Reggie's GitHub profile (opens in new tab)"
                >
                  GitHub
                  <svg
                    className={styles.externalIcon}
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                    xmlns="http://www.w3.org/2000/svg"
                    aria-hidden="true"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14"
                    />
                  </svg>
                </a>
                <a
                  href={SITE_CONFIG.social.linkedin}
                  className={styles.mobileSocialLink}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={handleNavClick}
                  suppressHydrationWarning
                  aria-label="Visit Reggie's LinkedIn profile (opens in new tab)"
                >
                  LinkedIn
                  <svg
                    className={styles.externalIcon}
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                    xmlns="http://www.w3.org/2000/svg"
                    aria-hidden="true"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14"
                    />
                  </svg>
                </a>
              </div>
              <button
                type="button"
                className={styles.desktopSearchButton}
                onClick={() => openSiteSearch()}
                aria-label="Ask AI or search site (Command+K)"
              >
                <svg
                  className={styles.geminiIcon}
                  viewBox="0 0 24 24"
                  fill="none"
                  aria-hidden="true"
                >
                  <defs>
                    <linearGradient
                      id="header-gemini-desktop"
                      x1="2"
                      y1="2"
                      x2="22"
                      y2="22"
                      gradientUnits="userSpaceOnUse"
                    >
                      <stop offset="0%" stopColor="#4285F4" />
                      <stop offset="50%" stopColor="#9B72CB" />
                      <stop offset="100%" stopColor="#D96570" />
                    </linearGradient>
                  </defs>
                  <path
                    d="M12 2L14.5 9.5L22 12L14.5 14.5L12 22L9.5 14.5L2 12L9.5 9.5L12 2Z"
                    fill="url(#header-gemini-desktop)"
                  />
                </svg>
                <span className={styles.searchLabel}>Ask AI</span>
              </button>
              <div aria-label="Theme toggle">
                <ThemeToggle />
              </div>
            </div>
          </div>
        </nav>
      </header>
      <SiteSearchModal />
    </>
  )
}
