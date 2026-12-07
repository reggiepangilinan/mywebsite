/**
 * Curated typography presets for 1200x1200 Y2K & Swiss hero posters.
 * Uses Google Fonts (loaded cleanly by headless Chrome when online) paired with
 * sharp preinstalled Linux/macOS fallbacks so offline renders stay razor-clean.
 */
const crypto = require('crypto')

const TYPOGRAPHY_PRESETS = [
  {
    id: 'syne-wide',
    name: 'Syne Wide Cyber',
    googleFontQuery: 'Syne:wght@700;800&family=Space+Grotesk:wght@500;700',
    headlineFont: "'Syne', 'Liberation Sans', 'Helvetica Neue', sans-serif",
    subFont: "'Space Grotesk', 'Liberation Sans', Helvetica, sans-serif",
    headlineWeight: 800,
    headlineTransform: 'uppercase',
    headlineTracking: '-0.03em',
    headlineLineHeight: 1.0,
    fontScale: 0.68,
    aiFontDirection:
      'wide futuristic Y2K grotesque display typography (Syne ExtraBold / Eurostile Extended vibe), uppercase',
  },
  {
    id: 'unbounded-y2k',
    name: 'Unbounded Geometric Y2K',
    googleFontQuery: 'Unbounded:wght@700;900&family=Inter:wght@500;600',
    headlineFont: "'Unbounded', 'Liberation Sans', 'Arial Black', sans-serif",
    subFont: "'Inter', 'Liberation Sans', Helvetica, sans-serif",
    headlineWeight: 900,
    headlineTransform: 'uppercase',
    headlineTracking: '-0.035em',
    headlineLineHeight: 1.0,
    fontScale: 0.84,
    aiFontDirection:
      'heavy geometric Y2K display typography (Unbounded Black / futuristic wide sans), uppercase',
  },
  {
    id: 'anton-condensed',
    name: 'Anton Tall Condensed',
    googleFontQuery: 'Anton&family=Space+Grotesk:wght@500;700',
    headlineFont: "'Anton', 'Impact', 'Liberation Sans', sans-serif",
    subFont: "'Space Grotesk', 'Liberation Sans', Helvetica, sans-serif",
    headlineWeight: 400,
    headlineTransform: 'uppercase',
    headlineTracking: '0.01em',
    headlineLineHeight: 0.96,
    fontScale: 1.12,
    aiFontDirection:
      'tall monumental condensed poster display typography (Anton / Impact / Swiss condensed grotesque), uppercase',
  },
  {
    id: 'archivo-brutalist',
    name: 'Archivo Black Brutalist',
    googleFontQuery: 'Archivo+Black&family=Inter:wght@500;600',
    headlineFont:
      "'Archivo Black', 'Helvetica Neue', 'Liberation Sans', sans-serif",
    subFont: "'Inter', 'Liberation Sans', Helvetica, sans-serif",
    headlineWeight: 900,
    headlineTransform: 'none',
    headlineTracking: '-0.04em',
    headlineLineHeight: 0.97,
    fontScale: 0.98,
    aiFontDirection:
      'extra-bold heavy brutalist grotesque sans-serif (Archivo Black / Helvetica Black), tight tracking',
  },
  {
    id: 'space-grotesk-tech',
    name: 'Space Grotesk Neo-Tech',
    googleFontQuery: 'Space+Grotesk:wght@500;700',
    headlineFont: "'Space Grotesk', 'Liberation Sans', Helvetica, sans-serif",
    subFont: "'Space Grotesk', 'Liberation Sans', Helvetica, sans-serif",
    headlineWeight: 700,
    headlineTransform: 'none',
    headlineTracking: '-0.045em',
    headlineLineHeight: 0.98,
    fontScale: 1.02,
    aiFontDirection:
      'crisp neo-Swiss technical grotesque typography (Space Grotesk Bold), tight tracking, modern tech editorial',
  },
  {
    id: 'instrument-editorial',
    name: 'Instrument Editorial Serif',
    googleFontQuery:
      'Instrument+Serif:ital@0;1&family=Space+Grotesk:wght@500;700',
    headlineFont: "'Instrument Serif', 'Liberation Serif', Georgia, serif",
    subFont: "'Space Grotesk', 'Liberation Sans', Helvetica, sans-serif",
    headlineWeight: 400,
    headlineStyle: 'italic',
    headlineTransform: 'none',
    headlineTracking: '-0.02em',
    headlineLineHeight: 0.95,
    fontScale: 1.2,
    aiFontDirection:
      'high-contrast modern editorial italic serif headline (Instrument Serif Italic) paired with a crisp grotesque sans-serif subhead',
  },
  {
    id: 'jetbrains-cyber',
    name: 'JetBrains Mono Cyber',
    googleFontQuery: 'JetBrains+Mono:wght@500;800',
    headlineFont:
      "'JetBrains Mono', 'Liberation Mono', 'DejaVu Sans Mono', monospace",
    subFont: "'JetBrains Mono', 'Liberation Mono', monospace",
    headlineWeight: 800,
    headlineTransform: 'uppercase',
    headlineTracking: '-0.04em',
    headlineLineHeight: 1.02,
    fontScale: 0.84,
    aiFontDirection:
      'bold technical Y2K monospace display typography (JetBrains Mono ExtraBold), uppercase, crisp engineering poster aesthetic',
  },
  {
    id: 'oswald-swiss',
    name: 'Oswald Heavy Swiss',
    googleFontQuery: 'Oswald:wght@700&family=Inter:wght@500;600',
    headlineFont: "'Oswald', 'Liberation Sans', 'Helvetica Neue', sans-serif",
    subFont: "'Inter', 'Liberation Sans', Helvetica, sans-serif",
    headlineWeight: 700,
    headlineTransform: 'uppercase',
    headlineTracking: '-0.015em',
    headlineLineHeight: 0.97,
    fontScale: 1.08,
    aiFontDirection:
      'bold condensed Swiss headline typography (Oswald Bold / Univers Condensed), uppercase, sharp poster authority',
  },
]

function pickRandomTypography(fontId = '') {
  const clean = String(fontId || '')
    .trim()
    .toLowerCase()
  if (clean) {
    const found = TYPOGRAPHY_PRESETS.find(
      (f) => f.id === clean || f.name.toLowerCase().includes(clean)
    )
    if (found) return found
    throw new Error(
      `Unknown typography preset "${fontId}". Valid IDs: ${TYPOGRAPHY_PRESETS.map((f) => f.id).join(', ')}`
    )
  }
  return TYPOGRAPHY_PRESETS[crypto.randomInt(0, TYPOGRAPHY_PRESETS.length)]
}

module.exports = {
  TYPOGRAPHY_PRESETS,
  pickRandomTypography,
}
