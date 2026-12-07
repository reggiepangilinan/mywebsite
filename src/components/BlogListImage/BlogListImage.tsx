'use client'

import { useEffect, useRef, useState } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import styles from './BlogListImage.module.css'

interface BlogListImageProps {
  src: string
  alt: string
  href: string
  className?: string
  linkClassName?: string
  width?: number
  height?: number
  sizes?: string
  priority?: boolean
}

export default function BlogListImage({
  src,
  alt,
  href,
  className,
  linkClassName,
  width = 800,
  height = 500,
  sizes = '(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 560px',
  priority = false,
}: BlogListImageProps) {
  const imgRef = useRef<HTMLImageElement | null>(null)
  const [isLoaded, setIsLoaded] = useState(false)
  const [hasError, setHasError] = useState(false)

  // Optimize Contentful image URL preserving natural aspect ratio (no cropping)
  const optimizedSrc = src.includes('ctfassets.net')
    ? `${src}?w=${Math.min(width, 1200)}&q=85&fm=webp`
    : src

  // Fallback to original if optimization fails
  const [useOriginal, setUseOriginal] = useState(false)
  const [disableOptimization, setDisableOptimization] = useState(false)
  const finalSrc = useOriginal ? src : optimizedSrc

  // Sync loaded state for cached images that finish before hydration
  useEffect(() => {
    const img = imgRef.current
    if (img && img.complete && img.naturalWidth > 0) {
      setIsLoaded(true)
    }
  }, [finalSrc])

  if (hasError) {
    return (
      <Link href={href} className={linkClassName ?? className}>
        <div
          style={{
            width: '100%',
            height: '100%',
            minHeight: '160px',
            backgroundColor: 'var(--color-bg-secondary)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: 'var(--color-text-muted)',
          }}
        >
          <div style={{ textAlign: 'center' }}>
            <div style={{ fontSize: '0.875rem' }}>Image unavailable</div>
          </div>
        </div>
      </Link>
    )
  }

  return (
    <Link
      href={href}
      className={`${styles.linkWrapper} ${linkClassName ?? ''}`.trim()}
      aria-label={alt}
    >
      {!isLoaded && <span className={styles.skeleton} aria-hidden="true" />}
      <Image
        ref={imgRef}
        src={finalSrc}
        alt={alt}
        width={width}
        height={height}
        className={`${styles.image} ${isLoaded ? styles.imageLoaded : ''} ${className ?? ''}`.trim()}
        sizes={sizes}
        unoptimized={disableOptimization}
        priority={priority}
        loading={priority ? undefined : 'lazy'}
        onLoad={() => setIsLoaded(true)}
        onError={() => {
          if (!useOriginal) {
            setUseOriginal(true)
          } else if (!disableOptimization) {
            setDisableOptimization(true)
            setUseOriginal(false)
          } else {
            setHasError(true)
          }
        }}
        style={{
          objectFit: 'cover',
          objectPosition: 'center',
        }}
      />
    </Link>
  )
}
