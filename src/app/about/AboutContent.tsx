'use client'

import { useEffect } from 'react'
import Image from 'next/image'
import styles from './about.module.css'
import { skillsData, keySkillsData } from './skills-data'
import { experienceData } from './experience-data'
import AnimatedSection from '@/components/AnimatedSection'
import PrimaryButton from '@/components/PrimaryButton'
import { openSiteSearch } from '@/components/SiteSearchModal'
import { SITE_CONFIG } from '@/config/site'

// Utility function to convert subject to URL-friendly format
const createMailtoUrl = (email: string, subject: string): string => {
  const encodedSubject = encodeURIComponent(subject)
  return `mailto:${email}?subject=${encodedSubject}`
}

interface AboutContentProps {
  isOpenToWork: boolean
}

export default function AboutContent({ isOpenToWork }: AboutContentProps) {
  useEffect(() => {
    // Force visibility on ultra-small screens
    const forceVisibilityOnSmallScreens = () => {
      if (window.innerWidth <= 375) {
        const experienceElements = document.querySelectorAll(
          '[class*="experienceWrapper"], [class*="experienceSection"], [class*="experienceList"], [class*="experienceItem"]'
        )
        experienceElements.forEach((element) => {
          const htmlElement = element as HTMLElement
          htmlElement.style.opacity = '1'
          htmlElement.style.transform = 'none'
          htmlElement.style.visibility = 'visible'
          htmlElement.style.display = 'block'
        })
      }
    }

    forceVisibilityOnSmallScreens()
    window.addEventListener('resize', forceVisibilityOnSmallScreens)

    // Also force after a short delay to ensure DOM is ready
    setTimeout(forceVisibilityOnSmallScreens, 100)

    return () =>
      window.removeEventListener('resize', forceVisibilityOnSmallScreens)
  }, [])

  return (
    <div className={styles.about}>
      <div className="container">
        <div className={styles.introSection}>
          <div className={styles.content}>
            <AnimatedSection delay={0}>
              <figure className={styles.aboutPhotoFigure}>
                <Image
                  src={SITE_CONFIG.images.aboutPhoto}
                  alt={SITE_CONFIG.name}
                  width={1600}
                  height={2134}
                  sizes="(max-width: 768px) 100vw, 440px"
                  className={styles.aboutPhoto}
                  priority
                />
              </figure>
            </AnimatedSection>

            <AnimatedSection delay={120}>
              <h1 className={styles.title}>About Me</h1>
            </AnimatedSection>

            <AnimatedSection delay={200}>
              <p className={styles.intro}>
                A seasoned engineering leader delivering performant, scalable,
                and user-centric digital platforms across enterprise
                environments. Drives architecture design and modernisation for
                high-traffic web ecosystems with a strong focus on SEO,
                accessibility, and modular design. Collaborates
                cross-functionally with business, product, and design teams to
                ensure alignment between technology execution and strategic
                goals. Trusted for mentoring engineering teams and uplifting
                code quality across diverse tech stacks.
              </p>
            </AnimatedSection>

            <AnimatedSection delay={300}>
              <div className={styles.contactSection}>
                <PrimaryButton
                  href={createMailtoUrl(
                    SITE_CONFIG.contact.email,
                    SITE_CONFIG.contact.defaultEmailSubject
                  )}
                  icon={
                    <svg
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
                        d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"
                      />
                    </svg>
                  }
                >
                  Drop me a message
                </PrimaryButton>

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
                    <span>Ask AI more about me</span>
                  </span>
                </button>
              </div>
            </AnimatedSection>
          </div>
        </div>

        <div className={styles.content}>
          {isOpenToWork && (
            <AnimatedSection delay={400}>
              <div className={styles.openToWorkSection}>
                <div className={styles.openToWorkContent}>
                  <div className={styles.openToWorkIndicator}>
                    <div className={styles.statusDot}></div>

                    <span className={styles.statusText}>Open to Work</span>
                    <span className={styles.statusEmoji}>🤝</span>
                  </div>
                  <p className={styles.openToWorkMessage}>
                    Currently seeking new opportunities in software engineering
                    leadership roles.
                  </p>
                </div>
              </div>
            </AnimatedSection>
          )}

          {isOpenToWork && (
            <AnimatedSection delay={500}>
              <div className={styles.keySkillsSection}>
                <h2 className={styles.sectionTitle}>
                  <span className={styles.emoji}>🎯</span>
                  <span className={styles.titleText}>Key Skills</span>
                </h2>
                <div className={styles.keySkillsGrid}>
                  {keySkillsData.map((skill, index) => (
                    <div key={index} className={styles.keySkillCard}>
                      <h3 className={styles.keySkillTitle}>{skill.title}</h3>
                      <p className={styles.keySkillDescription}>
                        {skill.description}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            </AnimatedSection>
          )}

          {isOpenToWork && (
            <AnimatedSection delay={600}>
              <div className={styles.skillsSection}>
                <h2 className={styles.sectionTitle}>
                  <span className={styles.emoji}>⚡️</span>
                  <span className={styles.titleText}>Tech Stack</span>
                </h2>
                <div className={styles.skillsGrid}>
                  {Object.entries(skillsData).map(([category, skills]) => (
                    <div key={category} className={styles.skillCategory}>
                      <h3 className={styles.categoryTitle}>{category}</h3>
                      <ul className={styles.skillList}>
                        {skills.map((skill, index) => (
                          <li key={index}>{skill}</li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </div>
              </div>
            </AnimatedSection>
          )}

          {isOpenToWork && (
            <AnimatedSection delay={700}>
              <div className={styles.experienceWrapper}>
                <div className={styles.experienceSection}>
                  <h2 className={styles.sectionTitle}>
                    <span className={styles.emoji}>📋</span>
                    <span className={styles.titleText}>Recent Experience</span>
                  </h2>
                  <div className={styles.experienceList}>
                    {experienceData.map((exp, index) => (
                      <div key={index} className={styles.experienceItem}>
                        <div className={styles.experienceHeader}>
                          <div className={styles.experienceMainInfo}>
                            {exp.companyLogo && (
                              <div className={styles.companyLogo}>
                                <Image
                                  src={exp.companyLogo}
                                  alt={`${exp.company} logo`}
                                  width={48}
                                  height={48}
                                  unoptimized={true}
                                  className={styles.companyLogoImage}
                                />
                              </div>
                            )}
                            <div className={styles.experienceInfo}>
                              <h3 className={styles.experienceTitle}>
                                {exp.title}
                              </h3>
                              <h4 className={styles.experienceCompany}>
                                {exp.company}
                              </h4>
                            </div>
                          </div>
                          <div className={styles.experienceMeta}>
                            <span className={styles.experiencePeriod}>
                              {exp.period}
                            </span>
                            <span className={styles.experienceLocation}>
                              {exp.location}
                            </span>
                          </div>
                        </div>
                        <p className={styles.experienceDescription}>
                          {exp.description}
                        </p>
                        <ul className={styles.achievementsList}>
                          {exp.achievements.map((achievement, idx) => (
                            <li key={idx} className={styles.achievementItem}>
                              {achievement}
                            </li>
                          ))}
                        </ul>
                      </div>
                    ))}
                  </div>
                  <div className={styles.downloadSection}>
                    <PrimaryButton
                      href="/CV - REGGIE PANGILINAN 2025.pdf"
                      download="Reggie_Pangilinan_Resume.pdf"
                      target="_blank"
                      rel="noopener noreferrer"
                      icon={
                        <svg
                          fill="none"
                          stroke="currentColor"
                          viewBox="0 0 24 24"
                          xmlns="http://www.w3.org/2000/svg"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth={2}
                            d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
                          />
                        </svg>
                      }
                    >
                      Download Full Resume
                    </PrimaryButton>
                  </div>
                </div>
              </div>
            </AnimatedSection>
          )}
        </div>
      </div>
    </div>
  )
}
