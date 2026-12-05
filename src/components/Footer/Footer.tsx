import Link from 'next/link'
import styles from './Footer.module.css'
import { SITE_CONFIG } from '@/config/site'

const NAV_LINKS = [
  { href: '/', label: 'Home' },
  { href: '/blog', label: 'Blog' },
  { href: '/about', label: 'About' },
] as const

function ArrowUpRightIcon({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      width="12"
      height="12"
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
  )
}

function ArrowUpIcon({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      width="12"
      height="12"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M12 19V5" />
      <path d="M6 11l6-6 6 6" />
    </svg>
  )
}

export default function Footer() {
  const hostname = new URL(SITE_CONFIG.url).hostname
  const emailHref = `mailto:${SITE_CONFIG.contact.email}?subject=${encodeURIComponent(SITE_CONFIG.contact.defaultEmailSubject)}`

  return (
    <footer className={styles.footer}>
      <div className="container">
        <div className={styles.grid}>
          <div className={styles.brandBlock}>
            <Link href="/" className={styles.brandName}>
              {SITE_CONFIG.name}
            </Link>
            <p className={styles.role}>
              Engineering Leader &amp; Full Stack Developer building scalable
              web platforms.
            </p>
          </div>

          <div className={styles.columns}>
            <nav className={styles.column} aria-label="Footer navigation">
              <span className={styles.columnHeading}>Index</span>
              <ul className={styles.linkList}>
                {NAV_LINKS.map((item) => (
                  <li key={item.href}>
                    <Link href={item.href} className={styles.footerLink}>
                      {item.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>

            <div className={styles.column} aria-label="Social and contact">
              <span className={styles.columnHeading}>Connect</span>
              <ul className={styles.linkList}>
                <li>
                  <a
                    href={SITE_CONFIG.social.github}
                    className={styles.footerLink}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    <span>GitHub</span>
                    <ArrowUpRightIcon className={styles.arrow} />
                  </a>
                </li>
                <li>
                  <a
                    href={SITE_CONFIG.social.linkedin}
                    className={styles.footerLink}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    <span>LinkedIn</span>
                    <ArrowUpRightIcon className={styles.arrow} />
                  </a>
                </li>
                <li>
                  <a href={emailHref} className={styles.footerLink}>
                    <span>Email</span>
                  </a>
                </li>
              </ul>
            </div>
          </div>
        </div>

        <div className={styles.baseline}>
          <p className={styles.copyright}>
            © {new Date().getFullYear()} {hostname}
          </p>
          <div className={styles.baselineLinks}>
            <a href="/rss.xml" className={styles.baselineLink}>
              RSS
            </a>
            <span className={styles.dot} aria-hidden="true">
              ·
            </span>
            <a href="#main-content" className={styles.baselineLink}>
              <span>Back to top</span>
              <ArrowUpIcon className={styles.upArrow} />
            </a>
          </div>
        </div>
      </div>
    </footer>
  )
}
