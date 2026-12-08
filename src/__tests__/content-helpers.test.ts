import { BLOCKS, type Document } from '@contentful/rich-text-types'
import { describe, expect, it } from 'vitest'
import { optimizeContentfulImage } from '@/lib/contentful-image-optimizer'
import { estimateReadingTime } from '@/lib/reading-time'
import {
  buildFallbackSitemapXml,
  buildSitemapXml,
  escapeXml,
} from '@/lib/sitemap-builder'
import { getTagTone, TAG_TONES } from '@/lib/tag-colors'
import {
  createHeadingSlug,
  extractHeadingsFromRichText,
  stripEmojis,
} from '@/lib/toc'
import type { BlogPost } from '@/lib/contentful'

describe('reading-time', () => {
  it('returns at least 1 min read for short content', () => {
    expect(estimateReadingTime('Short intro paragraph.')).toBe('1 min read')
  })

  it('estimates reading time from RichText Document (~220 wpm)', () => {
    const words = Array.from({ length: 660 }, (_, i) => `word${i}`).join(' ')
    const doc = {
      nodeType: BLOCKS.DOCUMENT,
      data: {},
      content: [
        {
          nodeType: BLOCKS.PARAGRAPH,
          data: {},
          content: [{ nodeType: 'text', value: words, marks: [], data: {} }],
        },
      ],
    } as Document

    expect(estimateReadingTime(doc)).toBe('3 min read')
  })
})

describe('toc helpers', () => {
  it('strips emojis while preserving alphanumeric text', () => {
    expect(stripEmojis('🚀 Architecture & 2026 Benchmarks')).toBe(
      'Architecture & 2026 Benchmarks'
    )
    expect(stripEmojis('1️⃣ Step One')).toBe('Step One')
  })

  it('generates deterministic deduplicated heading slugs', () => {
    const counts = new Map<string, number>()
    expect(createHeadingSlug('Overview', counts)).toBe('overview')
    expect(createHeadingSlug('Overview', counts)).toBe('overview-2')
    expect(createHeadingSlug('Overview', counts)).toBe('overview-3')
  })

  it('extracts H2 headings and keeps slug counters aligned across H3 headings', () => {
    const doc = {
      nodeType: BLOCKS.DOCUMENT,
      data: {},
      content: [
        {
          nodeType: BLOCKS.HEADING_2,
          data: {},
          content: [
            { nodeType: 'text', value: '⚙️ Setup', marks: [], data: {} },
          ],
        },
        {
          nodeType: BLOCKS.HEADING_3,
          data: {},
          content: [
            { nodeType: 'text', value: 'Details', marks: [], data: {} },
          ],
        },
        {
          nodeType: BLOCKS.HEADING_2,
          data: {},
          content: [
            { nodeType: 'text', value: 'Details', marks: [], data: {} },
          ],
        },
      ],
    } as Document

    expect(extractHeadingsFromRichText(doc)).toEqual([
      { id: 'setup', text: 'Setup', level: 2 },
      { id: 'details-2', text: 'Details', level: 2 },
    ])
  })
})

describe('tag-colors', () => {
  it('maps tags deterministically and case-insensitively to valid tones', () => {
    const toneA = getTagTone('Next.js')
    const toneB = getTagTone('  next.js ')
    expect(toneA).toBe(toneB)
    expect(TAG_TONES).toContain(toneA)
  })
})

describe('contentful-image-optimizer', () => {
  it('leaves non-Contentful URLs unchanged', () => {
    expect(optimizeContentfulImage('/local-sample.webp', { width: 800 })).toBe(
      '/local-sample.webp'
    )
  })

  it('appends Contentful CDN optimization query params', () => {
    const optimized = optimizeContentfulImage(
      'https://images.ctfassets.net/space/asset/hero.png',
      { width: 1200, height: 630, format: 'jpg', quality: 85 }
    )
    expect(optimized).toContain('w=1200')
    expect(optimized).toContain('h=630')
    expect(optimized).toContain('q=85')
    expect(optimized).toContain('fm=jpg')
    expect(optimized).toContain('fit=fill')
    expect(optimized).toContain('fl=progressive')
  })
})

describe('sitemap-builder', () => {
  it('escapes XML special characters', () => {
    expect(escapeXml(`a & b < c > "d" 'e'`)).toBe(
      'a &amp; b &lt; c &gt; &quot;d&quot; &apos;e&apos;'
    )
  })

  it('builds valid XML including static routes and blog posts', () => {
    const fakePost = {
      sys: { id: 'p1', updatedAt: '2026-06-10T00:00:00Z' },
      fields: {
        slug: 'zero-dollar-architecture',
        publishDate: '2026-06-01T00:00:00Z',
      },
    } as unknown as BlogPost

    const xml = buildSitemapXml([fakePost], 'Test comment')
    expect(xml).toContain('/blog/zero-dollar-architecture</loc>')
    expect(xml).toContain('<lastmod>2026-06-10</lastmod>')
    expect(xml).toContain('<!-- Test comment -->')

    const fallback = buildFallbackSitemapXml('Fallback')
    expect(fallback).not.toContain('zero-dollar-architecture')
    expect(fallback).toContain('<!-- Fallback -->')
  })
})
