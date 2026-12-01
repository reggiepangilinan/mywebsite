import { Metadata } from 'next'
import { SITE_CONFIG } from '@/config/site'
import { joinUrl } from '@/lib/url-utils'

interface GenerateMetadataProps {
  title?: string
  description?: string
  keywords?: string[]
  author?: string
  publishDate?: string
  image?: string
  url?: string
  type?: 'website' | 'article'
}

export function generatePageMetadata({
  title,
  description,
  keywords = [],
  author,
  publishDate,
  image,
  url,
  type = 'website',
}: GenerateMetadataProps = {}): Metadata {
  const baseUrl = SITE_CONFIG.url
  const defaultImage = joinUrl(baseUrl, SITE_CONFIG.images.ogDefault)

  const pageTitle = title ? `${title} | ${SITE_CONFIG.name}` : SITE_CONFIG.name

  const pageDescription = description || SITE_CONFIG.description
  const pageUrl = url ? joinUrl(baseUrl, url) : baseUrl

  // Handle external image URLs (e.g., from Contentful CDN)
  const pageImage = image
    ? image.startsWith('http')
      ? image
      : joinUrl(baseUrl, image)
    : defaultImage

  const inferImageType = (imgUrl: string): string => {
    const lower = imgUrl.toLowerCase()
    if (
      lower.includes('fm=jpg') ||
      lower.includes('fm=jpeg') ||
      /\.jpe?g(\?|$)/.test(lower)
    ) {
      return 'image/jpeg'
    }
    if (lower.includes('fm=webp') || /\.webp(\?|$)/.test(lower)) {
      return 'image/webp'
    }
    return 'image/png'
  }

  const allKeywords = [...SITE_CONFIG.keywords, ...keywords]

  return {
    title: pageTitle,
    description: pageDescription,
    keywords: allKeywords,
    authors: [{ name: author || SITE_CONFIG.author }],
    creator: SITE_CONFIG.author,
    publisher: SITE_CONFIG.author,

    // Open Graph
    openGraph: {
      type,
      locale: 'en_US',
      url: pageUrl,
      siteName: SITE_CONFIG.name,
      title: pageTitle,
      description: pageDescription,
      images: [
        {
          url: pageImage,
          width: 1200,
          height: 630,
          alt: title || SITE_CONFIG.name,
          type: inferImageType(pageImage),
        },
      ],
      ...(type === 'article' && {
        article: {
          publishedTime: publishDate,
          authors: [author || SITE_CONFIG.author],
          ...(keywords.length > 0 && { tags: keywords }),
        },
      }),
    },

    // Twitter Card
    twitter: {
      card: 'summary_large_image',
      site: SITE_CONFIG.social.twitter,
      creator: SITE_CONFIG.social.twitter,
      title: pageTitle,
      description: pageDescription,
      images: [pageImage],
    },

    // Additional meta tags
    robots: {
      index: true,
      follow: true,
      googleBot: {
        index: true,
        follow: true,
        'max-video-preview': -1,
        'max-image-preview': 'large',
        'max-snippet': -1,
      },
    },

    // Canonical URL
    alternates: {
      canonical: pageUrl,
    },

    // Additional structured data
    other: {
      'article:author': author || SITE_CONFIG.author,
      ...(publishDate && { 'article:published_time': publishDate }),
    },
  }
}

// JSON-LD structured data helpers
export function generateBlogPostJsonLd({
  title,
  description,
  author,
  publishDate,
  url,
  image,
}: {
  title: string
  description: string
  author: string
  publishDate: string
  url: string
  image?: string
}) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BlogPosting',
    headline: title,
    description,
    author: {
      '@type': 'Person',
      name: author,
      url: SITE_CONFIG.url,
    },
    publisher: {
      '@type': 'Person',
      name: SITE_CONFIG.author,
      url: SITE_CONFIG.url,
    },
    datePublished: publishDate,
    dateModified: publishDate,
    url: joinUrl(SITE_CONFIG.url, url),
    ...(image && {
      image: {
        '@type': 'ImageObject',
        url: image.startsWith('http') ? image : joinUrl(SITE_CONFIG.url, image),
        width: 1200,
        height: 630,
      },
    }),
  }
}

export function generatePersonJsonLd() {
  return {
    '@context': 'https://schema.org',
    '@type': 'Person',
    name: SITE_CONFIG.author,
    url: SITE_CONFIG.url,
    sameAs: [SITE_CONFIG.social.github, SITE_CONFIG.social.linkedin],
    jobTitle: 'Engineering Leader & Full Stack Developer',
    worksFor: {
      '@type': 'Organization',
      name: 'Woolworths Group',
    },
  }
}
