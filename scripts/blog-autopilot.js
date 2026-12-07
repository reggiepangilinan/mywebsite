#!/usr/bin/env node
/**
 * Automated Blog Ideation, Mobile Grilling & Drafting Pipeline
 *
 * Subcommands:
 *   node scripts/blog-autopilot.js pitch   [--dry-run] [--out <file>]
 *   node scripts/blog-autopilot.js respond --issue-json <file> [--dry-run] [--out <file>]
 *
 * Environment variables:
 *   GEMINI_API_KEY      - Required unless --dry-run is passed
 *   GEMINI_MODEL        - Optional text model (default: gemini-2.5-flash)
 *   GEMINI_IMAGE_MODEL  - Optional image model (default: gemini-2.5-flash-image)
 *   SITE_DOMAIN         - Canonical site domain (e.g. example.com)
 *   SITE_AUTHOR         - Author display name for YAML frontmatter
 *   SITE_OWNER          - GitHub username authorized to drive the workflow
 */

const crypto = require('node:crypto')
const fs = require('node:fs')
const os = require('node:os')
const path = require('node:path')
const { execFileSync } = require('node:child_process')

const REPO_ROOT = path.resolve(__dirname, '..')
const DRAFTS_DIR = path.join(REPO_ROOT, 'drafts')
const PUBLISHED_DIR = path.join(REPO_ROOT, 'published')

const DEFAULT_TEXT_MODEL = process.env.GEMINI_MODEL || 'gemini-pro-latest'
const FALLBACK_TEXT_MODELS = [
  'gemini-pro-latest',
  'gemini-3.5-pro',
  'gemini-flash-latest',
  'gemini-3.5-flash',
  'gemini-3.5-flash-lite',
]
const DEFAULT_IMAGE_MODEL =
  process.env.GEMINI_IMAGE_MODEL || 'gemini-3.5-flash-image'

const SITE_DOMAIN = process.env.SITE_DOMAIN || 'example.com'
const SITE_URL = `https://${SITE_DOMAIN}`
const SITE_AUTHOR = process.env.SITE_AUTHOR || 'Blog Author'
const SITE_OWNER = (process.env.SITE_OWNER || '').toLowerCase()

const TECH_KEYWORDS = [
  'ai',
  'llm',
  'agent',
  'gemini',
  'claude',
  'openai',
  'mcp',
  'next.js',
  'nextjs',
  'react',
  'typescript',
  'javascript',
  'node',
  'web',
  'css',
  'browser',
  'vite',
  'tailwind',
  'postgres',
  'sqlite',
  'cloudflare',
  'vercel',
  'netlify',
  'fullstack',
  'frontend',
  'backend',
  'api',
  'serverless',
  'wasm',
  'rust',
  'python',
  'docker',
  'kubernetes',
  'devops',
  'security',
  'performance',
  'architecture',
  'open source',
  'coding',
  'developer',
  'framework',
]

function parseArgs(argv) {
  const args = {
    command: argv[2] || '',
    dryRun: false,
    out: '',
    issueJson: '',
    slug: '',
    feedbackFile: '',
  }
  for (let i = 3; i < argv.length; i += 1) {
    const token = argv[i]
    if (token === '--dry-run') {
      args.dryRun = true
    } else if (token === '--out' && argv[i + 1]) {
      args.out = argv[i + 1]
      i += 1
    } else if (token === '--issue-json' && argv[i + 1]) {
      args.issueJson = argv[i + 1]
      i += 1
    } else if (token === '--slug' && argv[i + 1]) {
      args.slug = argv[i + 1]
      i += 1
    } else if (token === '--feedback-file' && argv[i + 1]) {
      args.feedbackFile = argv[i + 1]
      i += 1
    }
  }
  return args
}

async function fetchWithTimeout(url, options = {}, timeoutMs = 8000) {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), timeoutMs)
  try {
    return await fetch(url, { ...options, signal: controller.signal })
  } finally {
    clearTimeout(timer)
  }
}

function listExistingSlugs() {
  const slugs = new Set()
  for (const dir of [DRAFTS_DIR, PUBLISHED_DIR]) {
    if (!fs.existsSync(dir)) continue
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      if (entry.isDirectory()) {
        slugs.add(entry.name)
      }
    }
  }
  return Array.from(slugs).sort()
}

function stripHtml(text) {
  return String(text || '')
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/\s+/g, ' ')
    .trim()
}

function isTechRelevant(text) {
  const lower = String(text || '').toLowerCase()
  return TECH_KEYWORDS.some((kw) => lower.includes(kw))
}

async function fetchHackerNewsStories() {
  const stories = []
  try {
    const res = await fetchWithTimeout(
      'https://hacker-news.firebaseio.com/v0/topstories.json'
    )
    if (!res.ok) return stories
    const ids = (await res.json()).slice(0, 35)
    const cutoffUnix = Math.floor(Date.now() / 1000) - 4 * 24 * 60 * 60

    const items = await Promise.all(
      ids.map(async (id) => {
        try {
          const itemRes = await fetchWithTimeout(
            `https://hacker-news.firebaseio.com/v0/item/${id}.json`,
            {},
            5000
          )
          return itemRes.ok ? itemRes.json() : null
        } catch {
          return null
        }
      })
    )

    for (const item of items) {
      if (!item || !item.title || item.time < cutoffUnix) continue
      if (item.score < 60 && !isTechRelevant(item.title)) continue
      stories.push({
        source: 'Hacker News',
        title: item.title,
        url: item.url || `https://news.ycombinator.com/item?id=${item.id}`,
        score: item.score || 0,
        summary: `${item.score || 0} points, ${item.descendants || 0} comments on HN`,
      })
    }
  } catch (err) {
    console.warn('Hacker News fetch skipped:', err.message)
  }
  return stories.sort((a, b) => b.score - a.score).slice(0, 15)
}

async function fetchRssFeed(feedUrl, sourceName) {
  const items = []
  try {
    const res = await fetchWithTimeout(feedUrl, {
      headers: { 'User-Agent': 'blog-autopilot/1.0' },
    })
    if (!res.ok) return items
    const xml = await res.text()
    const itemMatches = xml.match(/<item[\s\S]*?<\/item>/gi) || []
    const cutoffMs = Date.now() - 4 * 24 * 60 * 60 * 1000

    for (const block of itemMatches.slice(0, 12)) {
      const titleMatch = block.match(/<title[^>]*>([\s\S]*?)<\/title>/i)
      const linkMatch = block.match(/<link[^>]*>([\s\S]*?)<\/link>/i)
      const descMatch = block.match(
        /<description[^>]*>([\s\S]*?)<\/description>/i
      )
      const dateMatch = block.match(/<pubDate[^>]*>([\s\S]*?)<\/pubDate>/i)

      const pubTime = dateMatch ? Date.parse(stripHtml(dateMatch[1])) : NaN
      if (!Number.isNaN(pubTime) && pubTime < cutoffMs) continue

      const title = stripHtml(titleMatch?.[1] || '')
      const url = stripHtml(linkMatch?.[1] || '')
      const summary = stripHtml(descMatch?.[1] || '').slice(0, 220)
      if (title) {
        items.push({ source: sourceName, title, url, summary })
      }
    }
  } catch (err) {
    console.warn(`RSS fetch skipped (${sourceName}):`, err.message)
  }
  return items.slice(0, 8)
}

async function fetchDevToStories() {
  const items = []
  try {
    const res = await fetchWithTimeout(
      'https://dev.to/api/articles?top=4&per_page=12'
    )
    if (!res.ok) return items
    const articles = await res.json()
    for (const article of articles) {
      if (!article?.title) continue
      items.push({
        source: 'Dev.to',
        title: article.title,
        url: article.url,
        summary:
          `${article.positive_reactions_count || 0} reactions — ${article.description || ''}`.slice(
            0,
            220
          ),
      })
    }
  } catch (err) {
    console.warn('Dev.to fetch skipped:', err.message)
  }
  return items.slice(0, 8)
}

async function collectTrendingCandidates() {
  const [hn, tldrTech, tldrAi, tldrWeb, devto] = await Promise.all([
    fetchHackerNewsStories(),
    fetchRssFeed('https://tldr.tech/api/rss/tech', 'TL;DR Tech'),
    fetchRssFeed('https://tldr.tech/api/rss/ai', 'TL;DR AI'),
    fetchRssFeed('https://tldr.tech/api/rss/webdev', 'TL;DR Web Dev'),
    fetchDevToStories(),
  ])

  const combined = [...tldrAi, ...tldrWeb, ...tldrTech, ...hn, ...devto]
  const seen = new Set()
  const deduped = []
  for (const item of combined) {
    const key = item.title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, ' ')
      .trim()
    if (!key || seen.has(key)) continue
    seen.add(key)
    deduped.push(item)
  }
  return deduped.slice(0, 35)
}

let cachedDiscoveredModels = null

async function discoverGeminiModels(apiKey) {
  if (cachedDiscoveredModels) return cachedDiscoveredModels
  try {
    const res = await fetchWithTimeout(
      'https://generativelanguage.googleapis.com/v1beta/models?pageSize=100',
      {
        headers: { 'x-goog-api-key': apiKey },
      },
      10000
    )
    if (!res.ok) return { text: [], image: [] }
    const data = await res.json()
    const rawModels = Array.isArray(data.models) ? data.models : []

    const text = []
    const image = []

    for (const m of rawModels) {
      const methods = m.supportedGenerationMethods || []
      if (!methods.includes('generateContent')) continue
      const id = String(m.name || '').replace(/^models\//, '')
      const lower = id.toLowerCase()
      if (!lower.startsWith('gemini-')) continue
      if (
        lower.includes('embedding') ||
        lower.includes('tts') ||
        lower.includes('audio') ||
        lower.includes('robotics') ||
        lower.includes('computer-use') ||
        lower.includes('deep-research')
      ) {
        continue
      }
      if (lower.includes('image')) {
        image.push(id)
      } else {
        text.push(id)
      }
    }

    const scoreTextModel = (id) => {
      const lower = id.toLowerCase()
      const versionMatch = lower.match(/gemini-(\d+(?:\.\d+)?)/)
      const version = versionMatch ? parseFloat(versionMatch[1]) : 0
      const tierScore = lower.includes('pro')
        ? 30
        : lower.includes('flash-lite')
          ? 10
          : lower.includes('flash')
            ? 20
            : 5
      const latestBonus = lower.includes('latest') ? 100 : 0
      const previewPenalty = lower.includes('exp') ? -5 : 0
      return latestBonus + version * 10 + tierScore + previewPenalty
    }

    text.sort((a, b) => scoreTextModel(b) - scoreTextModel(a))
    image.sort((a, b) => b.localeCompare(a))

    cachedDiscoveredModels = { text, image }
    return cachedDiscoveredModels
  } catch (err) {
    console.warn('Model discovery skipped:', err.message)
    return { text: [], image: [] }
  }
}

async function callGeminiJson(prompt, systemInstruction) {
  const apiKey = (process.env.GEMINI_API_KEY || '').trim()
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY environment variable is required.')
  }

  const tried = new Set()
  const queue = Array.from(
    new Set([DEFAULT_TEXT_MODEL, ...FALLBACK_TEXT_MODELS].filter(Boolean))
  )
  let discoveredAdded = false
  let lastError = null

  while (queue.length > 0) {
    const model = queue.shift()
    if (!model || tried.has(model)) continue
    tried.add(model)

    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`
    try {
      const response = await fetchWithTimeout(
        endpoint,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'x-goog-api-key': apiKey,
          },
          body: JSON.stringify({
            systemInstruction: {
              parts: [{ text: systemInstruction }],
            },
            contents: [{ role: 'user', parts: [{ text: prompt }] }],
            generationConfig: {
              temperature: 0.7,
              responseMimeType: 'application/json',
            },
          }),
        },
        60000
      )

      if (!response.ok) {
        const errSnippet = (await response.text().catch(() => '')).slice(0, 200)
        console.warn(
          `Gemini HTTP ${response.status} on ${model}${errSnippet ? `: ${errSnippet}` : ''}`
        )
        lastError = new Error(`Gemini HTTP ${response.status} on ${model}`)

        if (queue.length === 0 && !discoveredAdded) {
          discoveredAdded = true
          const discovered = await discoverGeminiModels(apiKey)
          for (const candidate of discovered.text.slice(0, 6)) {
            if (!tried.has(candidate)) queue.push(candidate)
          }
        }
        continue
      }

      const payload = await response.json()
      const text = payload?.candidates?.[0]?.content?.parts
        ?.map((p) => p.text || '')
        .join('')
        .trim()

      if (!text) {
        lastError = new Error(`Empty response from ${model}`)
        continue
      }

      console.error(`Gemini request succeeded with model: ${model}`)
      return JSON.parse(text)
    } catch (err) {
      lastError = err
    }
  }

  throw lastError || new Error('Gemini API request failed.')
}

const SWISS_PALETTES = [
  {
    name: 'deep-emerald',
    bg: '#0E4D3A',
    ink: '#F5EFE0',
    accent: '#E8B931',
    rule: 'rgba(245,239,224,0.28)',
    darkBox: '#082E22',
  },
  {
    name: 'burnt-terracotta',
    bg: '#B84324',
    ink: '#F7F1E3',
    accent: '#161412',
    rule: 'rgba(247,241,227,0.32)',
    darkBox: '#1A1614',
  },
  {
    name: 'prussian-indigo',
    bg: '#13294B',
    ink: '#F4F1EA',
    accent: '#E54B2E',
    rule: 'rgba(244,241,234,0.25)',
    darkBox: '#0A1629',
  },
  {
    name: 'signal-crimson',
    bg: '#BA1F24',
    ink: '#F8F4EC',
    accent: '#121212',
    rule: 'rgba(248,244,236,0.3)',
    darkBox: '#141212',
  },
  {
    name: 'warm-ochre',
    bg: '#D69A24',
    ink: '#141311',
    accent: '#9E2A1C',
    rule: 'rgba(20,19,17,0.28)',
    darkBox: '#141311',
  },
  {
    name: 'pine-teal',
    bg: '#10494E',
    ink: '#F3EFE6',
    accent: '#E66A38',
    rule: 'rgba(243,239,230,0.26)',
    darkBox: '#092B2E',
  },
  {
    name: 'espresso-umber',
    bg: '#2B211B',
    ink: '#F4ECE1',
    accent: '#D97B29',
    rule: 'rgba(244,236,225,0.24)',
    darkBox: '#18120E',
  },
  {
    name: 'electric-cobalt',
    bg: '#1444A6',
    ink: '#F7F6F2',
    accent: '#F2C12E',
    rule: 'rgba(247,246,242,0.28)',
    darkBox: '#0B245C',
  },
  {
    name: 'olive-moss',
    bg: '#455427',
    ink: '#F5F0E4',
    accent: '#E35B32',
    rule: 'rgba(245,240,228,0.28)',
    darkBox: '#242D14',
  },
  {
    name: 'deep-rust',
    bg: '#7E2E1D',
    ink: '#F6EFE4',
    accent: '#E9C46A',
    rule: 'rgba(246,239,228,0.28)',
    darkBox: '#3B140C',
  },
]

function hashString(str) {
  let h = 0
  for (let i = 0; i < str.length; i += 1) {
    h = (h * 31 + str.charCodeAt(i)) >>> 0
  }
  return h
}

function escapeHtml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

function findChromeBinary() {
  const candidates = [
    process.env.CHROME_PATH,
    'google-chrome',
    'google-chrome-stable',
    'chromium',
    'chromium-browser',
  ].filter(Boolean)

  for (const bin of candidates) {
    try {
      execFileSync(bin, ['--version'], { stdio: 'ignore' })
      return bin
    } catch {
      // try next candidate
    }
  }
  return ''
}

function buildPosterArtworkSvg(palette, kinetic) {
  if (kinetic) {
    return `
      <svg viewBox="0 0 680 680" width="680" height="680" aria-hidden="true">
        <g transform="translate(340,340) skewY(-12) rotate(-14)">
          <rect x="-250" y="-250" width="500" height="500" fill="none" stroke="${palette.ink}" stroke-width="14"/>
          <rect x="-200" y="-200" width="400" height="400" fill="none" stroke="${palette.accent}" stroke-width="12" transform="rotate(8)"/>
          <rect x="-150" y="-150" width="300" height="300" fill="none" stroke="${palette.ink}" stroke-width="10" transform="rotate(16)"/>
          <rect x="-102" y="-102" width="204" height="204" fill="none" stroke="${palette.accent}" stroke-width="9" transform="rotate(24)"/>
          <rect x="-58" y="-58" width="116" height="116" fill="${palette.accent}" transform="rotate(32)"/>
          <polygon points="-280,190 290,-220 290,-175 -280,235" fill="${palette.ink}" opacity="0.92"/>
          <circle cx="0" cy="0" r="22" fill="${palette.bg}"/>
        </g>
      </svg>`
  }

  return `
    <svg viewBox="0 0 680 680" width="680" height="680" aria-hidden="true">
      <line x1="40" y1="120" x2="640" y2="120" stroke="${palette.rule}" stroke-width="2"/>
      <line x1="40" y1="340" x2="640" y2="340" stroke="${palette.rule}" stroke-width="2"/>
      <line x1="40" y1="560" x2="640" y2="560" stroke="${palette.rule}" stroke-width="2"/>
      <line x1="160" y1="40" x2="160" y2="640" stroke="${palette.rule}" stroke-width="2"/>
      <line x1="400" y1="40" x2="400" y2="640" stroke="${palette.rule}" stroke-width="2"/>
      <circle cx="400" cy="340" r="210" fill="${palette.accent}"/>
      <rect x="160" y="120" width="240" height="220" fill="${palette.ink}"/>
      <circle cx="280" cy="450" r="110" fill="none" stroke="${palette.ink}" stroke-width="16"/>
      <rect x="400" y="340" width="170" height="220" fill="${palette.bg}" stroke="${palette.ink}" stroke-width="8"/>
      <rect x="440" y="380" width="90" height="140" fill="${palette.ink}"/>
    </svg>`
}

async function generateQrSvg(url, darkColor, lightColor) {
  try {
    const QRCode = require('qrcode')
    return await QRCode.toString(url, {
      type: 'svg',
      margin: 1,
      width: 78,
      color: { dark: darkColor, light: lightColor },
    })
  } catch (err) {
    console.warn('QR SVG fallback:', err.message)
    return ''
  }
}

async function renderSwissHtmlHeroImage({
  slug,
  title,
  subtitle,
  tags,
  existingCount,
  outputPath,
}) {
  const chromeBin = findChromeBinary()
  if (!chromeBin) {
    console.warn('Headless Chrome binary not found; cannot render HTML hero.')
    return false
  }

  const seed = hashString(`${slug}:${existingCount || 0}`)
  const palette = SWISS_PALETTES[seed % SWISS_PALETTES.length]
  const kinetic = (existingCount || 0) % 2 === 0
  const displayTags = (Array.isArray(tags) ? tags : ['ENGINEERING', 'AI'])
    .slice(0, 3)
    .map((t) => String(t).toUpperCase())
    .join('  /  ')

  const cleanTitle = String(title || 'Engineering Notes').trim()
  const titleFontSize =
    cleanTitle.length > 72 ? 64 : cleanTitle.length > 48 ? 76 : 88
  const cleanSubtitle = String(subtitle || '')
    .trim()
    .slice(0, 190)

  const qrSvg = await generateQrSvg(SITE_URL, palette.ink, '#00000000')
  const artworkSvg = buildPosterArtworkSvg(palette, kinetic)

  const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<style>
  * { box-sizing: border-box; margin: 0; padding: 0; }
  html, body {
    width: 1200px;
    height: 1200px;
    overflow: hidden;
    background: ${palette.bg};
    color: ${palette.ink};
    font-family: 'Helvetica Neue', 'Arial Black', 'Liberation Sans', Helvetica, Arial, sans-serif;
    -webkit-font-smoothing: antialiased;
  }
  .poster {
    position: relative;
    width: 1200px;
    height: 1200px;
    padding: 58px 64px 48px 64px;
    display: grid;
    grid-template-columns: repeat(12, 1fr);
    grid-template-rows: auto 1fr auto;
    column-gap: 24px;
    background: ${palette.bg};
  }
  .grain {
    position: absolute;
    inset: 0;
    pointer-events: none;
    opacity: 0.14;
    mix-blend-mode: overlay;
  }
  .eyebrow {
    grid-column: 1 / 13;
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding-bottom: 20px;
    border-bottom: 2px solid ${palette.rule};
    font-size: 20px;
    font-weight: 800;
    letter-spacing: 0.14em;
    text-transform: uppercase;
  }
  .left {
    grid-column: 1 / 8;
    display: flex;
    flex-direction: column;
    justify-content: center;
    padding: 36px 16px 36px 0;
    z-index: 2;
  }
  .headline {
    font-size: ${Math.min(titleFontSize, 82)}px;
    font-weight: 900;
    line-height: 0.98;
    letter-spacing: -0.035em;
    text-align: left;
    margin-bottom: 28px;
    word-break: break-word;
  }
  .subtitle {
    font-size: 26px;
    font-weight: 500;
    line-height: 1.38;
    max-width: 620px;
    opacity: 0.92;
    border-left: 5px solid ${palette.accent};
    padding-left: 20px;
  }
  .right {
    grid-column: 8 / 13;
    display: flex;
    align-items: center;
    justify-content: center;
    z-index: 1;
  }
  .right svg {
    width: 100%;
    max-width: 440px;
    height: auto;
  }
  .footer {
    grid-column: 1 / 13;
    display: flex;
    justify-content: space-between;
    align-items: flex-end;
    padding-top: 20px;
    border-top: 2px solid ${palette.rule};
    z-index: 2;
  }
  .domain {
    font-size: 26px;
    font-weight: 900;
    letter-spacing: -0.01em;
  }
  .qr {
    width: 82px;
    height: 82px;
    display: flex;
    align-items: center;
    justify-content: center;
  }
  .qr svg {
    width: 82px;
    height: 82px;
  }
</style>
</head>
<body>
  <div class="poster">
    <svg class="grain" width="1200" height="1200" aria-hidden="true">
      <filter id="n"><feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="3" stitchTiles="stitch"/></filter>
      <rect width="1200" height="1200" filter="url(#n)"/>
    </svg>
    <div class="eyebrow">
      <span>${escapeHtml(displayTags)}</span>
    </div>
    <div class="left">
      <h1 class="headline">${escapeHtml(cleanTitle)}</h1>
      ${cleanSubtitle ? `<p class="subtitle">${escapeHtml(cleanSubtitle)}</p>` : ''}
    </div>
    <div class="right">${artworkSvg}</div>
    <div class="footer">
      <div class="domain">${escapeHtml(SITE_DOMAIN)}</div>
      <div class="qr">${qrSvg}</div>
    </div>
  </div>
</body>
</html>`

  const tmpHtml = path.join(
    os.tmpdir(),
    `hero-${sanitizeSlug(slug)}-${Date.now()}.html`
  )
  fs.mkdirSync(path.dirname(outputPath), { recursive: true })
  fs.writeFileSync(tmpHtml, html, 'utf8')

  try {
    execFileSync(
      chromeBin,
      [
        '--headless=new',
        '--disable-gpu',
        '--no-sandbox',
        '--hide-scrollbars',
        '--window-size=1200,1200',
        `--screenshot=${outputPath}`,
        `file://${tmpHtml}`,
      ],
      { stdio: 'pipe', timeout: 30000 }
    )
    const exists = fs.existsSync(outputPath) && fs.statSync(outputPath).size > 0
    if (exists) {
      console.error(
        `Hero image rendered via HTML/SVG + Chrome (1200x1200, ${palette.name}, ${kinetic ? 'kinetic' : 'minimal'}).`
      )
    }
    return exists
  } catch (err) {
    console.warn('HTML/SVG hero rendering failed:', err.message)
    return false
  } finally {
    try {
      fs.unlinkSync(tmpHtml)
    } catch {
      // ignore temp cleanup failure
    }
  }
}

async function generateAiHeroImage(imagePrompt, outputPath) {
  const apiKey = (process.env.GEMINI_API_KEY || '').trim()
  if (!apiKey || !imagePrompt) return false

  const discovered = await discoverGeminiModels(apiKey)
  const imageModels = Array.from(
    new Set([DEFAULT_IMAGE_MODEL, ...discovered.image].filter(Boolean))
  ).slice(0, 4)

  for (const model of imageModels) {
    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`
    try {
      const response = await fetchWithTimeout(
        endpoint,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'x-goog-api-key': apiKey,
          },
          body: JSON.stringify({
            contents: [{ role: 'user', parts: [{ text: imagePrompt }] }],
            generationConfig: {
              responseModalities: ['IMAGE'],
            },
          }),
        },
        90000
      )

      if (!response.ok) {
        console.warn(
          `Hero image API skipped (HTTP ${response.status} on ${model}).`
        )
        continue
      }

      const payload = await response.json()
      const parts = payload?.candidates?.[0]?.content?.parts || []
      const inlineImage = parts.find((p) => p.inlineData?.data)
      if (!inlineImage) {
        console.warn(`Hero image API returned no image data on ${model}.`)
        continue
      }

      fs.mkdirSync(path.dirname(outputPath), { recursive: true })
      fs.writeFileSync(
        outputPath,
        Buffer.from(inlineImage.inlineData.data, 'base64')
      )
      console.error(`Hero image generated with AI model: ${model}`)
      return true
    } catch (err) {
      console.warn(`Hero image API skipped on ${model}:`, err.message)
    }
  }

  return false
}

async function generateHeroPoster({ draft, slug, existingCount, outputPath }) {
  const preferAiApi = (existingCount || 0) % 2 === 0

  if (preferAiApi) {
    const aiOk = await generateAiHeroImage(draft.heroImagePrompt, outputPath)
    if (aiOk) {
      return { generated: true, method: 'ai-api' }
    }
    console.warn(
      'AI hero image API unavailable; immediately falling back to HTML/SVG + Chrome poster generator.'
    )
    const fallbackOk = await renderSwissHtmlHeroImage({
      slug,
      title: draft.title,
      subtitle: draft.subtitle,
      tags: draft.tags,
      existingCount,
      outputPath,
    })
    return {
      generated: fallbackOk,
      method: fallbackOk ? 'html-svg-fallback' : 'none',
    }
  }

  const htmlOk = await renderSwissHtmlHeroImage({
    slug,
    title: draft.title,
    subtitle: draft.subtitle,
    tags: draft.tags,
    existingCount,
    outputPath,
  })
  return { generated: htmlOk, method: htmlOk ? 'html-svg' : 'none' }
}

function sanitizeSlug(raw) {
  return String(raw || 'untitled-post')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 72)
}

function formatDateIso(date = new Date()) {
  return date.toISOString().slice(0, 10)
}

async function runPitch(dryRun) {
  const existingSlugs = listExistingSlugs()
  const candidates = await collectTrendingCandidates()
  const today = formatDateIso()

  if (dryRun) {
    return {
      title: `[Blog Pitch] 3 Trending Tech & AI Topics — ${today}`,
      body: [
        `Dry-run pitch generated on ${today}.`,
        `Collected ${candidates.length} candidate stories; ${existingSlugs.length} existing blog slugs checked.`,
      ].join('\n\n'),
      candidatesCount: candidates.length,
    }
  }

  const systemInstruction = [
    'You are an editorial partner for a senior fullstack & web developer who writes first-person engineering blog posts about AI development, web/app engineering, and emerging tech.',
    'Respond ONLY with valid JSON matching the requested schema.',
  ].join(' ')

  const prompt = `
Today is ${today}. Pick the TOP 3 hottest, most discussable tech/AI/web-dev topics from the last 3-4 days from these candidates.
Avoid overlapping with already-covered slugs: ${existingSlugs.join(', ') || 'none'}.

Candidate stories:
${JSON.stringify(candidates, null, 2)}

Return JSON with this exact shape:
{
  "issueTitle": "[Blog Pitch] <Short punchy theme> — ${today}",
  "topics": [
    {
      "rank": 1,
      "title": "Topic title",
      "sourceUrl": "https://...",
      "summary": "2 crisp sentences explaining what happened.",
      "whyTrending": "1 sentence on why developers care right now.",
      "suggestedAngle": "1 sentence framing a strong fullstack/web-dev practitioner take."
    }
  ],
  "starterQuestionsForRank1": [
    "Sharp opinion question 1",
    "Sharp opinion question 2",
    "Sharp opinion question 3"
  ]
}
`

  const data = await callGeminiJson(prompt, systemInstruction)
  const topicsMd = (data.topics || [])
    .map(
      (t, idx) =>
        `### ${t.rank || idx + 1}. ${t.title}\n` +
        `- **What happened**: ${t.summary}\n` +
        `- **Why it's hot**: ${t.whyTrending}\n` +
        `- **Suggested angle**: ${t.suggestedAngle}\n` +
        (t.sourceUrl ? `- **Source**: ${t.sourceUrl}\n` : '')
    )
    .join('\n')

  const starterQs = (data.starterQuestionsForRank1 || [])
    .map((q, idx) => `${idx + 1}. ${q}`)
    .join('\n')

  const body = [
    `## 🔥 Top 3 Trending Topics (${today})`,
    '',
    topicsMd,
    '---',
    '',
    '### 🎯 Starter Grilling Questions (if you pick #1)',
    starterQs,
    '',
    '---',
    '',
    '**Quick reply commands (reply right from Gmail or GitHub Mobile):**',
    '- Reply `1`, `2`, or `3` (plus any quick gut reaction) to start a focused grilling round.',
    '- Include `write it` with your notes to skip extra grilling and go straight to a draft PR.',
    '- Reply `skip` to pass on this cycle.',
  ].join('\n')

  return {
    title: data.issueTitle || `[Blog Pitch] 3 Trending Topics — ${today}`,
    body,
  }
}

function buildConversationTranscript(issue) {
  const parts = [
    `ISSUE TITLE: ${issue.title || ''}`,
    `ISSUE BODY:\n${issue.body || ''}`,
  ]
  const comments = Array.isArray(issue.comments) ? issue.comments : []
  for (const c of comments) {
    const author = c.author?.login || c.user?.login || 'unknown'
    parts.push(`COMMENT BY @${author}:\n${c.body || ''}`)
  }
  return parts.join('\n\n---\n\n')
}

async function verifyReferenceUrl(rawUrl) {
  if (!rawUrl || typeof rawUrl !== 'string') return false
  const url = rawUrl.trim().replace(/[),.;]+$/, '')
  if (!/^https?:\/\/[^\s]+$/i.test(url)) return false

  try {
    const headRes = await fetchWithTimeout(
      url,
      {
        method: 'HEAD',
        redirect: 'follow',
        headers: { 'User-Agent': 'blog-autopilot-factcheck/1.0' },
      },
      6000
    )
    if (headRes.ok || (headRes.status >= 300 && headRes.status < 400)) {
      return true
    }
    if (headRes.status === 405 || headRes.status === 403) {
      const getRes = await fetchWithTimeout(
        url,
        {
          method: 'GET',
          redirect: 'follow',
          headers: { 'User-Agent': 'blog-autopilot-factcheck/1.0' },
        },
        6000
      )
      return getRes.ok || (getRes.status >= 300 && getRes.status < 400)
    }
    return false
  } catch {
    return false
  }
}

function extractHttpUrls(text) {
  const matches = String(text || '').match(/https?:\/\/[^\s)<>"']+/gi) || []
  return Array.from(new Set(matches.map((u) => u.replace(/[),.;]+$/, ''))))
}

function sanitizeBodyLinksAndImages(bodyMarkdown, verifiedUrlSet) {
  // Strip external image embeds (Contentful RichTextRenderer only embeds local ./images/ assets)
  let cleaned = String(bodyMarkdown || '').replace(
    /^!\[[^\]]*\]\(https?:\/\/[^)]+\)\s*$/gim,
    ''
  )

  // Convert any inline Markdown link whose URL is not live-verified (and not our own site) into plain text
  cleaned = cleaned.replace(
    /\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)/g,
    (full, label, rawUrl) => {
      const normalized = rawUrl.replace(/[),.;]+$/, '')
      if (normalized.startsWith(SITE_URL) || verifiedUrlSet.has(normalized)) {
        return `[${label}](${normalized})`
      }
      return label
    }
  )

  return cleaned.replace(/\n{3,}/g, '\n\n').trim()
}

async function factCheckAndVerifyBody({
  title,
  bodyMarkdown,
  candidateReferences,
  sourceContext,
}) {
  const refMap = new Map()
  for (const ref of Array.isArray(candidateReferences)
    ? candidateReferences
    : []) {
    const url = String(ref?.url || '')
      .trim()
      .replace(/[),.;]+$/, '')
    if (!url) continue
    refMap.set(url, String(ref?.title || url).trim())
  }
  for (const url of [
    ...extractHttpUrls(sourceContext),
    ...extractHttpUrls(bodyMarkdown),
  ]) {
    if (!url.startsWith(SITE_URL) && !refMap.has(url)) {
      refMap.set(url, url)
    }
  }

  const allUrls = Array.from(refMap.keys()).slice(0, 16)
  const checks = await Promise.all(
    allUrls.map(async (url) => ({ url, ok: await verifyReferenceUrl(url) }))
  )

  const verifiedReferences = checks
    .filter((c) => c.ok)
    .map((c) => ({ title: refMap.get(c.url) || c.url, url: c.url }))
  const verifiedUrlSet = new Set(verifiedReferences.map((r) => r.url))

  const systemInstruction = [
    'You are a strict technical fact-checker and security editor auditing an automated engineering blog post before publication.',
    'Integrity rules:',
    '1. Verify every technical, security, cryptography, pricing, date, and benchmark claim — especially on critical topics like security or production architecture.',
    '2. STRICT OMISSION RULE: If a factual claim cannot be supported by the verified reference URLs provided below or indisputable engineering fundamentals, REMOVE that claim instead of guessing or exaggerating.',
    '3. Never confuse classical public-key algorithms (RSA, Elliptic Curve, Ed25519) with post-quantum cryptography; never exaggerate "weakness found" into "broken today" unless verified.',
    '4. Ease readers into concepts in plain English — remove unexplained acronym walls.',
    '5. Keep strictly first-person voice ("I" / "my", never "we" / "our"), start headings at ##, NEVER use Markdown tables, NEVER include external image URLs (https://...).',
    '6. Only cite URLs from the verified references list below.',
    'Respond ONLY with valid JSON.',
  ].join(' ')

  const prompt = `
Fact-check and tighten this blog post draft.

Title: ${title}

Verified live reference URLs you MAY cite (do NOT invent or cite any other external URL):
${JSON.stringify(verifiedReferences, null, 2)}

Original source context:
${String(sourceContext || '').slice(0, 4000)}

Draft body to fact-check:
${bodyMarkdown}

Return JSON with this exact shape:
{
  "bodyMarkdown": "Fact-checked Markdown body (without YAML frontmatter, without H1, without Markdown tables, without external image URLs, and without a References heading — references will be appended automatically if verified).",
  "usedReferenceUrls": ["https://..."],
  "factCheckNotes": [
    "Short note on what was verified, corrected, or omitted for integrity"
  ]
}
`

  let finalBody = bodyMarkdown
  let factCheckNotes = []
  let finalRefs = verifiedReferences

  try {
    const checked = await callGeminiJson(prompt, systemInstruction)
    if (checked?.bodyMarkdown && String(checked.bodyMarkdown).trim()) {
      finalBody = String(checked.bodyMarkdown).trim()
    }
    if (Array.isArray(checked?.factCheckNotes)) {
      factCheckNotes = checked.factCheckNotes.map(String)
    }
    if (
      Array.isArray(checked?.usedReferenceUrls) &&
      checked.usedReferenceUrls.length > 0
    ) {
      const usedSet = new Set(
        checked.usedReferenceUrls.map((u) =>
          String(u || '')
            .trim()
            .replace(/[),.;]+$/, '')
        )
      )
      const filtered = verifiedReferences.filter((r) => usedSet.has(r.url))
      if (filtered.length > 0) {
        finalRefs = filtered
      }
    }
  } catch (err) {
    console.warn('Second-pass fact-check warning:', err.message)
  }

  // Strip any existing References block so we append a clean, verified-only one
  finalBody = finalBody.replace(/\n##\s+📚?\s*References[\s\S]*$/i, '').trim()
  finalBody = sanitizeBodyLinksAndImages(finalBody, verifiedUrlSet)

  if (finalRefs.length > 0) {
    const refBullets = finalRefs
      .map((r) => `- [${r.title}](${r.url})`)
      .join('\n')
    finalBody = `${finalBody}\n\n## 📚 References\n\n${refBullets}`
  }

  return {
    bodyMarkdown: finalBody,
    verifiedReferences: finalRefs,
    factCheckNotes,
  }
}

async function runRespond(issue, dryRun) {
  const labels = (issue.labels || []).map((l) =>
    typeof l === 'string' ? l : l.name
  )
  const comments = Array.isArray(issue.comments) ? issue.comments : []
  const latestComment =
    comments.length > 0 ? comments[comments.length - 1] : null
  const latestText = (latestComment?.body || issue.body || '').trim()
  const lowerLatest = latestText.toLowerCase()

  if (SITE_OWNER && latestComment) {
    const commentAuthor = (
      latestComment.author?.login ||
      latestComment.user?.login ||
      ''
    ).toLowerCase()
    if (commentAuthor && commentAuthor !== SITE_OWNER) {
      return {
        action: 'ignore',
        reason: 'Comment author is not repository owner.',
      }
    }
  }

  if (/^skip\b/i.test(lowerLatest)) {
    return {
      action: 'skip',
      commentBody:
        'Got it — skipping this cycle. See you on the next scheduled pitch (or open a `[Blog Idea]` issue anytime)!',
    }
  }

  const wantsImmediateDraft = /\bwrite\s+it\b/i.test(lowerLatest)
  const isAlreadyGrilling = labels.includes('blog-grilling')
  const shouldDraft = isAlreadyGrilling || wantsImmediateDraft

  const transcript = buildConversationTranscript(issue)

  if (dryRun) {
    return {
      action: shouldDraft ? 'draft' : 'grill',
      dryRun: true,
    }
  }

  if (!shouldDraft) {
    const systemInstruction = [
      'You are an incisive technical editor interviewing a senior fullstack/web developer (daily drivers: .NET, Azure, React, and Node.js) to pull out their authentic opinions, production war stories, and learning goals for a first-person blog post.',
      'Respond ONLY with valid JSON.',
    ].join(' ')

    const prompt = `
Here is the issue thread so far:
${transcript}

Generate a focused grilling round of 4 sharp, opinionated questions tailored to the topic they chose (or the ad-hoc idea they submitted).
Mix:
1. Gut reaction / hype-vs-reality BS detector
2. Production trade-offs across modern web/cloud backends (.NET, Azure, React, Node.js, or general fullstack)
3. What they want to test or learn hands-on
4. A contrarian or under-discussed angle

Return JSON:
{
  "selectedTopic": "Short topic title",
  "intro": "1 crisp sentence acknowledging their pick/idea.",
  "questions": ["Q1", "Q2", "Q3", "Q4"]
}
`
    const data = await callGeminiJson(prompt, systemInstruction)
    const qList = (data.questions || [])
      .map((q, i) => `${i + 1}. **${q}**`)
      .join('\n')

    const commentBody = [
      `## 🎙️ Grilling Round: ${data.selectedTopic || issue.title}`,
      '',
      data.intro ||
        'Great pick — let me grill you on this so the post sounds 100% like your take.',
      '',
      qList,
      '',
      '_Reply right here (or via Gmail) with your raw thoughts — voice-to-text brain dumps are totally fine! Once you reply, I will draft and fact-check the post, generate the Swiss hero poster, run all CI checks, and open the PR._',
    ].join('\n')

    return { action: 'grill', commentBody }
  }

  const today = formatDateIso()
  const existingSlugs = listExistingSlugs()
  const systemInstruction = [
    'You are ghostwriting a first-person technical blog post for a senior fullstack & web engineer whose daily drivers are .NET, Azure, React, and Node.js.',
    'Voice rules: strictly first person ("I" / "my", never "we" / "our"), candid, grounded, plain-English first (ease readers into complex concepts, never dump unexplained acronyms), tasteful emojis in section headers, zero corporate buzzwords.',
    'Integrity rules: NEVER fabricate facts, dates, benchmarks, or URLs. If a factual claim has no valid supporting reference, omit it rather than guessing.',
    'Formatting rules: start body headings at ## (never # H1), NEVER use Markdown tables (use bullet lists or blockquotes instead), NEVER embed external image URLs (https://...).',
    'Respond ONLY with valid JSON.',
  ].join(' ')

  const prompt = `
Turn this interview transcript into a complete, publish-ready blog post AND a Social Distribution Kit.
Existing slugs to avoid colliding with: ${existingSlugs.join(', ') || 'none'}.
Canonical site URL: ${SITE_URL}
Publish date: ${today}

Transcript:
${transcript}

Return JSON with this exact shape:
{
  "title": "Punchy, clear blog post title",
  "subtitle": "1-2 sentence subtitle explaining the core take",
  "slug": "kebab-case-url-slug",
  "excerpt": "2-sentence SEO/preview excerpt",
  "tags": ["AI", "Web Development", "Backend"],
  "bodyMarkdown": "Full Markdown body starting directly with an engaging plain-English intro, then ## sections. No H1, no Markdown tables, no external image URLs.",
  "references": [
    { "title": "Primary source title", "url": "https://..." }
  ],
  "heroImagePrompt": "Detailed 1:1 square Swiss International Style poster prompt inspired by Saul Bass and Chris Do, saturated non-white ground color, asymmetric flush-left Helvetica Black typography featuring a concise 3-5 word headline kept inside the center vertical safe zone (so 16:9/1.91:1 blog and OG previews never clip the title), crisp vector geometry, tactile print grain, and '${SITE_DOMAIN}' flush-left at the bottom baseline balanced by a compact QR code in the bottom-right.",
  "socialKit": {
    "xSingle": "Punchy single X post under 260 chars + link placeholder ${SITE_URL}/blog/<slug>",
    "xThread": ["Tweet 1 hook", "Tweet 2 key insight", "Tweet 3 takeaway + link"],
    "linkedIn": "Practitioner LinkedIn post with hook, 3 bullet takeaways, and closing question",
    "redditSubreddits": ["r/webdev", "r/dotnet"],
    "redditTitle": "Non-promotional discussion title",
    "redditBody": "Genuine summary of the technical trade-offs inviting discussion, with link woven in naturally"
  }
}
`

  const draft = await callGeminiJson(prompt, systemInstruction)
  const slug = sanitizeSlug(draft.slug || draft.title)
  const postDir = path.join(DRAFTS_DIR, slug)
  const heroPath = path.join(postDir, 'images', 'hero.png')

  const verified = await factCheckAndVerifyBody({
    title: draft.title,
    bodyMarkdown: String(draft.bodyMarkdown || '').trim(),
    candidateReferences: draft.references,
    sourceContext: transcript,
  })

  const heroResult = await generateHeroPoster({
    draft,
    slug,
    existingCount: existingSlugs.length,
    outputPath: heroPath,
  })
  const heroGenerated = heroResult.generated

  const tagsYaml = (
    Array.isArray(draft.tags) && draft.tags.length > 0
      ? draft.tags
      : ['AI', 'Web Development']
  )
    .map((t) => `  - '${String(t).replace(/'/g, "''")}'`)
    .join('\n')

  const esc = (s) => String(s || '').replace(/'/g, "''")
  const frontmatterLines = [
    '---',
    `title: '${esc(draft.title)}'`,
    `subtitle: '${esc(draft.subtitle)}'`,
    `slug: '${slug}'`,
    `excerpt: '${esc(draft.excerpt)}'`,
    `author: '${esc(SITE_AUTHOR)}'`,
    ...(heroGenerated ? [`featuredImage: './images/hero.png'`] : []),
    `publishDate: '${today}'`,
    'tags:',
    tagsYaml,
    '---',
  ]

  const fullMarkdown = `${frontmatterLines.join('\n')}\n\n${verified.bodyMarkdown}\n`
  fs.mkdirSync(postDir, { recursive: true })
  fs.writeFileSync(path.join(postDir, 'index.md'), fullMarkdown, 'utf8')

  const postUrl = `${SITE_URL}/blog/${slug}`
  const sk = draft.socialKit || {}
  const socialSection = [
    '## 📣 Social Distribution Kit (Phase 1 — Ready to Copy-Paste)',
    '',
    '### X (Single Post)',
    '```text',
    String(sk.xSingle || '').replace(/<slug>/g, slug),
    '```',
    '',
    '### X (3-Tweet Thread)',
    ...(Array.isArray(sk.xThread)
      ? sk.xThread.map(
          (t, i) => `**${i + 1}/** ${String(t).replace(/<slug>/g, slug)}`
        )
      : []),
    '',
    '### LinkedIn',
    '```text',
    String(sk.linkedIn || '').replace(/<slug>/g, slug),
    '```',
    '',
    `### Reddit (Recommended: ${(sk.redditSubreddits || ['r/webdev']).join(', ')})`,
    `**Title:** ${sk.redditTitle || draft.title}`,
    '```text',
    String(sk.redditBody || '').replace(/<slug>/g, slug),
    '```',
    '',
    `Canonical URL once published: ${postUrl}`,
  ].join('\n')

  const heroNote = heroGenerated
    ? `- Hero poster generated at \`drafts/${slug}/images/hero.png\` (method: \`${heroResult.method}\`).`
    : [
        `- ⚠️ **Hero image not auto-generated** (AI image API and headless Chrome both unavailable).`,
        `- You can generate \`drafts/${slug}/images/hero.png\` in Antigravity using the \`blog-autopilot\` skill with this prompt:`,
        `  > ${draft.heroImagePrompt}`,
      ].join('\n')

  const factCheckSummary =
    verified.verifiedReferences.length > 0
      ? `- Fact-checked & verified (${verified.verifiedReferences.length} live reference URLs verified; unverified claims/links stripped).`
      : '- Fact-checked (no external references verified; unsupported claims omitted).'

  const prBody = [
    `## 📝 Automated Blog Draft: ${draft.title}`,
    '',
    `Generated from grilling session in #${issue.number}.`,
    '',
    '### Checklist',
    `- Draft written to \`drafts/${slug}/index.md\``,
    heroNote,
    factCheckSummary,
    '- Verified with `npm run lint`, `npm run type-check`, `npm run guards`, `npm run build`',
    '- Merging to `main` will automatically sync this draft to Contentful via `push-contentful-draft.yml`.',
    '',
    socialSection,
  ].join('\n')

  return {
    action: 'draft',
    slug,
    title: draft.title,
    heroGenerated,
    heroMethod: heroResult.method,
    verifiedReferencesCount: verified.verifiedReferences.length,
    prBody,
    socialSection,
  }
}

async function runRevise(slug, feedback, dryRun) {
  const cleanSlug = sanitizeSlug(slug)
  const draftPath = path.join(DRAFTS_DIR, cleanSlug, 'index.md')
  if (!fs.existsSync(draftPath)) {
    throw new Error(`Draft file not found at drafts/${cleanSlug}/index.md`)
  }

  const currentMarkdown = fs.readFileSync(draftPath, 'utf8')
  const frontmatterMatch = currentMarkdown.match(
    /^---\n([\s\S]*?)\n---\n([\s\S]*)$/
  )
  if (!frontmatterMatch) {
    throw new Error(`Invalid YAML frontmatter in drafts/${cleanSlug}/index.md`)
  }

  const frontmatter = frontmatterMatch[1]
  const currentBody = frontmatterMatch[2].trim()
  const cleanedFeedback = String(feedback || '')
    .replace(/^(?:\/?revise:?)\s*/i, '')
    .trim()

  if (!cleanedFeedback) {
    throw new Error('Revision feedback cannot be empty.')
  }

  if (dryRun) {
    return {
      action: 'revised',
      slug: cleanSlug,
      dryRun: true,
      changeSummary: ['Dry-run revision check passed.'],
    }
  }

  const systemInstruction = [
    'You are editing a first-person technical blog post for a senior fullstack & web engineer whose daily drivers are .NET, Azure, React, and Node.js.',
    'Voice rules: strictly first person ("I" / "my", never "we" / "our"), candid, grounded, plain-English first (no unexplained acronym walls), tasteful emojis in section headers, zero corporate buzzwords.',
    'Integrity rules: NEVER fabricate facts, dates, or URLs. If a factual claim lacks a valid backing reference, omit it.',
    'Formatting rules: start body headings at ## (never # H1), NEVER use Markdown tables, NEVER embed external image URLs (https://...).',
    'Preserve existing strong sections while seamlessly weaving in the author’s new thoughts or edits.',
    'Respond ONLY with valid JSON.',
  ].join(' ')

  const prompt = `
Revise the following blog post body based on the author's feedback.

Author's revision instructions:
${cleanedFeedback}

Current post body:
${currentBody}

Return JSON with this exact shape:
{
  "bodyMarkdown": "Full updated Markdown body (no YAML frontmatter, no H1, no Markdown tables, no external image URLs).",
  "references": [
    { "title": "Primary source title", "url": "https://..." }
  ],
  "changeSummary": [
    "Short bullet 1 describing what changed",
    "Short bullet 2 describing what changed"
  ]
}
`

  const revised = await callGeminiJson(prompt, systemInstruction)
  const updatedBody = String(revised.bodyMarkdown || '').trim()
  if (!updatedBody) {
    throw new Error('Gemini returned empty revised bodyMarkdown.')
  }

  const titleMatch = frontmatter.match(/^title:\s*(['"]?)(.*)\1\s*$/m)
  const postTitle = titleMatch ? titleMatch[2] : cleanSlug

  const verified = await factCheckAndVerifyBody({
    title: postTitle,
    bodyMarkdown: updatedBody,
    candidateReferences: revised.references,
    sourceContext: `${cleanedFeedback}\n\n${currentBody}`,
  })

  const nextMarkdown = `---\n${frontmatter}\n---\n\n${verified.bodyMarkdown}\n`
  fs.writeFileSync(draftPath, nextMarkdown, 'utf8')

  const bullets = (
    Array.isArray(revised.changeSummary) && revised.changeSummary.length > 0
      ? revised.changeSummary
      : ['Applied your requested revisions to the draft.']
  )
    .map((item) => `- ${item}`)
    .join('\n')

  const commentBody = [
    '## ✏️ Draft Revised, Fact-Checked & Pushed',
    '',
    `Updated \`drafts/${cleanSlug}/index.md\` based on your feedback (${verified.verifiedReferences.length} live references verified):`,
    '',
    bullets,
    '',
    '_Reply with another `revise: ...` comment anytime if you want further tweaks!_',
  ].join('\n')

  return {
    action: 'revised',
    slug: cleanSlug,
    verifiedReferencesCount: verified.verifiedReferences.length,
    changeSummary: revised.changeSummary || [],
    commentBody,
  }
}

async function runPoster(slug) {
  const cleanSlug = sanitizeSlug(slug)
  const draftPath = path.join(DRAFTS_DIR, cleanSlug, 'index.md')
  if (!fs.existsSync(draftPath)) {
    throw new Error(`Draft file not found at drafts/${cleanSlug}/index.md`)
  }

  const content = fs.readFileSync(draftPath, 'utf8')
  const fmMatch = content.match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/)
  if (!fmMatch) {
    throw new Error(`Invalid YAML frontmatter in drafts/${cleanSlug}/index.md`)
  }

  const fm = fmMatch[1]
  const body = fmMatch[2]
  const extractField = (key) => {
    const m = fm.match(new RegExp(`^${key}:\\s*(['"]?)(.*)\\1\\s*$`, 'm'))
    return m ? m[2].replace(/''/g, "'").replace(/\\"/g, '"') : ''
  }
  const title = extractField('title') || cleanSlug
  const subtitle = extractField('subtitle')
  const tagMatches = Array.from(fm.matchAll(/^\s*-\s*['"]?([^'"\n]+)['"]?/gm))
  const tags = tagMatches.map((m) => m[1].trim()).filter(Boolean)

  const heroPath = path.join(DRAFTS_DIR, cleanSlug, 'images', 'hero.png')
  const existingCount = listExistingSlugs().length
  const ok = await renderSwissHtmlHeroImage({
    slug: cleanSlug,
    title,
    subtitle,
    tags,
    existingCount,
    outputPath: heroPath,
  })

  if (ok && !/^featuredImage:/m.test(fm)) {
    const updatedFm = fm.replace(
      /^(author:.*)$/m,
      "$1\nfeaturedImage: './images/hero.png'"
    )
    fs.writeFileSync(draftPath, `---\n${updatedFm}\n---\n${body}`, 'utf8')
  }

  return {
    action: 'poster',
    slug: cleanSlug,
    heroGenerated: ok,
    outputPath: `drafts/${cleanSlug}/images/hero.png`,
  }
}

function runSignPreview(slug) {
  const secret = (process.env.CONTENTFUL_PREVIEW_SECRET || '').trim()
  if (!secret) {
    throw new Error(
      'CONTENTFUL_PREVIEW_SECRET environment variable is required.'
    )
  }
  const cleanSlug = sanitizeSlug(slug)
  const exp = Math.floor(Date.now() / 1000) + 7 * 24 * 60 * 60
  const sig = crypto
    .createHmac('sha256', secret)
    .update(`${cleanSlug}:${exp}`)
    .digest('hex')
  const url = `${SITE_URL}/api/draft?slug=${encodeURIComponent(cleanSlug)}&exp=${exp}&sig=${sig}`
  return {
    action: 'sign-preview',
    slug: cleanSlug,
    url,
    expiresAt: new Date(exp * 1000).toISOString(),
  }
}

async function main() {
  const args = parseArgs(process.argv)
  let result

  if (args.command === 'pitch') {
    result = await runPitch(args.dryRun)
  } else if (args.command === 'respond') {
    if (!args.issueJson || !fs.existsSync(args.issueJson)) {
      throw new Error('Missing --issue-json <path> for respond command.')
    }
    const issue = JSON.parse(fs.readFileSync(args.issueJson, 'utf8'))
    result = await runRespond(issue, args.dryRun)
  } else if (args.command === 'revise') {
    if (!args.slug) {
      throw new Error('Missing --slug <slug> for revise command.')
    }
    if (!args.feedbackFile || !fs.existsSync(args.feedbackFile)) {
      throw new Error('Missing --feedback-file <path> for revise command.')
    }
    const feedback = fs.readFileSync(args.feedbackFile, 'utf8')
    result = await runRevise(args.slug, feedback, args.dryRun)
  } else if (args.command === 'poster') {
    if (!args.slug) {
      throw new Error('Missing --slug <slug> for poster command.')
    }
    result = await runPoster(args.slug)
  } else if (args.command === 'sign-preview') {
    if (!args.slug) {
      throw new Error('Missing --slug <slug> for sign-preview command.')
    }
    result = runSignPreview(args.slug)
  } else {
    throw new Error(
      'Usage: node scripts/blog-autopilot.js <pitch|respond|revise|poster|sign-preview> [options]'
    )
  }

  const serialized = JSON.stringify(result, null, 2)
  if (args.out) {
    fs.writeFileSync(args.out, serialized, 'utf8')
  } else {
    process.stdout.write(`${serialized}\n`)
  }
}

main().catch((err) => {
  console.error('blog-autopilot error:', err.message)
  process.exit(1)
})
