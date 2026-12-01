'use client'

import { useEffect, useRef, useState } from 'react'
import Image from 'next/image'
import Link from 'next/link'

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

// Static blur placeholder to avoid hydration issues
const STATIC_BLUR_DATA_URL =
  'data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAYEBQYFBAYGBQYHBwYIChAKCgkJChQODwwQFxQYGBcUFhYaHSUfGhsjHBYWICwgIyYnKSopGR8tMC0oMCUoKSj/2wBDAQcHBwoIChMKChMoGhYaKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCj/wAARCAAIAAoDASIAAhEBAxEB/8QAFQABAQAAAAAAAAAAAAAAAAAAAAv/xAAhEAACAQMDBQAAAAAAAAAAAAABAgMABAUGIWGRkrHB0f/EABUBAQEAAAAAAAAAAAAAAAAAAAMF/8QAGhEAAgIDAAAAAAAAAAAAAAAAAAECEgMRkf/aAAwDAQACEQMRAD8AltJagyeH0AthI5xdrLcNM91BF5pX2HaH9bcfaSXWGaRmknyJckliyjqTzSlT54b6bk+h0R//2Q=='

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

  // Optimize Contentful image URL for blog list
  const optimizedSrc = src.includes('ctfassets.net')
    ? `${src}?w=${Math.min(width, 1200)}&h=${Math.min(height, 750)}&fit=fill&f=center&q=80&fm=webp`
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
    <Link href={href} className={linkClassName} aria-label={alt}>
      <Image
        ref={imgRef}
        src={finalSrc}
        alt={alt}
        width={width}
        height={height}
        className={`${className ?? ''} ${isLoaded ? 'loaded' : ''}`.trim()}
        sizes={sizes}
        placeholder="blur"
        blurDataURL={disableOptimization ? undefined : STATIC_BLUR_DATA_URL}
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
        }}
      />
    </Link>
  )
}
