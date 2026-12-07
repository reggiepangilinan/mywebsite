'use client'
import Link from 'next/link'
import { useState, useEffect, useRef, useSyncExternalStore } from 'react'
import { createPortal } from 'react-dom'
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
    if (typeof window === 'undefined' || !mounted) return false

    const normalizedPathname = normalizePath(pathname)
    const normalizedPath = normalizePath(path)

    if (path === '/' || normalizedPath === '/') {
      return normalizedPathname === '/' || normalizedPathname === ''
    }

    return normalizedPathname.startsWith(normalizedPath)
  }

  const handleNavClick = () => {
    closeMenu()
  }

  const toggleMenu = () => {
    const nextOpen = !isMenuOpen
    setMenuOpenPath(nextOpen ? pathname : null)
    if (nextOpen) {
      setTimeout(() => {
        firstMenuItemRef.current?.focus({ preventScroll: true })
      }, 100)
    } else {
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
        <nav className={styles.nav} aria-label="Primary navigation">
          <div className={styles.navContent}>
            <Link href="/" className={styles.logo} onClick={handleNavClick}>
              {SITE_CONFIG.name}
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
                type="button"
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

            <div className={styles.navRight}>
              <div className={styles.navLinks} suppressHydrationWarning>
                <Link
                  href="/"
                  className={`${styles.navLink} ${isActive('/') ? styles.active : ''}`}
                  suppressHydrationWarning
                >
                  Home
                </Link>
                <Link
                  href="/blog"
                  className={`${styles.navLink} ${isActive('/blog') ? styles.active : ''}`}
                  suppressHydrationWarning
                >
                  Blog
                </Link>
                <Link
                  href="/about"
                  className={`${styles.navLink} ${isActive('/about') ? styles.active : ''}`}
                  suppressHydrationWarning
                >
                  About
                </Link>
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

      {mounted &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            className={`${styles.mobileMenu} ${isMenuOpen ? styles.mobileMenuOpen : ''}`}
            id="navigation-menu"
            role="menu"
            aria-label="Main navigation"
            aria-hidden={!isMenuOpen}
          >
            <div className={styles.mobileNavLinks}>
              <Link
                ref={firstMenuItemRef}
                href="/"
                className={`${styles.mobileNavLink} ${isActive('/') ? styles.mobileNavLinkActive : ''}`}
                onClick={handleNavClick}
                role="menuitem"
                tabIndex={isMenuOpen ? 0 : -1}
              >
                Home
              </Link>
              <Link
                href="/blog"
                className={`${styles.mobileNavLink} ${isActive('/blog') ? styles.mobileNavLinkActive : ''}`}
                onClick={handleNavClick}
                role="menuitem"
                tabIndex={isMenuOpen ? 0 : -1}
              >
                Blog
              </Link>
              <Link
                href="/about"
                className={`${styles.mobileNavLink} ${isActive('/about') ? styles.mobileNavLinkActive : ''}`}
                onClick={handleNavClick}
                role="menuitem"
                tabIndex={isMenuOpen ? 0 : -1}
              >
                About
              </Link>
            </div>

            <div className={styles.mobileSocialLinks}>
              <a
                href={SITE_CONFIG.social.github}
                className={styles.mobileSocialLink}
                target="_blank"
                rel="noopener noreferrer"
                onClick={handleNavClick}
                tabIndex={isMenuOpen ? 0 : -1}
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
                tabIndex={isMenuOpen ? 0 : -1}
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

            <div className={styles.mobileThemeToggle} aria-label="Theme toggle">
              <ThemeToggle />
            </div>
          </div>,
          document.body
        )}

      <SiteSearchModal />
    </>
  )
}
