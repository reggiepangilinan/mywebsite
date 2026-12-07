#!/usr/bin/env node
/**
 * Local CLI preview utility to render 1200x1200 Swiss hero posters for any
 * specific designer or a randomized sample batch.
 *
 * Usage:
 *   node scripts/posters/render-samples.js --list
 *   node scripts/posters/render-samples.js --designer=josef-muller-brockmann
 *   node scripts/posters/render-samples.js --limit=4 --out=/tmp/swiss-samples
 */
const fs = require('fs')
const path = require('path')
const os = require('os')
const { execFileSync } = require('child_process')
const {
  SWISS_DESIGNERS,
  listDesigners,
  pickRandomDesigner,
} = require('./swiss-designers')
const { getSiteUrl } = require('../social/lib/site-config')

function parseArgs(argv) {
  const args = {
    list: false,
    designer: '',
    limit: 4,
    outDir: path.join(os.tmpdir(), 'swiss-poster-samples'),
    title: 'Automating My Entire Blog Workflow',
    subtitle: 'GitHub Actions, Gemini & Buffer — $0/mo',
    tags: ['AI', 'GitHub Actions', 'Next.js'],
  }

  for (const raw of argv.slice(2)) {
    if (raw === '--list') args.list = true
    else if (raw.startsWith('--designer='))
      args.designer = raw.slice('--designer='.length).trim()
    else if (raw.startsWith('--limit=')) {
      const n = Number(raw.slice('--limit='.length))
      if (Number.isFinite(n) && n > 0) args.limit = Math.floor(n)
    } else if (raw.startsWith('--out='))
      args.outDir = path.resolve(raw.slice('--out='.length).trim())
    else if (raw.startsWith('--title='))
      args.title = raw.slice('--title='.length).trim()
    else if (raw.startsWith('--subtitle='))
      args.subtitle = raw.slice('--subtitle='.length).trim()
  }
  return args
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
      // try next
    }
  }
  return ''
}

async function generateQrSvg(url, darkColor) {
  const QRCode = require('qrcode')
  return QRCode.toString(url, {
    type: 'svg',
    margin: 1,
    width: 82,
    color: { dark: darkColor, light: '#00000000' },
  })
}

async function renderDesignerPoster({
  designer,
  title,
  subtitle,
  tags,
  outputPath,
}) {
  const chromeBin = findChromeBinary()
  if (!chromeBin) {
    throw new Error('No headless Chrome/Chromium binary found on PATH.')
  }

  const siteUrl = getSiteUrl()
  const siteDomain = new URL(siteUrl).hostname.replace(/^www\./, '')
  const palette = designer.palette
  const displayTags = (Array.isArray(tags) ? tags : ['ENGINEERING', 'AI'])
    .slice(0, 3)
    .map((t) => String(t).toUpperCase())
    .join('  /  ')
  const cleanTitle = String(title || 'Engineering Notes').trim()
  const titleFontSize =
    cleanTitle.length > 72 ? 62 : cleanTitle.length > 48 ? 72 : 82
  const cleanSubtitle = String(subtitle || '')
    .trim()
    .slice(0, 190)

  const qrSvg = await generateQrSvg(siteUrl, palette.ink)
  const artworkSvg = designer.buildSvg(palette)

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
    font-size: ${titleFontSize}px;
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
      <div class="domain">${escapeHtml(siteDomain)}</div>
      <div class="qr">${qrSvg}</div>
    </div>
  </div>
</body>
</html>`

  const tmpHtml = path.join(
    os.tmpdir(),
    `sample-${designer.id}-${Date.now()}.html`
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
  } finally {
    try {
      fs.unlinkSync(tmpHtml)
    } catch {
      // ignore cleanup error
    }
  }
}

async function main() {
  const args = parseArgs(process.argv)

  if (args.list) {
    console.log(`Available Swiss designers (${SWISS_DESIGNERS.length}):`)
    for (const d of listDesigners()) {
      console.log(`  - ${d.id.padEnd(24)} ${d.name} (${d.era})`)
    }
    return
  }

  const chosen = []
  if (args.designer) {
    chosen.push(pickRandomDesigner({ designerId: args.designer }))
  } else {
    const used = []
    const count = Math.min(args.limit, SWISS_DESIGNERS.length)
    for (let i = 0; i < count; i += 1) {
      const d = pickRandomDesigner({ avoidIds: used })
      used.push(d.id)
      chosen.push(d)
    }
  }

  fs.mkdirSync(args.outDir, { recursive: true })
  for (const designer of chosen) {
    const outPath = path.join(args.outDir, `${designer.id}.png`)
    await renderDesignerPoster({
      designer,
      title: args.title,
      subtitle: args.subtitle,
      tags: args.tags,
      outputPath: outPath,
    })
    console.log(`✅ Rendered ${designer.name} → ${outPath}`)
  }
}

main().catch((err) => {
  console.error('❌ Failed to render sample posters:', err.message || err)
  process.exit(1)
})
