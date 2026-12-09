import { Metadata } from 'next'
import { CURRENT_ROLE } from '@/app/about/experience-data'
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

/**
 * Truncate text cleanly at a word boundary to fit within SEO/social character limits.
 */
function truncateAtWord(text: string, maxLength: number): string {
  const normalized = text.replace(/\s+/g, ' ').trim()
  if (normalized.length <= maxLength) return normalized
  const slice = normalized.slice(0, maxLength - 1)
  const lastSpace = slice.lastIndexOf(' ')
  const cut = lastSpace > maxLength * 0.6 ? slice.slice(0, lastSpace) : slice
  return `${cut.replace(/[.,;:\-–—]+$/, '').trim()}…`
}

/**
 * Resolve asset base URL: uses Netlify DEPLOY_PRIME_URL on deploy previews so
 * social/meta-tag inspectors can validate preview OG images before merging.
 */
export function getMetadataAssetBaseUrl(): string {
  if (
    process.env.CONTEXT === 'deploy-preview' &&
    process.env.DEPLOY_PRIME_URL
  ) {
    return process.env.DEPLOY_PRIME_URL
  }
  return SITE_CONFIG.url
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
  const assetBaseUrl = getMetadataAssetBaseUrl()
  const defaultImage = joinUrl(assetBaseUrl, SITE_CONFIG.images.ogDefault)

  // Keep page/OG/Twitter titles within the 60-char SEO & social sweet spot
  const rawTitle = title ? title.replace(/\s+/g, ' ').trim() : ''
  const withBrand = rawTitle
    ? `${rawTitle} | ${SITE_CONFIG.name}`
    : SITE_CONFIG.name
  const pageTitle =
    withBrand.length <= 60
      ? withBrand
      : truncateAtWord(rawTitle || SITE_CONFIG.name, 60)

  const rawDescription = description || SITE_CONFIG.description
  const metaDescription = truncateAtWord(rawDescription, 155)
  const socialDescription = truncateAtWord(rawDescription, 125)
  const pageUrl = url ? joinUrl(baseUrl, url) : baseUrl

  // Handle external image URLs (e.g., from Contentful CDN) vs local static assets
  const pageImage = image
    ? image.startsWith('http')
      ? image
      : joinUrl(assetBaseUrl, image)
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
    description: metaDescription,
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
      description: socialDescription,
      images: [
        {
          url: pageImage,
          width: 1200,
          height: 630,
          alt: pageTitle,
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
      description: socialDescription,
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

    // Additional structured data (only emit article:* meta tags on article pages)
    ...(type === 'article' && {
      other: {
        'article:author': author || SITE_CONFIG.author,
        ...(publishDate && { 'article:published_time': publishDate }),
      },
    }),
  }
}

// JSON-LD structured data helpers
export function generateBlogPostJsonLd({
  title,
  description,
  author,
  publishDate,
  modifiedDate,
  url,
  image,
  tags,
}: {
  title: string
  description: string
  author: string
  publishDate: string
  modifiedDate?: string
  url: string
  image?: string
  tags?: string[]
}) {
  const fullUrl = joinUrl(SITE_CONFIG.url, url)

  return {
    '@context': 'https://schema.org',
    '@type': 'BlogPosting',
    mainEntityOfPage: {
      '@type': 'WebPage',
      '@id': fullUrl,
    },
    headline: title,
    description,
    author: {
      '@type': 'Person',
      name: author,
      url: SITE_CONFIG.url,
      sameAs: [SITE_CONFIG.social.github, SITE_CONFIG.social.linkedin],
    },
    publisher: {
      '@type': 'Person',
      name: SITE_CONFIG.author,
      url: SITE_CONFIG.url,
    },
    datePublished: publishDate,
    dateModified: modifiedDate || publishDate,
    url: fullUrl,
    ...(tags && tags.length > 0 && { keywords: tags.join(', ') }),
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
    image: joinUrl(SITE_CONFIG.url, SITE_CONFIG.images.profile),
    sameAs: [SITE_CONFIG.social.github, SITE_CONFIG.social.linkedin],
    jobTitle: 'Engineering Leader & Full Stack Developer',
    knowsAbout: [...SITE_CONFIG.keywords],
    worksFor: {
      '@type': 'Organization',
      name: CURRENT_ROLE.company,
    },
  }
}

export function generateWebSiteJsonLd() {
  return {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    name: SITE_CONFIG.name,
    url: SITE_CONFIG.url,
    description: SITE_CONFIG.description,
    author: {
      '@type': 'Person',
      name: SITE_CONFIG.author,
      url: SITE_CONFIG.url,
    },
    potentialAction: {
      '@type': 'SearchAction',
      target: {
        '@type': 'EntryPoint',
        urlTemplate: `${joinUrl(SITE_CONFIG.url, '/blog')}?q={search_term_string}`,
      },
      'query-input': 'required name=search_term_string',
    },
  }
}
