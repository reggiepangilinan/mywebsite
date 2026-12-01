'use client'

import { useEffect, useRef, useState } from 'react'

export function useScrollAnimation(threshold = 0.1, rootMargin = '0px') {
  const [isVisible, setIsVisible] = useState(false)
  const ref = useRef<HTMLElement>(null)

  useEffect(() => {
    const currentRef = ref.current

    // Check if we're on a small mobile device and should skip animations
    const isSmallMobile =
      typeof window !== 'undefined' && window.innerWidth <= 375

    if (isSmallMobile) {
      // On very small screens, just show content immediately
      const immediateTimer = setTimeout(() => {
        setIsVisible(true)
      }, 0)
      return () => clearTimeout(immediateTimer)
    }

    // Check if this is an individual blog post page with images (not blog list)
    const isBlogPost =
      typeof window !== 'undefined' &&
      window.location.pathname.includes('/blog/') &&
      !window.location.pathname.includes('/blog/page/') &&
      window.location.pathname !== '/blog' && // Exclude blog list page
      window.location.pathname.split('/').length > 3 // Ensure it's a specific post like /blog/post-slug

    // Enhanced detection for images that might still be loading
    const hasImageElements =
      currentRef &&
      (currentRef.querySelector('img[src]') ||
        currentRef.querySelector('[class*="image"]') ||
        currentRef.querySelector('[class*="Image"]'))

    // Use more refined settings for blog posts with images - faster and more responsive
    const effectiveThreshold =
      isBlogPost && hasImageElements
        ? 0.01 // Much more sensitive for immediate triggering
        : typeof window !== 'undefined' && window.innerWidth <= 768
          ? 0.05
          : threshold
    const effectiveRootMargin =
      isBlogPost && hasImageElements
        ? '200px' // Even larger margin for earlier trigger
        : typeof window !== 'undefined' && window.innerWidth <= 768
          ? '-50px'
          : rootMargin

    // Adaptive backup timer based on image loading - much faster for better UX
    const backupTimer =
      isBlogPost && hasImageElements
        ? setTimeout(() => {
            setIsVisible(true)
          }, 400) // Reduced from 1200ms to 400ms for faster perceived performance
        : null

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          if (backupTimer) clearTimeout(backupTimer)
          setIsVisible(true)
          // Once visible, stop observing to prevent re-triggering
          if (currentRef) {
            observer.unobserve(currentRef)
          }
        }
      },
      {
        threshold: effectiveThreshold,
        rootMargin: effectiveRootMargin,
      }
    )

    if (currentRef) {
      observer.observe(currentRef)
    }

    return () => {
      if (backupTimer) clearTimeout(backupTimer)
      if (currentRef) {
        observer.unobserve(currentRef)
      }
    }
  }, [threshold, rootMargin])

  return { ref, isVisible }
}
