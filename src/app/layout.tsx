import type { Metadata } from 'next'
import { Inter, Roboto } from 'next/font/google'
import './globals.css'
import Header from '@/components/Header'
import Footer from '@/components/Footer'
import { ThemeProvider } from '@/components/ThemeProvider'
import { ErrorBoundary } from '@/components/ErrorBoundary'
import SkipLink from '@/components/SkipLink'
import { SITE_CONFIG } from '@/config/site'
import {
  generatePersonJsonLd,
  generateWebSiteJsonLd,
  getMetadataAssetBaseUrl,
} from '@/lib/seo'

const inter = Inter({
  subsets: ['latin'],
  display: 'swap',
  variable: '--font-inter',
})

const roboto = Roboto({
  weight: ['300', '400', '500', '700', '900'],
  subsets: ['latin'],
  display: 'swap',
  variable: '--font-roboto',
})

const assetBaseUrl = getMetadataAssetBaseUrl()
const personJsonLd = generatePersonJsonLd()
const webSiteJsonLd = generateWebSiteJsonLd()

export const metadata: Metadata = {
  title: `${SITE_CONFIG.name} — Engineering Leader & Developer`,
  description: `Portfolio and technical blog of ${SITE_CONFIG.name} — Engineering Leader & Full Stack Developer building scalable web apps with React, Next.js, and Azure.`,
  keywords: [...SITE_CONFIG.keywords],
  authors: [{ name: SITE_CONFIG.author }],
  creator: SITE_CONFIG.author,
  publisher: SITE_CONFIG.author,

  // Open Graph metadata for social sharing
  openGraph: {
    type: 'website',
    locale: 'en_US',
    url: SITE_CONFIG.url,
    siteName: SITE_CONFIG.name,
    title: `${SITE_CONFIG.name} — Engineering Leader & Developer`,
    description:
      'Engineering Leader & Full Stack Developer building scalable web platforms with React, Next.js, TypeScript, and Azure.',
    images: [
      {
        url: `${assetBaseUrl}${SITE_CONFIG.images.ogDefault}`,
        width: 1200,
        height: 630,
        alt: `${SITE_CONFIG.name} — Engineering Leader & Full Stack Developer`,
        type: 'image/png',
      },
    ],
  },

  // Twitter Card metadata
  twitter: {
    card: 'summary_large_image',
    site: SITE_CONFIG.social.twitter,
    creator: SITE_CONFIG.social.twitter,
    title: `${SITE_CONFIG.name} — Engineering Leader & Developer`,
    description:
      'Engineering Leader & Full Stack Developer building scalable web platforms with React, Next.js, TypeScript, and Azure.',
    images: [`${assetBaseUrl}${SITE_CONFIG.images.ogDefault}`],
  },

  // Additional metadata
  metadataBase: new URL(assetBaseUrl),
  alternates: {
    canonical: SITE_CONFIG.url,
    types: {
      'application/rss+xml': [
        {
          url: '/rss.xml',
          title: `${SITE_CONFIG.name} — Blog RSS Feed`,
        },
      ],
    },
  },

  // Robots and indexing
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

  // Optional search engine verification (only emitted when configured)
  ...(process.env.GOOGLE_SITE_VERIFICATION && {
    verification: {
      google: process.env.GOOGLE_SITE_VERIFICATION,
    },
  }),

  // Icons and favicon - comprehensive setup for Google and other search engines
  icons: {
    icon: [
      { url: '/favicon.ico', sizes: '32x32' },
      { url: '/favicon-16x16.png', sizes: '16x16', type: 'image/png' },
      { url: '/favicon-32x32.png', sizes: '32x32', type: 'image/png' },
      { url: '/favicon.svg', type: 'image/svg+xml' },
      { url: '/icon-192x192.png', sizes: '192x192', type: 'image/png' },
      { url: '/icon-512x512.png', sizes: '512x512', type: 'image/png' },
    ],
    apple: [
      { url: '/apple-touch-icon.png', sizes: '180x180', type: 'image/png' },
    ],
    other: [
      {
        rel: 'mask-icon',
        url: '/favicon.svg',
        color: '#3b82f6',
      },
    ],
  },

  // Web App Manifest
  manifest: '/manifest.json',
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="en" data-theme="dark" suppressHydrationWarning>
      <head>
        {/* Structured data for search engines and AI knowledge graphs */}
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(personJsonLd) }}
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(webSiteJsonLd) }}
        />

        {/* Resource hints for better performance */}
        <link rel="dns-prefetch" href="//fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link
          rel="preconnect"
          href="https://fonts.gstatic.com"
          crossOrigin="anonymous"
        />

        {/* Favicon and icons - comprehensive setup for search engines */}
        <link rel="icon" type="image/x-icon" href="/favicon.ico" />
        <link
          rel="icon"
          type="image/png"
          sizes="16x16"
          href="/favicon-16x16.png"
        />
        <link
          rel="icon"
          type="image/png"
          sizes="32x32"
          href="/favicon-32x32.png"
        />
        <link rel="icon" type="image/svg+xml" href="/favicon.svg" />
        <link
          rel="apple-touch-icon"
          sizes="180x180"
          href="/apple-touch-icon.png"
        />
        <link rel="mask-icon" href="/favicon.svg" color="#111111" />

        {/* Additional icon sizes for various use cases */}
        <link
          rel="icon"
          type="image/png"
          sizes="192x192"
          href="/icon-192x192.png"
        />
        <link
          rel="icon"
          type="image/png"
          sizes="512x512"
          href="/icon-512x512.png"
        />

        {/* Web App Manifest */}
        <link rel="manifest" href="/manifest.json" />

        <script
          dangerouslySetInnerHTML={{
            __html: `
              (function() {
                try {
                  const theme = localStorage.getItem('theme') || 'dark';
                  const html = document.documentElement;
                  html.setAttribute('data-theme', theme);
                  html.style.colorScheme = theme;
                  html.style.visibility = 'visible';
                  // Apply critical styles immediately
                  html.style.backgroundColor = theme === 'dark' ? '#0a0a0a' : '#ffffff';
                  html.style.color = theme === 'dark' ? '#fafafa' : '#0a0a0a';
                } catch (e) {
                  const html = document.documentElement;
                  html.setAttribute('data-theme', 'dark');
                  html.style.colorScheme = 'dark';
                  html.style.visibility = 'visible';
                  html.style.backgroundColor = '#0a0a0a';
                  html.style.color = '#fafafa';
                }
              })();
            `,
          }}
        />
      </head>
      <body
        className={`${inter.className} ${roboto.variable}`}
        suppressHydrationWarning
      >
        <SkipLink href="#main-content">Skip to main content</SkipLink>
        <ErrorBoundary>
          <ThemeProvider>
            <div className="page-wrapper">
              <Header />
              <main className="main-content" id="main-content">
                {children}
              </main>
              <Footer />
            </div>
          </ThemeProvider>
        </ErrorBoundary>
      </body>
    </html>
  )
}
