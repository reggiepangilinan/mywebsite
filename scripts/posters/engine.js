/**
 * Unified 1200x1200 Hero Poster Engine
 *
 * Combines three visual modes into one cohesive, high-variety system:
 *   - Primary (~45%): Y2K × 24 Swiss Designers Remix (classic Swiss motifs
 *     reinterpreted in glossy liquid chrome, International Orange, obsidian,
 *     holographic pearl, and wireframe starbursts)
 *   - Primary (~30%): Pure Y2K Modern Chrome (12 bespoke Y2K compositions across
 *     4 layout modes: split-right, split-left, hero-backdrop, stacked-band)
 *   - Occasional (~25%): OG 24-Designer Swiss International Style
 *
 * All three modes randomly pair with 8 curated display typography presets.
 * Clean artwork guarantee: no sequential numbers, no "SYSTEM // 2026" pills,
 * no designer credits on the poster itself — headline stays in the center
 * vertical safe zone for 16:9 / 1.91:1 blog cards and OG previews.
 */
const crypto = require('crypto')
const fs = require('fs')
const os = require('os')
const path = require('path')
const { execFileSync } = require('child_process')
const { SWISS_DESIGNERS, pickRandomDesigner } = require('./swiss-designers')
const { Y2K_STYLES, pickRandomY2kStyle } = require('./y2k-styles')
const { TYPOGRAPHY_PRESETS, pickRandomTypography } = require('./typography')
const { detectBrandsFromPost, buildBrandCompositionSvg } = require('./brands')

const ENGINE_WEIGHTS = {
  y2kSwiss: 45, // 45% Y2K interpretation of the 24 Swiss designers
  y2k: 30, // 30% Pure Y2K Modern Chrome (75% total Y2K primary)
  swiss: 25, // 25% OG 24-Designer Swiss International Style
}

const Y2K_CHROME_FINISHES = [
  {
    id: 'orange-chrome',
    name: 'International Orange Chrome',
    palette: {
      bg: '#FF4D00',
      bgGrad:
        'radial-gradient(circle at 76% 46%, #FF7A2F 0%, #FF4D00 52%, #D93800 100%)',
      ink: '#FFFFFF',
      accent: '#FFFFFF',
      accent2: '#E2E8F0',
      rule: 'rgba(255, 255, 255, 0.34)',
      chromeLight: ['#FFFFFF', '#E2E8F0', '#475569', '#FFFFFF', '#94A3B8'],
      chromeAccent: ['#FFFFFF', '#FED7AA', '#FF4D00', '#FFFFFF', '#CBD5E1'],
      chromeDark: ['#0F172A', '#94A3B8', '#FFFFFF', '#1E293B', '#64748B'],
      sparkle: '#FFFFFF',
    },
    aiFinish:
      'vibrant International Orange (#FF4D00) ground with glossy 3D liquid-chrome silver metallic geometry and crisp white typography',
  },
  {
    id: 'titanium-cyan',
    name: 'Titanium Obsidian + Cyan Chrome',
    palette: {
      bg: '#0B0D12',
      bgGrad:
        'radial-gradient(circle at 72% 48%, #1C2333 0%, #0D1017 55%, #07080B 100%)',
      ink: '#F8FAFC',
      accent: '#38BDF8',
      accent2: '#A3E635',
      rule: 'rgba(226, 232, 240, 0.24)',
      chromeLight: ['#FFFFFF', '#BAE6FD', '#334155', '#F8FAFC', '#64748B'],
      chromeAccent: ['#38BDF8', '#FFFFFF', '#0284C7', '#A3E635', '#E0F2FE'],
      chromeDark: ['#1E293B', '#64748B', '#E2E8F0', '#0F172A', '#94A3B8'],
      sparkle: '#A3E635',
    },
    aiFinish:
      'deep titanium obsidian (#0B0D12) ground with sculpted 3D silver liquid-chrome forms, ice-cyan and acid-lime specular glints',
  },
  {
    id: 'cobalt-chrome',
    name: 'Electric Cobalt + Silver Chrome',
    palette: {
      bg: '#1638F0',
      bgGrad:
        'radial-gradient(circle at 74% 46%, #3B5BFF 0%, #1638F0 54%, #0B1E9C 100%)',
      ink: '#FFFFFF',
      accent: '#E2E8F0',
      accent2: '#93C5FD',
      rule: 'rgba(255, 255, 255, 0.3)',
      chromeLight: ['#FFFFFF', '#CBD5E1', '#334155', '#FFFFFF', '#94A3B8'],
      chromeAccent: ['#FFFFFF', '#93C5FD', '#1D4ED8', '#FFFFFF', '#DBEAFE'],
      chromeDark: ['#0F172A', '#64748B', '#FFFFFF', '#1E3A8A', '#CBD5E1'],
      sparkle: '#FFFFFF',
    },
    aiFinish:
      'hyper-saturated electric cobalt blue (#1638F0) ground with aerodynamic liquid-chrome silver forms and sharp white Y2K highlights',
  },
  {
    id: 'brushed-acid',
    name: 'Brushed Silver + Acid Lime Chrome',
    palette: {
      bg: '#D8DCE6',
      bgGrad: 'linear-gradient(145deg, #EEF1F6 0%, #CFD5E2 52%, #B6BFCE 100%)',
      ink: '#0E1015',
      accent: '#84CC16',
      accent2: '#334155',
      rule: 'rgba(14, 16, 21, 0.22)',
      chromeLight: ['#0F172A', '#64748B', '#FFFFFF', '#1E293B', '#94A3B8'],
      chromeAccent: ['#A3E635', '#FFFFFF', '#3F6212', '#BEF264', '#1E293B'],
      chromeDark: ['#09090B', '#334155', '#CBD5E1', '#09090B', '#475569'],
      sparkle: '#0E1015',
    },
    aiFinish:
      'brushed metallic silver (#D8DCE6) ground with dark liquid-chrome obsidian geometry, stark black typography, and acid-lime (#A3E635) specular accents',
  },
  {
    id: 'crimson-chrome',
    name: 'Signal Crimson + Chrome',
    palette: {
      bg: '#C80828',
      bgGrad:
        'radial-gradient(circle at 74% 48%, #E61E3F 0%, #C80828 54%, #8F041B 100%)',
      ink: '#FFFDF9',
      accent: '#FFFFFF',
      accent2: '#FDA4AF',
      rule: 'rgba(255, 253, 249, 0.32)',
      chromeLight: ['#FFFFFF', '#E2E8F0', '#334155', '#FFFFFF', '#94A3B8'],
      chromeAccent: ['#FFFFFF', '#FECDD3', '#9F1239', '#FFFFFF', '#E2E8F0'],
      chromeDark: ['#18181B', '#71717A', '#FFFFFF', '#27272A', '#A1A1AA'],
      sparkle: '#FFFFFF',
    },
    aiFinish:
      'saturated Tokyo signal crimson (#C80828) ground with razor-sharp sculpted liquid-chrome geometry and crisp white display typography',
  },
  {
    id: 'obsidian-orange',
    name: 'Obsidian + Electric Orange Chrome',
    palette: {
      bg: '#09090B',
      bgGrad:
        'radial-gradient(circle at 74% 50%, #2B1206 0%, #0E0B0A 52%, #070709 100%)',
      ink: '#FAFAFA',
      accent: '#FF4D00',
      accent2: '#CBD5E1',
      rule: 'rgba(255, 77, 0, 0.34)',
      chromeLight: ['#FFFFFF', '#CBD5E1', '#334155', '#FFFFFF', '#94A3B8'],
      chromeAccent: ['#FFFFFF', '#FF7A2F', '#FF4D00', '#FED7AA', '#9A3412'],
      chromeDark: ['#18181B', '#71717A', '#FF7A2F', '#09090B', '#CBD5E1'],
      sparkle: '#FF4D00',
    },
    aiFinish:
      'pitch obsidian (#09090B) ground with glowing International Orange (#FF4D00) and brushed liquid-chrome metallic geometry',
  },
  {
    id: 'pearl-holo',
    name: 'Iridescent Pearl + Holographic Chrome',
    palette: {
      bg: '#EAEFF7',
      bgGrad:
        'radial-gradient(circle at 76% 45%, #FFFFFF 0%, #E5ECF7 55%, #D3DDF0 100%)',
      ink: '#0F172A',
      accent: '#2563EB',
      accent2: '#7C3AED',
      rule: 'rgba(15, 23, 42, 0.2)',
      chromeLight: ['#0F172A', '#64748B', '#FFFFFF', '#1E293B', '#94A3B8'],
      chromeAccent: ['#C4B5FD', '#38BDF8', '#1E293B', '#F472B6', '#FFFFFF'],
      chromeDark: ['#1E293B', '#38BDF8', '#E2E8F0', '#312E81', '#94A3B8'],
      sparkle: '#0F172A',
    },
    aiFinish:
      'cool iridescent pearl (#EAEFF7) ground with deep obsidian typography and holographic cyan-violet liquid-chrome geometry',
  },
  {
    id: 'emerald-cyber',
    name: 'Cyber Emerald + Chrome',
    palette: {
      bg: '#053B2B',
      bgGrad:
        'radial-gradient(circle at 72% 48%, #0B5E45 0%, #053B2B 54%, #022017 100%)',
      ink: '#F6FBF8',
      accent: '#34D399',
      accent2: '#A7F3D0',
      rule: 'rgba(246, 251, 248, 0.26)',
      chromeLight: ['#FFFFFF', '#A7F3D0', '#1E293B', '#FFFFFF', '#6EE7B7'],
      chromeAccent: ['#34D399', '#FFFFFF', '#065F46', '#A7F3D0', '#ECFDF5'],
      chromeDark: ['#022C22', '#34D399', '#FFFFFF', '#064E3B', '#6EE7B7'],
      sparkle: '#34D399',
    },
    aiFinish:
      'deep cyber emerald (#053B2B) ground with liquid-chrome metallic geometry, neon mint specular glints, and crisp off-white typography',
  },
]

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

async function generateQrSvg(url, darkColor) {
  try {
    const QRCode = require('qrcode')
    return await QRCode.toString(url, {
      type: 'svg',
      margin: 1,
      width: 82,
      color: { dark: darkColor, light: '#00000000' },
    })
  } catch (err) {
    console.warn('QR SVG fallback:', err.message)
    return ''
  }
}

function buildChromeGradient(id, stops) {
  return `<linearGradient id="${id}" x1="0%" y1="0%" x2="100%" y2="100%">
    <stop offset="0%" stop-color="${stops[0]}"/>
    <stop offset="26%" stop-color="${stops[1]}"/>
    <stop offset="52%" stop-color="${stops[2]}"/>
    <stop offset="76%" stop-color="${stops[3]}"/>
    <stop offset="100%" stop-color="${stops[4]}"/>
  </linearGradient>`
}

/**
 * Reinterprets any of the 24 Swiss designers' signature geometric SVG motifs
 * through a Y2K Liquid Chrome finish (metallic gradients, orbital wireframe
 * halo, and sharp 4-point chrome starbursts).
 */
function buildY2kSwissRemix(
  designer,
  finishOverride = null,
  layoutOverride = ''
) {
  const finish =
    finishOverride ||
    Y2K_CHROME_FINISHES[crypto.randomInt(0, Y2K_CHROME_FINISHES.length)]
  const p = finish.palette
  const layoutChoices = ['split-right', 'split-left', 'hero-backdrop']
  const layoutMode =
    layoutOverride || layoutChoices[crypto.randomInt(0, layoutChoices.length)]

  return {
    id: `y2k-${designer.id}`,
    baseDesignerId: designer.id,
    name: `${designer.name} × Y2K (${finish.name})`,
    era: `Y2K Remix · ${designer.era}`,
    engine: 'y2k-swiss',
    layoutMode,
    palette: p,
    aiPromptStyle: `Y2K Modern Liquid Chrome reinterpretation of ${designer.name} (${designer.era}): ${designer.aiPromptStyle} Reimagined in a ${finish.aiFinish} aesthetic with subtle specular glare, wireframe accents, and razor-clean minimalist composition.`,
    buildSvg: () => {
      const innerRaw = designer.buildSvg({
        bg: p.bg,
        ink: 'url(#y2kChromeLight)',
        accent: 'url(#y2kChromeAccent)',
        accent2: 'url(#y2kChromeDark)',
        rule: p.rule,
      })
      const innerContent = innerRaw
        .replace(/^[\s\S]*?<svg[^>]*>/i, '')
        .replace(/<\/svg>\s*$/i, '')

      if (layoutMode === 'hero-backdrop') {
        return `
          <svg viewBox="0 0 1000 1000" width="1000" height="1000" aria-hidden="true">
            <defs>
              ${buildChromeGradient('y2kChromeLight', p.chromeLight)}
              ${buildChromeGradient('y2kChromeAccent', p.chromeAccent)}
              ${buildChromeGradient('y2kChromeDark', p.chromeDark)}
            </defs>
            <g stroke="${p.rule}" stroke-width="1.5" fill="none">
              <circle cx="660" cy="500" r="350" stroke-dasharray="10 10"/>
              <ellipse cx="660" cy="500" rx="420" ry="130" transform="rotate(-22 660 500)"/>
            </g>
            <g transform="translate(360, 200) scale(1.0)" opacity="0.54">
              ${innerContent}
            </g>
            <path d="M 860 150 Q 870 198 918 208 Q 870 218 860 266 Q 850 218 802 208 Q 850 198 860 150 Z" fill="${p.sparkle}" opacity="0.9"/>
          </svg>`
      }

      return `
        <svg viewBox="0 0 600 600" width="600" height="600" aria-hidden="true">
          <defs>
            ${buildChromeGradient('y2kChromeLight', p.chromeLight)}
            ${buildChromeGradient('y2kChromeAccent', p.chromeAccent)}
            ${buildChromeGradient('y2kChromeDark', p.chromeDark)}
          </defs>
          <g stroke="${p.rule}" stroke-width="1.5" fill="none">
            <circle cx="300" cy="300" r="268" stroke-dasharray="8 8"/>
            <ellipse cx="300" cy="300" rx="275" ry="84" transform="rotate(-24 300 300)"/>
          </g>
          <g transform="translate(30, 30) scale(0.9)">
            ${innerContent}
          </g>
          <path d="M 88 86 Q 96 122 132 130 Q 96 138 88 174 Q 80 138 44 130 Q 80 122 88 86 Z" fill="${p.sparkle}"/>
          <path d="M 520 442 Q 525 466 549 471 Q 525 476 520 500 Q 515 476 491 471 Q 515 466 520 442 Z" fill="url(#y2kChromeLight)"/>
        </svg>`
    },
  }
}

/**
 * Selects a poster style using the weighted mix:
 *   - 45% Y2K × 24 Swiss Designers Remix ('y2k-swiss')
 *   - 30% Pure Y2K Modern Chrome ('y2k')
 *   - 25% OG 24-Designer Swiss International Style ('swiss')
 * Paired with a random typography preset from TYPOGRAPHY_PRESETS.
 */
function pickPosterStyle({
  engine = '',
  styleId = '',
  fontId = '',
  finishId = '',
  layoutMode = '',
} = {}) {
  const cleanEngine = String(engine || '')
    .trim()
    .toLowerCase()
  const cleanStyle = String(styleId || '')
    .trim()
    .toLowerCase()
  const cleanFinish = String(finishId || '')
    .trim()
    .toLowerCase()

  const finishOverride = cleanFinish
    ? Y2K_CHROME_FINISHES.find(
        (f) =>
          f.id === cleanFinish || f.name.toLowerCase().includes(cleanFinish)
      ) || null
    : null

  let style
  let chosenEngine = cleanEngine

  if (cleanEngine === 'y2k-swiss') {
    const designer = pickRandomDesigner({ designerId: cleanStyle })
    style = buildY2kSwissRemix(designer, finishOverride, layoutMode)
    chosenEngine = 'y2k-swiss'
  } else if (cleanStyle) {
    const y2kMatch = Y2K_STYLES.find(
      (s) => s.id === cleanStyle || s.name.toLowerCase().includes(cleanStyle)
    )
    if (y2kMatch) {
      style = y2kMatch
      chosenEngine = 'y2k'
    } else if (cleanEngine === 'swiss') {
      style = pickRandomDesigner({ designerId: cleanStyle })
      chosenEngine = 'swiss'
    } else {
      // If a Swiss designer ID is passed with engine=y2k or no engine, support Swiss directly
      style = pickRandomDesigner({ designerId: cleanStyle })
      chosenEngine = 'swiss'
    }
  } else if (cleanEngine === 'y2k') {
    style = pickRandomY2kStyle()
    chosenEngine = 'y2k'
  } else if (cleanEngine === 'swiss') {
    style = pickRandomDesigner()
    chosenEngine = 'swiss'
  } else {
    const roll = crypto.randomInt(0, 100)
    if (roll < ENGINE_WEIGHTS.y2kSwiss) {
      const designer = pickRandomDesigner()
      style = buildY2kSwissRemix(designer, finishOverride, layoutMode)
      chosenEngine = 'y2k-swiss'
    } else if (roll < ENGINE_WEIGHTS.y2kSwiss + ENGINE_WEIGHTS.y2k) {
      style = pickRandomY2kStyle()
      chosenEngine = 'y2k'
    } else {
      style = pickRandomDesigner()
      chosenEngine = 'swiss'
    }
  }

  // Allow OG Swiss to also vary between split-right and split-left when not overridden
  if (chosenEngine === 'swiss' && layoutMode) {
    style = { ...style, layoutMode }
  }

  const typography = pickRandomTypography(fontId)
  return {
    engine: chosenEngine,
    style,
    typography,
    label: `${style.name} · ${typography.name}`,
    aiDirection: `${style.aiPromptStyle} Typography: ${typography.aiFontDirection}.`,
  }
}

async function renderPosterPng({
  slug,
  title,
  subtitle,
  tags,
  body = '',
  useBrands = true,
  siteUrl,
  siteDomain,
  selection,
  outputPath,
}) {
  const chromeBin = findChromeBinary()
  if (!chromeBin) {
    console.warn('Headless Chrome binary not found; cannot render HTML hero.')
    return false
  }

  const picked = selection || pickPosterStyle()
  const { engine, style, typography } = picked
  const palette = style.palette
  const bgCss = palette.bgGrad || palette.bg

  const displayTags = (Array.isArray(tags) ? tags : ['ENGINEERING', 'AI'])
    .slice(0, 3)
    .map((t) => String(t).toUpperCase())
    .join('  /  ')

  const cleanTitle = String(title || 'Engineering Notes').trim()
  const baseFontSize =
    cleanTitle.length > 72 ? 60 : cleanTitle.length > 48 ? 70 : 80
  const longestWord = cleanTitle
    .split(/\s+/)
    .reduce((max, w) => Math.max(max, w.length), 0)
  const wordGuardScale = longestWord > 13 ? 0.76 : longestWord > 10 ? 0.86 : 1
  const headlineSize = Math.round(
    baseFontSize * (typography.fontScale || 1) * wordGuardScale
  )
  const cleanSubtitle = String(subtitle || '')
    .trim()
    .slice(0, 190)

  const qrSvg = await generateQrSvg(siteUrl, palette.ink)
  const isY2k = engine === 'y2k' || engine === 'y2k-swiss'
  const layoutMode = style.layoutMode || 'split-right'
  const detectedBrands = useBrands
    ? detectBrandsFromPost({
        title: cleanTitle,
        subtitle: cleanSubtitle,
        tags,
        body,
      })
    : []
  const artworkSvg =
    detectedBrands.length > 0
      ? buildBrandCompositionSvg({
          brands: detectedBrands,
          palette,
          isY2k,
          layoutMode,
        })
      : style.buildSvg(palette)

  const fontLinkTag = typography.googleFontQuery
    ? `<link rel="preconnect" href="https://fonts.googleapis.com" />
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
<link href="https://fonts.googleapis.com/css2?family=${typography.googleFontQuery}&display=swap" rel="stylesheet" />`
    : ''

  let bodyStageHtml = ''
  if (layoutMode === 'split-left') {
    bodyStageHtml = `
      <div class="art-left">${artworkSvg}</div>
      <div class="copy-right">
        <h1 class="headline">${escapeHtml(cleanTitle)}</h1>
        ${cleanSubtitle ? `<p class="subtitle">${escapeHtml(cleanSubtitle)}</p>` : ''}
      </div>`
  } else if (layoutMode === 'hero-backdrop') {
    bodyStageHtml = `
      <div class="art-backdrop">${artworkSvg}</div>
      <div class="copy-full">
        <h1 class="headline">${escapeHtml(cleanTitle)}</h1>
        ${cleanSubtitle ? `<p class="subtitle">${escapeHtml(cleanSubtitle)}</p>` : ''}
      </div>`
  } else if (layoutMode === 'stacked-band') {
    bodyStageHtml = `
      <div class="stacked-stage">
        <div class="copy-band">
          <h1 class="headline">${escapeHtml(cleanTitle)}</h1>
          ${cleanSubtitle ? `<p class="subtitle">${escapeHtml(cleanSubtitle)}</p>` : ''}
        </div>
        <div class="art-band">${artworkSvg}</div>
      </div>`
  } else {
    bodyStageHtml = `
      <div class="copy-left">
        <h1 class="headline">${escapeHtml(cleanTitle)}</h1>
        ${cleanSubtitle ? `<p class="subtitle">${escapeHtml(cleanSubtitle)}</p>` : ''}
      </div>
      <div class="art-right">${artworkSvg}</div>`
  }

  const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
${fontLinkTag}
<style>
  * { box-sizing: border-box; margin: 0; padding: 0; }
  html, body {
    width: 1200px;
    height: 1200px;
    overflow: hidden;
    background: ${palette.bg};
    color: ${palette.ink};
    font-family: ${typography.subFont};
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
    background: ${bgCss};
  }
  .grain {
    position: absolute;
    inset: 0;
    pointer-events: none;
    opacity: ${isY2k ? '0.12' : '0.14'};
    mix-blend-mode: overlay;
  }
  .cross {
    position: absolute;
    font-size: 19px;
    font-weight: 700;
    opacity: 0.44;
    font-family: ui-monospace, SFMono-Regular, 'Liberation Mono', monospace;
    z-index: 2;
  }
  .c-tl { top: 20px; left: 24px; }
  .c-tr { top: 20px; right: 24px; }
  .c-bl { bottom: 18px; left: 24px; }
  .c-br { bottom: 18px; right: 24px; }
  .eyebrow {
    grid-column: 1 / 13;
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding-bottom: 20px;
    border-bottom: ${isY2k ? '1.5px' : '2px'} solid ${palette.rule};
    font-size: 19px;
    font-weight: 700;
    letter-spacing: 0.15em;
    text-transform: uppercase;
    z-index: 3;
  }
  .copy-left {
    grid-column: 1 / 8;
    display: flex;
    flex-direction: column;
    justify-content: center;
    padding: 36px 14px 36px 0;
    z-index: 3;
  }
  .art-right {
    grid-column: 8 / 13;
    display: flex;
    align-items: center;
    justify-content: center;
    z-index: 1;
  }
  .art-right svg {
    width: 100%;
    max-width: ${isY2k ? '465px' : '440px'};
    height: auto;
  }
  .art-left {
    grid-column: 1 / 6;
    display: flex;
    align-items: center;
    justify-content: center;
    z-index: 1;
  }
  .art-left svg {
    width: 100%;
    max-width: 455px;
    height: auto;
  }
  .copy-right {
    grid-column: 6 / 13;
    display: flex;
    flex-direction: column;
    justify-content: center;
    padding: 36px 0 36px 24px;
    z-index: 3;
  }
  .art-backdrop {
    position: absolute;
    inset: 0;
    display: flex;
    align-items: center;
    justify-content: center;
    pointer-events: none;
    z-index: 1;
  }
  .art-backdrop svg {
    width: 1000px;
    height: 1000px;
  }
  .copy-full {
    grid-column: 1 / 11;
    display: flex;
    flex-direction: column;
    justify-content: center;
    padding: 36px 0;
    z-index: 3;
  }
  .stacked-stage {
    grid-column: 1 / 13;
    display: flex;
    flex-direction: column;
    justify-content: center;
    gap: 34px;
    padding: 20px 0;
    z-index: 3;
  }
  .copy-band {
    max-width: 980px;
  }
  .art-band {
    width: 100%;
    display: flex;
    align-items: center;
    justify-content: flex-start;
  }
  .art-band svg {
    width: 100%;
    max-height: 280px;
    height: auto;
  }
  .headline {
    font-family: ${typography.headlineFont};
    font-size: ${layoutMode === 'hero-backdrop' || layoutMode === 'stacked-band' ? Math.round(headlineSize * 1.06) : headlineSize}px;
    font-weight: ${typography.headlineWeight};
    font-style: ${typography.headlineStyle || 'normal'};
    text-transform: ${typography.headlineTransform};
    line-height: ${typography.headlineLineHeight};
    letter-spacing: ${typography.headlineTracking};
    text-align: left;
    margin-bottom: 26px;
    overflow-wrap: normal;
    word-break: normal;
    text-wrap: balance;
  }
  .subtitle {
    font-family: ${typography.subFont};
    font-size: 25px;
    font-weight: 500;
    line-height: 1.38;
    max-width: 680px;
    opacity: 0.92;
    border-left: 5px solid ${palette.accent};
    padding-left: 20px;
  }
  .footer {
    grid-column: 1 / 13;
    display: flex;
    justify-content: space-between;
    align-items: flex-end;
    padding-top: 20px;
    border-top: ${isY2k ? '1.5px' : '2px'} solid ${palette.rule};
    z-index: 3;
  }
  .domain {
    font-family: ${typography.subFont};
    font-size: 26px;
    font-weight: 800;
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
    ${isY2k ? '<span class="cross c-tl">+</span><span class="cross c-tr">+</span><span class="cross c-bl">+</span><span class="cross c-br">+</span>' : ''}
    <svg class="grain" width="1200" height="1200" aria-hidden="true">
      <filter id="n"><feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="3" stitchTiles="stitch"/></filter>
      <rect width="1200" height="1200" filter="url(#n)"/>
    </svg>
    <div class="eyebrow">
      <span>${escapeHtml(displayTags)}</span>
    </div>
    ${bodyStageHtml}
    <div class="footer">
      <div class="domain">${escapeHtml(siteDomain)}</div>
      <div class="qr">${qrSvg}</div>
    </div>
  </div>
</body>
</html>`

  const safeSlug = String(slug || 'poster')
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, '-')
  const tmpHtml = path.join(os.tmpdir(), `hero-${safeSlug}-${Date.now()}.html`)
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
        `Hero image rendered via HTML/SVG + Chrome (1200x1200, ${picked.engine.toUpperCase()}: ${picked.label}).`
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
      // ignore cleanup error
    }
  }
}

module.exports = {
  ENGINE_WEIGHTS,
  Y2K_CHROME_FINISHES,
  Y2K_STYLES,
  SWISS_DESIGNERS,
  TYPOGRAPHY_PRESETS,
  detectBrandsFromPost,
  buildY2kSwissRemix,
  pickPosterStyle,
  renderPosterPng,
}
