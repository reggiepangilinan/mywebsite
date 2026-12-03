'use client'
import { useEffect } from 'react'
import { SITE_CONFIG } from '@/config/site'
import styles from './page.module.css'
import Image from 'next/image'
import Link from 'next/link'
import AnimatedSection from '@/components/AnimatedSection'
import { openSiteSearch } from '@/components/SiteSearchModal'

export default function Home() {
  useEffect(() => {
    const observerCallback = (entries: IntersectionObserverEntry[]) => {
      entries.forEach((entry, index) => {
        if (entry.isIntersecting) {
          setTimeout(() => {
            entry.target.classList.add(styles.featureVisible)
          }, index * 200)
        }
      })
    }

    const observer = new IntersectionObserver(observerCallback, {
      threshold: 0.1,
      rootMargin: '0px 0px -50px 0px',
    })

    const featureCards = document.querySelectorAll(`.${styles.feature}`)
    featureCards.forEach((card) => observer.observe(card))

    return () => observer.disconnect()
  }, [])

  return (
    <div className={styles.home}>
      <section className={styles.hero}>
        <div className="container">
          <div className={styles.heroContent}>
            <AnimatedSection delay={0}>
              <div className={styles.profileImage}>
                <Image
                  src={SITE_CONFIG.images.profile}
                  alt="Profile"
                  width={200}
                  height={200}
                  className={styles.avatar}
                />
              </div>
            </AnimatedSection>
            <AnimatedSection delay={200}>
              <h1 className={styles.title}>
                <span className={styles.titleText}>
                  Hi, I&apos;m Reggie&nbsp;
                  <span className={styles.wave}>👋</span>
                </span>
              </h1>
            </AnimatedSection>
            <AnimatedSection delay={400}>
              <p className={styles.subtitle}>
                Engineering Leadership & Full Stack Development. I build
                scalable solutions for the web.
              </p>
            </AnimatedSection>
            <AnimatedSection delay={600}>
              <div className={styles.buttonGroup}>
                <Link
                  href="/blog"
                  className={`${styles.button} ${styles.primary}`}
                >
                  Read My Blog
                </Link>
                <Link
                  href="/about"
                  className={`${styles.button} ${styles.secondary}`}
                >
                  About Me
                </Link>
              </div>
            </AnimatedSection>
          </div>
        </div>
      </section>

      <section className={styles.features}>
        <div className="container">
          <AnimatedSection delay={800}>
            <h2 className={styles.featuresHeading}>
              <span className={styles.text}>What I Do</span>
              <span className={styles.emoji}>🤝</span>
            </h2>
          </AnimatedSection>
          <div className={styles.featuresGrid}>
            <div className={styles.feature}>
              <h3 className={styles.featureTitle}>Hands-on</h3>
              <p className={styles.featureText}>
                Building modern web applications with .NET Stack, React,
                Next.js, Azure and AI Tools
              </p>
            </div>
            <div className={styles.feature}>
              <h3 className={styles.featureTitle}>Technical Leadership</h3>
              <p className={styles.featureText}>
                Leading teams to deliver high-quality, scalable software
                solutions
              </p>
            </div>
            <div className={styles.feature}>
              <h3 className={styles.featureTitle}>Problem Solving</h3>
              <p className={styles.featureText}>
                Strategize and implement solutions to help businesses achieve
                their goals
              </p>
            </div>
          </div>

          <div className={styles.askAiRow}>
            <button
              type="button"
              className={styles.askAiPill}
              onClick={() => openSiteSearch()}
            >
              <span className={styles.askAiPillInner}>
                <svg
                  className={styles.askAiSparkle}
                  viewBox="0 0 24 24"
                  fill="currentColor"
                  aria-hidden="true"
                >
                  <path d="M12 2l2.1 6.2L20 10.3l-5.9 2.1L12 18.6l-2.1-6.2L4 10.3l5.9-2.1L12 2z" />
                </svg>
                <span>Curious about my background or articles? Ask AI</span>
                <span className={styles.askAiArrow} aria-hidden="true">
                  →
                </span>
              </span>
            </button>
          </div>
        </div>
      </section>
    </div>
  )
}
