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
        <div className={styles.inner}>
          <div className={styles.primaryRow}>
            <nav className={styles.navLinks} aria-label="Footer navigation">
              {NAV_LINKS.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  className={styles.footerLink}
                >
                  {item.label}
                </Link>
              ))}
            </nav>

            <div className={styles.socialLinks} aria-label="Social and contact">
              <a
                href={SITE_CONFIG.social.github}
                className={styles.footerLink}
                target="_blank"
                rel="noopener noreferrer"
              >
                <span>GitHub</span>
                <span className={styles.externalArrow} aria-hidden="true">
                  ↗
                </span>
              </a>
              <a
                href={SITE_CONFIG.social.linkedin}
                className={styles.footerLink}
                target="_blank"
                rel="noopener noreferrer"
              >
                <span>LinkedIn</span>
                <span className={styles.externalArrow} aria-hidden="true">
                  ↗
                </span>
              </a>
              <a href={emailHref} className={styles.footerLink}>
                <span>Email</span>
              </a>
            </div>
          </div>

          <div className={styles.metaRow}>
            <p className={styles.copyright}>
              © {new Date().getFullYear()} {hostname}
            </p>
            <div className={styles.feedLinks} aria-label="Site feeds">
              <a href="/rss.xml" className={styles.metaLink}>
                RSS
              </a>
              <span className={styles.metaDot} aria-hidden="true">
                ·
              </span>
              <a href="/llms.txt" className={styles.metaLink}>
                llms.txt
              </a>
            </div>
          </div>
        </div>
      </div>
    </footer>
  )
}
