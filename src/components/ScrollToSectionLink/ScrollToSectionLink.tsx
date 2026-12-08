'use client'

import type { ReactNode } from 'react'

interface ScrollToSectionLinkProps {
  targetId: string
  className?: string
  children: ReactNode
}

export default function ScrollToSectionLink({
  targetId,
  className,
  children,
}: ScrollToSectionLinkProps) {
  return (
    <a
      href={`#${targetId}`}
      className={className}
      onClick={(e) => {
        const target = document.getElementById(targetId)
        if (!target) return
        e.preventDefault()
        const prefersReducedMotion = window.matchMedia(
          '(prefers-reduced-motion: reduce)'
        ).matches
        target.scrollIntoView({
          behavior: prefersReducedMotion ? 'auto' : 'smooth',
        })
      }}
    >
      {children}
    </a>
  )
}
