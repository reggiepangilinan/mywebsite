import type { Metadata } from 'next'
import { SITE_CONFIG } from '@/config/site'
import { getMetadataAssetBaseUrl } from '@/lib/seo'

const assetBaseUrl = getMetadataAssetBaseUrl()

export const metadata: Metadata = {
  title: `About ${SITE_CONFIG.name} — Engineering Leader`,
  description:
    'Engineering leadership journey, technical skills, and enterprise experience across React, Next.js, TypeScript, and Azure.',

  openGraph: {
    title: `About ${SITE_CONFIG.name} — Engineering Leader`,
    description:
      'Engineering leader delivering scalable web platforms with React, Next.js, TypeScript, and Azure.',
    url: `${SITE_CONFIG.url}/about`,
    images: [
      {
        url: `${assetBaseUrl}${SITE_CONFIG.images.ogDefault}`,
        width: 1200,
        height: 630,
        alt: `About ${SITE_CONFIG.name}`,
        type: 'image/png',
      },
    ],
  },

  twitter: {
    card: 'summary_large_image',
    title: `About ${SITE_CONFIG.name} — Engineering Leader`,
    description:
      'Engineering leader delivering scalable web platforms with React, Next.js, TypeScript, and Azure.',
    images: [`${assetBaseUrl}${SITE_CONFIG.images.ogDefault}`],
  },

  alternates: {
    canonical: `${SITE_CONFIG.url}/about`,
  },
}

export default function AboutLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return children
}
