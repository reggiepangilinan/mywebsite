/**
 * Context-Aware Brand & Stack Logo Catalog for 1200x1200 Hero Posters
 *
 * Automatically detects brands/technologies mentioned in a blog post's tags,
 * title, or subtitle and renders crisp, monochrome/chrome vector logo marks
 * integrated into the Y2K or Swiss poster composition.
 *
 * If no brands match, the caller cleanly reverts to abstract Y2K / Swiss art.
 */

const BRAND_CATALOG = [
  {
    id: 'github',
    label: 'GITHUB',
    patterns: [/\bgithub\s+actions\b/i, /\bgithub\b/i],
    // Classic Octocat silhouette normalized to 0..64
    svgPath: (fg) => `
      <path fill="${fg}" fill-rule="evenodd" clip-rule="evenodd" d="M32 6C17.64 6 6 17.64 6 32c0 11.49 7.45 21.23 17.78 24.67 1.3.24 1.78-.56 1.78-1.25 0-.62-.02-2.66-.04-4.83-7.23 1.57-8.76-3.07-8.76-3.07-1.18-3-2.89-3.8-2.89-3.8-2.36-1.61.18-1.58.18-1.58 2.61.18 3.98 2.68 3.98 2.68 2.32 3.97 6.08 2.82 7.56 2.16.23-1.68.91-2.82 1.65-3.47-5.77-.66-11.84-2.89-11.84-12.85 0-2.84 1.01-5.16 2.68-6.98-.27-.66-1.16-3.3.25-6.88 0 0 2.18-.7 7.15 2.66A24.9 24.9 0 0 1 32 18.6c2.21.01 4.43.3 6.51.87 4.96-3.36 7.14-2.66 7.14-2.66 1.42 3.58.53 6.22.26 6.88 1.67 1.82 2.68 4.14 2.68 6.98 0 9.99-6.08 12.18-11.87 12.83.93.8 1.76 2.39 1.76 4.82 0 3.48-.03 6.28-.03 7.13 0 .7.47 1.5 1.79 1.25C50.56 53.22 58 43.49 58 32 58 17.64 46.36 6 32 6Z"/>`,
  },
  {
    id: 'buffer',
    label: 'BUFFER',
    patterns: [/\bbuffer\b/i],
    // Buffer 3-layer stacked isometric mark normalized to 0..64
    svgPath: (fg) => `
      <path fill="${fg}" d="M32 9L8 20.5 32 32l24-11.5L32 9Z"/>
      <path fill="${fg}" opacity="0.82" d="M8 31.8l5.6-2.7L32 37.9l18.4-8.8 5.6 2.7L32 43.3 8 31.8Z"/>
      <path fill="${fg}" opacity="0.65" d="M8 43.2l5.6-2.7L32 49.3l18.4-8.8 5.6 2.7L32 54.7 8 43.2Z"/>`,
  },
  {
    id: 'nextjs',
    label: 'NEXT.JS',
    patterns: [/\bnext\.?js\b/i],
    // Next.js circular N mark normalized to 0..64
    svgPath: (fg, bg) => `
      <circle cx="32" cy="32" r="25" fill="${fg}"/>
      <path d="M23 44V20l22 29" fill="none" stroke="${bg}" stroke-width="5.2" stroke-linecap="square" stroke-linejoin="miter"/>
      <line x1="41" y1="20" x2="41" y2="34" stroke="${bg}" stroke-width="5.2" stroke-linecap="square"/>`,
  },
  {
    id: 'contentful',
    label: 'CONTENTFUL',
    patterns: [/\bcontentful\b/i],
    // Contentful 3-node interlocking arc mark
    svgPath: (fg) => `
      <path fill="none" stroke="${fg}" stroke-width="5.5" stroke-linecap="round" d="M44 18a17 17 0 1 0 0 28"/>
      <circle cx="44" cy="18" r="6.5" fill="${fg}"/>
      <circle cx="44" cy="46" r="6.5" fill="${fg}"/>
      <circle cx="17" cy="32" r="6.5" fill="${fg}"/>`,
  },
  {
    id: 'netlify',
    label: 'NETLIFY',
    patterns: [/\bnetlify\b/i],
    // Netlify diamond + crossbars mark
    svgPath: (fg) => `
      <polygon points="32,7 57,32 32,57 7,32" fill="none" stroke="${fg}" stroke-width="4.5"/>
      <line x1="32" y1="7" x2="32" y2="57" stroke="${fg}" stroke-width="3.5"/>
      <line x1="7" y1="32" x2="57" y2="32" stroke="${fg}" stroke-width="3.5"/>
      <polygon points="32,20 44,32 32,44 20,32" fill="${fg}"/>`,
  },
  {
    id: 'react',
    label: 'REACT',
    patterns: [/\breact\b/i],
    svgPath: (fg) => `
      <circle cx="32" cy="32" r="5" fill="${fg}"/>
      <g fill="none" stroke="${fg}" stroke-width="3">
        <ellipse cx="32" cy="32" rx="24" ry="9.5"/>
        <ellipse cx="32" cy="32" rx="24" ry="9.5" transform="rotate(60 32 32)"/>
        <ellipse cx="32" cy="32" rx="24" ry="9.5" transform="rotate(120 32 32)"/>
      </g>`,
  },
  {
    id: 'azure',
    label: 'AZURE',
    patterns: [/\bazure\b/i],
    svgPath: (fg) => `
      <polygon points="29,11 10,51 23,51 35,23" fill="${fg}" opacity="0.82"/>
      <polygon points="33,19 25,38 39,46 18,51 54,51 38,11" fill="${fg}"/>`,
  },
  {
    id: 'dotnet',
    label: '.NET',
    patterns: [/(?:^|\s)\.net\b/i, /\bdotnet\b/i, /\bc#\b/i],
    svgPath: (fg, bg) => `
      <rect x="8" y="14" width="48" height="36" rx="8" fill="${fg}"/>
      <text x="32" y="39" text-anchor="middle" font-family="Arial Black, Liberation Sans, sans-serif" font-size="18" font-weight="900" fill="${bg}">.NET</text>`,
  },
  {
    id: 'nodejs',
    label: 'NODE.JS',
    patterns: [/\bnode\.?js\b/i],
    svgPath: (fg, bg) => `
      <polygon points="32,6 55,19 55,45 32,58 9,45 9,19" fill="${fg}"/>
      <text x="32" y="38" text-anchor="middle" font-family="Arial Black, Liberation Sans, sans-serif" font-size="17" font-weight="900" fill="${bg}">JS</text>`,
  },
  {
    id: 'typescript',
    label: 'TYPESCRIPT',
    patterns: [/\btypescript\b/i],
    svgPath: (fg, bg) => `
      <rect x="10" y="10" width="44" height="44" rx="7" fill="${fg}"/>
      <text x="36" y="47" text-anchor="middle" font-family="Arial Black, Liberation Sans, sans-serif" font-size="22" font-weight="900" fill="${bg}">TS</text>`,
  },
  {
    id: 'x',
    label: 'X',
    patterns: [/\bx\s*\(twitter\)/i, /\bto\s+x\b/i, /\btwitter\b/i],
    svgPath: (fg) => `
      <path fill="${fg}" d="M12 10h11l11 16 13-16h7L37 30l17 24H43L31 37 17 54h-7l18-21L12 10Zm7 4 26 36h4L23 14h-4Z"/>`,
  },
  {
    id: 'instagram',
    label: 'INSTAGRAM',
    patterns: [/\binstagram\b/i],
    svgPath: (fg) => `
      <rect x="11" y="11" width="42" height="42" rx="12" fill="none" stroke="${fg}" stroke-width="4.5"/>
      <circle cx="32" cy="32" r="10" fill="none" stroke="${fg}" stroke-width="4.5"/>
      <circle cx="44" cy="20" r="3" fill="${fg}"/>`,
  },
  {
    id: 'linkedin',
    label: 'LINKEDIN',
    patterns: [/\blinkedin\b/i],
    svgPath: (fg, bg) => `
      <rect x="10" y="10" width="44" height="44" rx="8" fill="${fg}"/>
      <text x="32" y="42" text-anchor="middle" font-family="Arial Black, Liberation Sans, sans-serif" font-size="26" font-weight="900" fill="${bg}">in</text>`,
  },
  {
    id: 'docker',
    label: 'DOCKER',
    patterns: [/\bdocker\b/i],
    svgPath: (fg) => `
      <g fill="${fg}">
        <rect x="14" y="24" width="7" height="6"/>
        <rect x="23" y="24" width="7" height="6"/>
        <rect x="32" y="24" width="7" height="6"/>
        <rect x="23" y="16" width="7" height="6"/>
        <rect x="32" y="16" width="7" height="6"/>
        <path d="M10 33h40c-1 10-8 17-20 17-12 0-20-6-20-17Z"/>
      </g>`,
  },
  {
    id: 'vercel',
    label: 'VERCEL',
    patterns: [/\bvercel\b/i],
    svgPath: (fg) => `<polygon points="32,10 56,52 8,52" fill="${fg}"/>`,
  },
]

/**
 * Detects up to 3 brands from post tags, title, subtitle, and body content
 * (prioritizing tags -> title -> subtitle -> body).
 */
function detectBrandsFromPost({
  title = '',
  subtitle = '',
  tags = [],
  body = '',
} = {}) {
  const matched = []
  const seen = new Set()

  const scanText = (text) => {
    const str = String(text || '')
    for (const brand of BRAND_CATALOG) {
      if (seen.has(brand.id)) continue
      if (brand.patterns.some((re) => re.test(str))) {
        seen.add(brand.id)
        matched.push(brand)
        if (matched.length >= 3) return
      }
    }
  }

  // Prioritize explicit tags first, then title, subtitle, and full body content
  if (Array.isArray(tags)) {
    for (const tag of tags) {
      scanText(tag)
      if (matched.length >= 3) break
    }
  }
  if (matched.length < 3) scanText(title)
  if (matched.length < 3) scanText(subtitle)
  if (matched.length < 3) scanText(body)

  return matched
}

function renderBrandTile({ brand, x, y, size, isY2k, palette }) {
  const r = Math.round(size * 0.22)
  const iconPad = Math.round(size * 0.2)
  const iconSize = size - iconPad * 2
  const fg = palette.ink
  const bg = palette.bg
  const cardFill = isY2k ? 'url(#brandTileBg)' : 'rgba(255,255,255,0.06)'
  const cardStroke = isY2k ? 'url(#brandChromeBorder)' : palette.rule

  return `
    <g transform="translate(${x}, ${y})">
      <rect x="0" y="0" width="${size}" height="${size}" rx="${r}" fill="${cardFill}" stroke="${cardStroke}" stroke-width="${isY2k ? '3.5' : '2.5'}"/>
      <g transform="translate(${iconPad}, ${iconPad}) scale(${(iconSize / 64).toFixed(4)})">
        ${brand.svgPath(fg, bg)}
      </g>
      <text x="${Math.round(size / 2)}" y="${size + 26}" text-anchor="middle" font-family="ui-monospace, SFMono-Regular, Liberation Mono, monospace" font-size="14" font-weight="700" letter-spacing="2.2" fill="${fg}" opacity="0.78">${brand.label}</text>
    </g>`
}

/**
 * Builds a context-aware Y2K Chrome or OG Swiss brand-logo composition SVG
 * tailored to the poster's layoutMode.
 */
function buildBrandCompositionSvg({ brands, palette, isY2k, layoutMode }) {
  const isLightBg = /^#(e|f|d)/i.test(String(palette.bg || ''))
  const tileBgStart = isLightBg
    ? 'rgba(255,255,255,0.78)'
    : 'rgba(255,255,255,0.09)'
  const tileBgEnd = isLightBg ? 'rgba(203,213,225,0.55)' : 'rgba(15,23,42,0.72)'

  const defs = `
    <defs>
      <linearGradient id="brandChromeBorder" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="#FFFFFF"/>
        <stop offset="30%" stop-color="#CBD5E1"/>
        <stop offset="55%" stop-color="${palette.accent}"/>
        <stop offset="80%" stop-color="#FFFFFF"/>
        <stop offset="100%" stop-color="#64748B"/>
      </linearGradient>
      <linearGradient id="brandTileBg" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="${tileBgStart}"/>
        <stop offset="100%" stop-color="${tileBgEnd}"/>
      </linearGradient>
    </defs>`

  if (layoutMode === 'stacked-band') {
    const count = brands.length
    const size = 148
    const gap = 86
    const totalW = count * size + (count - 1) * gap
    const startX = Math.round((1000 - totalW) / 2)
    const y = 72
    const connectors = []
    for (let i = 0; i < count - 1; i++) {
      const x1 = startX + i * (size + gap) + size + 12
      const x2 = x1 + gap - 24
      const cy = y + Math.round(size / 2)
      connectors.push(
        `<line x1="${x1}" y1="${cy}" x2="${x2}" y2="${cy}" stroke="${isY2k ? 'url(#brandChromeBorder)' : palette.accent}" stroke-width="3" stroke-dasharray="6 6"/>` +
          `<circle cx="${Math.round((x1 + x2) / 2)}" cy="${cy}" r="5" fill="${palette.accent}"/>`
      )
    }

    const tiles = brands
      .map((brand, i) =>
        renderBrandTile({
          brand,
          x: startX + i * (size + gap),
          y,
          size,
          isY2k,
          palette,
        })
      )
      .join('')

    return `
      <svg viewBox="0 0 1000 320" width="1000" height="320" aria-hidden="true">
        ${defs}
        <g stroke="${palette.rule}" stroke-width="1.5" fill="none">
          <line x1="40" y1="146" x2="960" y2="146"/>
          <rect x="40" y="34" width="920" height="236" rx="32" stroke-dasharray="8 8"/>
        </g>
        ${connectors.join('')}
        ${tiles}
      </svg>`
  }

  if (layoutMode === 'hero-backdrop') {
    const positions =
      brands.length === 1
        ? [{ x: 640, y: 380, size: 220 }]
        : brands.length === 2
          ? [
              { x: 590, y: 240, size: 185 },
              { x: 720, y: 500, size: 185 },
            ]
          : [
              { x: 640, y: 170, size: 165 },
              { x: 520, y: 450, size: 165 },
              { x: 760, y: 540, size: 165 },
            ]

    const tiles = brands
      .map((brand, i) =>
        renderBrandTile({ brand, ...positions[i], isY2k, palette })
      )
      .join('')

    return `
      <svg viewBox="0 0 1000 1000" width="1000" height="1000" aria-hidden="true">
        ${defs}
        <g stroke="${palette.rule}" stroke-width="1.5" fill="none" opacity="0.7">
          <circle cx="700" cy="490" r="320" stroke-dasharray="10 10"/>
          <ellipse cx="700" cy="490" rx="380" ry="120" transform="rotate(-24 700 490)"/>
        </g>
        <g opacity="0.88">${tiles}</g>
      </svg>`
  }

  // Default split-right / split-left (600x600 stage)
  let positions = []
  let connectors = ''

  if (brands.length === 1) {
    positions = [{ x: 185, y: 175, size: 230 }]
  } else if (brands.length === 2) {
    positions = [
      { x: 90, y: 115, size: 175 },
      { x: 335, y: 295, size: 175 },
    ]
    connectors = `
      <line x1="265" y1="202" x2="335" y2="382" stroke="${isY2k ? 'url(#brandChromeBorder)' : palette.accent}" stroke-width="3" stroke-dasharray="7 7"/>
      <circle cx="300" cy="292" r="7" fill="${palette.accent}"/>`
  } else {
    positions = [
      { x: 222, y: 66, size: 156 },
      { x: 68, y: 344, size: 156 },
      { x: 376, y: 344, size: 156 },
    ]
    connectors = `
      <line x1="274" y1="268" x2="176" y2="338" stroke="${isY2k ? 'url(#brandChromeBorder)' : palette.accent}" stroke-width="2.5" stroke-dasharray="6 6"/>
      <line x1="326" y1="268" x2="424" y2="338" stroke="${isY2k ? 'url(#brandChromeBorder)' : palette.accent}" stroke-width="2.5" stroke-dasharray="6 6"/>
      <line x1="234" y1="422" x2="366" y2="422" stroke="${isY2k ? 'url(#brandChromeBorder)' : palette.accent}" stroke-width="2.5" stroke-dasharray="6 6"/>
      <circle cx="300" cy="316" r="7" fill="${palette.accent}"/>`
  }

  const tiles = brands
    .map((brand, i) =>
      renderBrandTile({ brand, ...positions[i], isY2k, palette })
    )
    .join('')

  return `
    <svg viewBox="0 0 600 600" width="600" height="600" aria-hidden="true">
      ${defs}
      <g stroke="${palette.rule}" stroke-width="1.5" fill="none">
        <circle cx="300" cy="300" r="258" stroke-dasharray="8 8"/>
        <ellipse cx="300" cy="300" rx="268" ry="88" transform="rotate(-24 300 300)"/>
      </g>
      ${connectors}
      ${tiles}
    </svg>`
}

module.exports = {
  BRAND_CATALOG,
  detectBrandsFromPost,
  buildBrandCompositionSvg,
}
