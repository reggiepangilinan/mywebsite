import Link from 'next/link'
import styles from './Footer.module.css'
import { SITE_CONFIG } from '@/config/site'

const NAV_LINKS = [
  { href: '/', label: 'Home' },
  { href: '/blog', label: 'Blog' },
  { href: '/about', label: 'About' },
] as const

export default function Footer() {
  const hostname = new URL(SITE_CONFIG.url).hostname
  const emailHref = `mailto:${SITE_CONFIG.contact.email}?subject=${encodeURIComponent(SITE_CONFIG.contact.defaultEmailSubject)}`

  return (
    <footer className={styles.footer}>
      <div className="container">
        <div className={styles.footerContent}>
          <nav className={styles.navLinks} aria-label="Footer navigation">
            {NAV_LINKS.map((item) => (
              <Link key={item.href} href={item.href} className={styles.navLink}>
                {item.label}
              </Link>
            ))}
          </nav>

          <div className={styles.socialLinks} aria-label="Social and contact">
            <a
              href={SITE_CONFIG.social.github}
              className={styles.socialLink}
              target="_blank"
              rel="noopener noreferrer"
            >
              GitHub
            </a>
            <a
              href={SITE_CONFIG.social.linkedin}
              className={styles.socialLink}
              target="_blank"
              rel="noopener noreferrer"
            >
              LinkedIn
            </a>
            <a href={emailHref} className={styles.socialLink}>
              Email
            </a>
          </div>

          <div className={styles.colophon}>
            <span>
              © {new Date().getFullYear()} {hostname}
            </span>
            <span className={styles.dot} aria-hidden="true">
              ·
            </span>
            <a href="/rss.xml" className={styles.metaLink}>
              RSS
            </a>
            <span className={styles.dot} aria-hidden="true">
              ·
            </span>
            <a href="/llms.txt" className={styles.metaLink}>
              llms.txt
            </a>
          </div>
        </div>
      </div>
    </footer>
  )
}
