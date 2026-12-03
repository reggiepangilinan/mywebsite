import { NextResponse } from 'next/server'
import { SITE_CONFIG } from '@/config/site'
import { joinUrl } from '@/lib/url-utils'

const AI_CRAWLERS = [
  'OAI-SearchBot',
  'GPTBot',
  'ChatGPT-User',
  'ClaudeBot',
  'PerplexityBot',
  'Google-Extended',
  'Applebot-Extended',
]

export async function GET() {
  const { robots } = SITE_CONFIG

  const aiCrawlerBlocks = AI_CRAWLERS.flatMap((bot) => [
    `User-agent: ${bot}`,
    ...robots.allow.map((path) => `Allow: ${path}`),
    ...robots.disallow.map((path) => `Disallow: ${path}`),
    '',
  ])

  const robotsContent = [
    `User-agent: ${robots.userAgent}`,
    '',
    ...robots.allow.map((path) => `Allow: ${path}`),
    '',
    ...robots.disallow.map((path) => `Disallow: ${path}`),
    '',
    ...(robots.crawlDelay ? [`Crawl-delay: ${robots.crawlDelay}`, ''] : []),
    '# Explicit AI search & citation crawler permissions',
    ...aiCrawlerBlocks,
    `Sitemap: ${joinUrl(SITE_CONFIG.url, '/sitemap.xml')}`,
    `# LLMs directory: ${joinUrl(SITE_CONFIG.url, '/llms.txt')}`,
    `# RSS feed: ${joinUrl(SITE_CONFIG.url, '/rss.xml')}`,
    '',
    '# This robots.txt is dynamically generated',
    `# Last updated: ${new Date().toISOString().split('T')[0]}`,
  ].join('\n')

  return new NextResponse(robotsContent, {
    headers: {
      'Content-Type': 'text/plain',
      'Cache-Control': 'public, max-age=86400, s-maxage=86400',
    },
  })
}
