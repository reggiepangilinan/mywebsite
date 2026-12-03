'use client'
import Link from 'next/link'
import { useState, useEffect, useRef, useSyncExternalStore } from 'react'
import { usePathname } from 'next/navigation'
import { SITE_CONFIG } from '@/config/site'
import styles from './Header.module.css'
import ThemeToggle from '@/components/ThemeToggle'
import SiteSearchModal, { openSiteSearch } from '@/components/SiteSearchModal'
import { normalizePathname } from '@/lib/url-utils'

const emptySubscribe = () => () => {}

export default function Header() {
  const [isMenuOpen, setIsMenuOpen] = useState(false)
  const mounted = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  )
  const pathname = usePathname()
  const menuButtonRef = useRef<HTMLButtonElement>(null)
  const firstMenuItemRef = useRef<HTMLAnchorElement>(null)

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
    setIsMenuOpen(false)
  }

  const toggleMenu = () => {
    setIsMenuOpen(!isMenuOpen)
    // Focus management for accessibility
    if (!isMenuOpen) {
      // When opening menu, focus first item after a brief delay
      setTimeout(() => {
        firstMenuItemRef.current?.focus()
      }, 100)
    } else {
      // When closing menu, return focus to menu button
      menuButtonRef.current?.focus()
    }
  }

  // Handle keyboard navigation
  const handleKeyDown = (event: React.KeyboardEvent) => {
    if (event.key === 'Escape' && isMenuOpen) {
      setIsMenuOpen(false)
      menuButtonRef.current?.focus()
    }
  }

  // Prevent body scroll when mobile menu is open
  useEffect(() => {
    if (isMenuOpen) {
      // Store current scroll position
      const scrollTop = window.pageYOffset || document.documentElement.scrollTop

      // Prevent scrolling on the body
      document.body.style.overflow = 'hidden'
      document.body.style.position = 'fixed'
      document.body.style.top = `-${scrollTop}px`
      document.body.style.width = '100%'
      // Also prevent scrolling on html element
      document.documentElement.style.overflow = 'hidden'
    } else {
      // Get the stored scroll position
      const scrollTop = document.body.style.top

      // Restore scrolling
      document.body.style.overflow = ''
      document.body.style.position = ''
      document.body.style.top = ''
      document.body.style.width = ''
      document.documentElement.style.overflow = ''

      // Restore scroll position
      if (scrollTop) {
        window.scrollTo(0, parseInt(scrollTop || '0') * -1)
      }
    }

    // Cleanup function to restore scroll when component unmounts
    return () => {
      document.body.style.overflow = ''
      document.body.style.position = ''
      document.body.style.top = ''
      document.body.style.width = ''
      document.documentElement.style.overflow = ''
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
                  setIsMenuOpen(false)
                  openSiteSearch()
                }}
                aria-label="Ask AI or search site"
              >
                <span className={styles.mobileSearchInner}>
                  <svg
                    className={styles.geminiIcon}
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
                </span>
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
                <span className={styles.desktopSearchInner}>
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
                  <kbd className={styles.kbd}>⌘K</kbd>
                </span>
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
