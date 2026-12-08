import Image from 'next/image'
import Link from 'next/link'
import { SITE_CONFIG } from '@/config/site'
import AnimatedSection from '@/components/AnimatedSection'
import ScrollToSectionLink from '@/components/ScrollToSectionLink'
import styles from './page.module.css'

const FOCUS_AREAS = [
  {
    index: '01',
    title: 'Hands-on',
    description:
      'Building modern web applications with .NET Stack, React, Next.js, Azure and AI Tools.',
  },
  {
    index: '02',
    title: 'Technical Leadership',
    description:
      'Leading teams to deliver high-quality, scalable software solutions.',
  },
  {
    index: '03',
    title: 'Problem Solving',
    description:
      'Strategize and implement solutions to help businesses achieve their goals.',
  },
] as const

export default function Home() {
  return (
    <div className={styles.home}>
      <section className={styles.hero}>
        <div className="container">
          <div className={styles.heroContent}>
            <AnimatedSection delay={0}>
              <p className={styles.eyebrow}>
                Sydney, Australia · Engineering Leadership
              </p>
            </AnimatedSection>

            <AnimatedSection delay={80}>
              <figure className={styles.heroFigure}>
                <Image
                  src={SITE_CONFIG.images.heroPhoto}
                  alt={SITE_CONFIG.name}
                  width={1600}
                  height={2135}
                  sizes="(max-width: 768px) 100vw, 720px"
                  priority
                  className={styles.heroPhoto}
                />
              </figure>
            </AnimatedSection>

            <AnimatedSection delay={160}>
              <h1 className={styles.title}>
                <span className={styles.titleLine}>
                  Hi, I&apos;m Reggie&nbsp;
                  <span className={styles.wave} aria-hidden="true">
                    👋
                  </span>
                </span>
                <span className={styles.titleLine}>
                  I build scalable web platforms.
                </span>
              </h1>
            </AnimatedSection>

            <AnimatedSection delay={240}>
              <p className={styles.subtitle}>
                Engineering Leader &amp; Full Stack Developer focused on modern
                web architecture, high-performing teams, and practical software
                delivery.
              </p>
            </AnimatedSection>

            <AnimatedSection delay={320}>
              <div className={styles.buttonGroup}>
                <ScrollToSectionLink
                  targetId="what-i-do"
                  className={`${styles.button} ${styles.primary}`}
                >
                  <span>What I Do</span>
                  <span aria-hidden="true">↓</span>
                </ScrollToSectionLink>
                <Link
                  href="/blog"
                  className={`${styles.button} ${styles.secondary}`}
                >
                  <span>Read My Blog</span>
                  <span aria-hidden="true">→</span>
                </Link>
              </div>
            </AnimatedSection>
          </div>
        </div>
      </section>

      <section id="what-i-do" className={styles.features}>
        <div className="container">
          <div className={styles.featuresInner}>
            <div className={styles.featuresHeader}>
              <h2 className={styles.featuresHeading}>What I Do</h2>
              <p className={styles.featuresLead}>
                Architecture, technical leadership, and hands-on web delivery.
              </p>
            </div>

            <div className={styles.featuresList}>
              {FOCUS_AREAS.map((item, idx) => (
                <AnimatedSection key={item.index} delay={idx * 120}>
                  <article className={styles.feature}>
                    <span className={styles.featureIndex} aria-hidden="true">
                      {item.index}
                    </span>
                    <div>
                      <h3 className={styles.featureTitle}>{item.title}</h3>
                      <p className={styles.featureText}>{item.description}</p>
                    </div>
                  </article>
                </AnimatedSection>
              ))}
            </div>

            <div className={styles.featuresFooter}>
              <Link href="/about" className={styles.exitLink}>
                <span>More about me</span>
                <span aria-hidden="true">→</span>
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  )
}
