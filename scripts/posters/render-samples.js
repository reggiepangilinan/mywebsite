#!/usr/bin/env node
/**
 * Local CLI preview utility to render 1200x1200 hero posters across all three
 * modes of the unified poster engine:
 *   - y2k-swiss : 24 Swiss Designers reinterpreted in Y2K Liquid Chrome
 *   - y2k       : 12 Pure Y2K Modern Chrome compositions
 *   - swiss     : 24 OG Swiss International Style designs
 *
 * Usage:
 *   node scripts/posters/render-samples.js --list
 *   node scripts/posters/render-samples.js --engine=y2k --style=y2k-orange-chrome --font=syne-wide
 *   node scripts/posters/render-samples.js --engine=y2k-swiss --style=josef-muller-brockmann
 *   node scripts/posters/render-samples.js --all-y2k --out=/tmp/y2k-samples
 *   node scripts/posters/render-samples.js --all-y2k-swiss --out=/tmp/y2k-swiss-samples
 *   node scripts/posters/render-samples.js --all-swiss --out=/tmp/swiss-samples
 */
const fs = require('fs')
const path = require('path')
const os = require('os')
const {
  Y2K_STYLES,
  Y2K_CHROME_FINISHES,
  SWISS_DESIGNERS,
  TYPOGRAPHY_PRESETS,
  pickPosterStyle,
  renderPosterPng,
} = require('./engine')
const { getSiteUrl } = require('../social/lib/site-config')

function parseArgs(argv) {
  const args = {
    list: false,
    engine: '',
    style: '',
    font: '',
    finish: '',
    layout: '',
    allY2k: false,
    allY2kSwiss: false,
    allSwiss: false,
    limit: 6,
    outDir: path.join(os.tmpdir(), 'poster-samples'),
    title: 'Automating My Entire Blog Workflow',
    subtitle: 'GitHub Actions, Gemini & Buffer — $0/mo',
    tags: ['AI', 'GitHub Actions', 'Next.js'],
  }

  for (const raw of argv.slice(2)) {
    if (raw === '--list') args.list = true
    else if (raw === '--all-y2k') args.allY2k = true
    else if (raw === '--all-y2k-swiss') args.allY2kSwiss = true
    else if (raw === '--all-swiss') args.allSwiss = true
    else if (raw.startsWith('--engine='))
      args.engine = raw.slice('--engine='.length).trim()
    else if (raw.startsWith('--style='))
      args.style = raw.slice('--style='.length).trim()
    else if (raw.startsWith('--designer='))
      args.style = raw.slice('--designer='.length).trim()
    else if (raw.startsWith('--font='))
      args.font = raw.slice('--font='.length).trim()
    else if (raw.startsWith('--finish='))
      args.finish = raw.slice('--finish='.length).trim()
    else if (raw.startsWith('--layout='))
      args.layout = raw.slice('--layout='.length).trim()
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

async function main() {
  const args = parseArgs(process.argv)

  if (args.list) {
    console.log(`Pure Y2K Modern Chrome styles (${Y2K_STYLES.length}):`)
    for (const s of Y2K_STYLES) {
      console.log(`  - ${s.id.padEnd(24)} ${s.name} [${s.layoutMode}]`)
    }
    console.log(
      `\nY2K Chrome Finishes for 24-Designer Remix (${Y2K_CHROME_FINISHES.length}):`
    )
    for (const f of Y2K_CHROME_FINISHES) {
      console.log(`  - ${f.id.padEnd(24)} ${f.name}`)
    }
    console.log(
      `\nSwiss Designers (${SWISS_DESIGNERS.length}, supports both y2k-swiss & OG swiss):`
    )
    for (const d of SWISS_DESIGNERS) {
      console.log(`  - ${d.id.padEnd(24)} ${d.name} (${d.era})`)
    }
    console.log(`\nTypography Presets (${TYPOGRAPHY_PRESETS.length}):`)
    for (const t of TYPOGRAPHY_PRESETS) {
      console.log(`  - ${t.id.padEnd(24)} ${t.name}`)
    }
    return
  }

  const siteUrl = getSiteUrl()
  const siteDomain = new URL(siteUrl).hostname.replace(/^www\./, '')
  const queue = []

  if (args.allY2k) {
    Y2K_STYLES.forEach((s, idx) => {
      const font = TYPOGRAPHY_PRESETS[idx % TYPOGRAPHY_PRESETS.length]
      queue.push({
        fileName: `${s.id}.png`,
        selection: pickPosterStyle({
          engine: 'y2k',
          styleId: s.id,
          fontId: args.font || font.id,
        }),
      })
    })
  } else if (args.allY2kSwiss) {
    const layouts = ['split-right', 'split-left', 'hero-backdrop']
    SWISS_DESIGNERS.forEach((d, idx) => {
      const font = TYPOGRAPHY_PRESETS[idx % TYPOGRAPHY_PRESETS.length]
      const finish = Y2K_CHROME_FINISHES[idx % Y2K_CHROME_FINISHES.length]
      const layout = layouts[idx % layouts.length]
      queue.push({
        fileName: `y2k-${d.id}.png`,
        selection: pickPosterStyle({
          engine: 'y2k-swiss',
          styleId: d.id,
          fontId: args.font || font.id,
          finishId: args.finish || finish.id,
          layoutMode: args.layout || layout,
        }),
      })
    })
  } else if (args.allSwiss) {
    const layouts = ['split-right', 'split-left']
    SWISS_DESIGNERS.forEach((d, idx) => {
      const font = TYPOGRAPHY_PRESETS[idx % TYPOGRAPHY_PRESETS.length]
      const layout = layouts[idx % layouts.length]
      queue.push({
        fileName: `${d.id}.png`,
        selection: pickPosterStyle({
          engine: 'swiss',
          styleId: d.id,
          fontId: args.font || font.id,
          layoutMode: args.layout || layout,
        }),
      })
    })
  } else if (args.style) {
    const selection = pickPosterStyle({
      engine: args.engine,
      styleId: args.style,
      fontId: args.font,
      finishId: args.finish,
      layoutMode: args.layout,
    })
    queue.push({
      fileName: `${selection.style.id}.png`,
      selection,
    })
  } else {
    for (let i = 0; i < args.limit; i += 1) {
      const font = TYPOGRAPHY_PRESETS[i % TYPOGRAPHY_PRESETS.length]
      const selection = pickPosterStyle({
        engine: args.engine,
        fontId: args.font || font.id,
        finishId: args.finish,
        layoutMode: args.layout,
      })
      queue.push({
        fileName: `${String(i + 1).padStart(2, '0')}-${selection.style.id}.png`,
        selection,
      })
    }
  }

  fs.mkdirSync(args.outDir, { recursive: true })
  for (const item of queue) {
    const outPath = path.join(args.outDir, item.fileName)
    const ok = await renderPosterPng({
      slug: item.selection.style.id,
      title: args.title,
      subtitle: args.subtitle,
      tags: args.tags,
      siteUrl,
      siteDomain,
      selection: item.selection,
      outputPath: outPath,
    })
    if (!ok) {
      throw new Error(`Failed to render ${item.selection.label}`)
    }
    console.log(
      `✅ [${item.selection.engine.toUpperCase()}] ${item.selection.label} → ${outPath}`
    )
  }
}

main().catch((err) => {
  console.error('❌ Failed to render sample posters:', err.message || err)
  process.exit(1)
})
