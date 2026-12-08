import Image from 'next/image'
import { optimizeContentfulImage } from '@/lib/contentful-image-optimizer'

interface EmbeddedImageProps {
  src: string
  alt: string
  width: number
  height: number
  className?: string
  sizes?: string
}

/**
 * Pure Server Component for Contentful RichText embedded images.
 * Applies Contentful CDN WebP transforms without adding client JS or localStorage overhead.
 */
export default function EmbeddedImage({
  src,
  alt,
  width,
  height,
  className,
  sizes,
}: EmbeddedImageProps) {
  const optimizedSrc = src.includes('ctfassets.net')
    ? optimizeContentfulImage(src, {
        width: Math.min(width, 1200),
        quality: 85,
        format: 'webp',
      })
    : src

  return (
    <Image
      src={optimizedSrc}
      alt={alt}
      width={width}
      height={height}
      className={className}
      sizes={sizes}
      unoptimized
    />
  )
}
