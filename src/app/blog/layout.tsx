import { Metadata } from 'next'
import { SITE_CONFIG } from '@/config/site'
import { getMetadataAssetBaseUrl } from '@/lib/seo'
import { joinUrl } from '@/lib/url-utils'

const assetBaseUrl = getMetadataAssetBaseUrl()
const blogUrl = joinUrl(SITE_CONFIG.url, '/blog')

export const metadata: Metadata = {
  title: `Blog — ${SITE_CONFIG.name}`,
  description: SITE_CONFIG.blog.description,
  alternates: {
    canonical: blogUrl,
  },
  openGraph: {
    title: `Blog — ${SITE_CONFIG.name}`,
    description: SITE_CONFIG.blog.description,
    url: blogUrl,
    images: [
      {
        url: `${assetBaseUrl}${SITE_CONFIG.images.ogDefault}`,
        width: 1200,
        height: 630,
        alt: `${SITE_CONFIG.name} — Blog`,
        type: 'image/png',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: `Blog — ${SITE_CONFIG.name}`,
    description: SITE_CONFIG.blog.description,
    images: [`${assetBaseUrl}${SITE_CONFIG.images.ogDefault}`],
  },
}

export default function BlogLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return <>{children}</>
}
