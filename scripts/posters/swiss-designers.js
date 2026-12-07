/**
 * 24-Designer Randomized Swiss & Modernist Poster Catalog
 *
 * Powers both:
 *   1. Code-generated 1200x1200 HTML/SVG + headless Chrome posters
 *   2. Gemini AI Image Generation art-direction prompts
 *
 * Every designer profile defines an authentic palette, layout mode, bespoke
 * procedural SVG motif, and AI art-direction brief while keeping headline copy
 * inside the center vertical safe zone for 16:9 / 1.91:1 blog & OG previews.
 */
const crypto = require('crypto')

const SWISS_DESIGNERS = [
  {
    id: 'josef-muller-brockmann',
    name: 'Josef Müller-Brockmann',
    era: 'Zurich Concrete / Musica Viva',
    layoutMode: 'split-right',
    palette: {
      bg: '#0B3D91',
      ink: '#F7F5EE',
      accent: '#FF4B3E',
      accent2: '#93C5FD',
      rule: 'rgba(247, 245, 238, 0.28)',
    },
    aiPromptStyle:
      'Inspired by Josef Müller-Brockmann (Musica Viva era): mathematical concentric quarter-circle arcs, strict diagonal modular grid, deep cobalt blue ground (#0B3D91), crisp off-white and signal red geometric arcs, razor-sharp Akzidenz-Grotesk / Helvetica Black hierarchy.',
    buildSvg: (p) => `
      <svg viewBox="0 0 600 600" width="600" height="600" aria-hidden="true">
        <g transform="translate(560,560)">
          <path d="M -520 0 A 520 520 0 0 1 0 -520 L 0 -455 A 455 455 0 0 0 -455 0 Z" fill="${p.ink}" opacity="0.92"/>
          <path d="M -420 0 A 420 420 0 0 1 0 -420 L 0 -350 A 350 350 0 0 0 -350 0 Z" fill="${p.accent}"/>
          <path d="M -315 0 A 315 315 0 0 1 0 -315 L 0 -255 A 255 255 0 0 0 -255 0 Z" fill="${p.ink}" opacity="0.88"/>
          <path d="M -220 0 A 220 220 0 0 1 0 -220 L 0 -165 A 165 165 0 0 0 -165 0 Z" fill="${p.accent2}" opacity="0.85"/>
          <path d="M -130 0 A 130 130 0 0 1 0 -130 L 0 -75 A 75 75 0 0 0 -75 0 Z" fill="${p.accent}"/>
        </g>
        <line x1="40" y1="560" x2="560" y2="40" stroke="${p.rule}" stroke-width="2"/>
      </svg>`,
  },
  {
    id: 'armin-hofmann',
    name: 'Armin Hofmann',
    era: 'Basel School of Design',
    layoutMode: 'split-right',
    palette: {
      bg: '#0D0D0D',
      ink: '#F5F3EE',
      accent: '#D93829',
      accent2: '#A3A3A3',
      rule: 'rgba(245, 243, 238, 0.24)',
    },
    aiPromptStyle:
      'Inspired by Armin Hofmann (Basel School): stark high-contrast black and off-white figure-ground tension, monumental organic-meets-geometric curved cutouts intersecting crisp rectangles, single vermilion red accent, radical point-line-plane abstraction.',
    buildSvg: (p) => `
      <svg viewBox="0 0 600 600" width="600" height="600" aria-hidden="true">
        <rect x="60" y="50" width="480" height="500" fill="${p.ink}"/>
        <circle cx="240" cy="240" r="185" fill="${p.bg}"/>
        <circle cx="410" cy="400" r="135" fill="${p.bg}"/>
        <circle cx="410" cy="400" r="68" fill="${p.accent}"/>
        <rect x="60" y="290" width="210" height="28" fill="${p.ink}"/>
      </svg>`,
  },
  {
    id: 'emil-ruder',
    name: 'Emil Ruder',
    era: 'Basel Typographic Architecture',
    layoutMode: 'minimal-editorial',
    palette: {
      bg: '#1A1A18',
      ink: '#F4F1EA',
      accent: '#C89B3C',
      accent2: '#6B7280',
      rule: 'rgba(244, 241, 234, 0.22)',
    },
    aiPromptStyle:
      'Inspired by Emil Ruder (Typographie): pure typographic architecture where generous asymmetric negative space acts as active form, warm charcoal ground (#1A1A18), ultra-clean hairline orthogonal grid lines, single warm ochre vertical rule, quiet Swiss perfection.',
    buildSvg: (p) => `
      <svg viewBox="0 0 600 600" width="600" height="600" aria-hidden="true">
        <line x1="120" y1="30" x2="120" y2="570" stroke="${p.rule}" stroke-width="2"/>
        <line x1="280" y1="30" x2="280" y2="570" stroke="${p.rule}" stroke-width="2"/>
        <line x1="440" y1="30" x2="440" y2="570" stroke="${p.rule}" stroke-width="2"/>
        <line x1="30" y1="180" x2="570" y2="180" stroke="${p.rule}" stroke-width="2"/>
        <line x1="30" y1="360" x2="570" y2="360" stroke="${p.rule}" stroke-width="2"/>
        <rect x="280" y="180" width="160" height="180" fill="${p.accent}"/>
        <rect x="120" y="360" width="160" height="24" fill="${p.ink}"/>
        <circle cx="440" cy="180" r="14" fill="${p.ink}"/>
      </svg>`,
  },
  {
    id: 'max-huber',
    name: 'Max Huber',
    era: 'Kinetic Jazz / Overprint Modernism',
    layoutMode: 'split-right',
    palette: {
      bg: '#0E1F3D',
      ink: '#FAF7F0',
      accent: '#E63946',
      accent2: '#F4A261',
      rule: 'rgba(250, 247, 240, 0.25)',
    },
    aiPromptStyle:
      'Inspired by Max Huber (Monza & Jazz posters): kinetic overlapping transparent CMY/overprint geometric bands, energetic diagonal motion on deep navy (#0E1F3D), layered crimson and warm amber ribbons with crisp intersecting circles.',
    buildSvg: (p) => `
      <svg viewBox="0 0 600 600" width="600" height="600" aria-hidden="true">
        <g transform="rotate(-24 300 300)">
          <rect x="40" y="130" width="520" height="72" fill="${p.accent}" opacity="0.86"/>
          <rect x="40" y="235" width="520" height="72" fill="${p.accent2}" opacity="0.82"/>
          <rect x="40" y="340" width="520" height="72" fill="${p.ink}" opacity="0.9"/>
        </g>
        <g transform="rotate(32 300 300)">
          <rect x="120" y="60" width="90" height="480" fill="${p.accent}" opacity="0.68"/>
          <circle cx="320" cy="300" r="130" fill="${p.accent2}" opacity="0.72"/>
        </g>
      </svg>`,
  },
  {
    id: 'karl-gerstner',
    name: 'Karl Gerstner',
    era: 'Designing Programmes / Algorithmic Swiss',
    layoutMode: 'split-right',
    palette: {
      bg: '#0E4D3A',
      ink: '#F6F3EB',
      accent: '#E76F51',
      accent2: '#2A9D8F',
      rule: 'rgba(246, 243, 235, 0.26)',
    },
    aiPromptStyle:
      'Inspired by Karl Gerstner (Designing Programmes): algorithmic modular matrix, recursive systematic square subdivisions on deep forest emerald (#0E4D3A), burnt coral (#E76F51) and off-white geometric precision, mathematical Swiss clarity.',
    buildSvg: (p) => `
      <svg viewBox="0 0 600 600" width="600" height="600" aria-hidden="true">
        <rect x="40" y="40" width="520" height="520" fill="none" stroke="${p.ink}" stroke-width="6"/>
        <rect x="40" y="40" width="260" height="260" fill="${p.accent}"/>
        <rect x="300" y="40" width="130" height="130" fill="${p.ink}"/>
        <rect x="430" y="170" width="130" height="130" fill="${p.accent2}"/>
        <rect x="40" y="300" width="130" height="130" fill="${p.ink}"/>
        <rect x="170" y="430" width="130" height="130" fill="${p.accent2}"/>
        <rect x="300" y="300" width="260" height="260" fill="none" stroke="${p.ink}" stroke-width="6"/>
        <rect x="365" y="365" width="130" height="130" fill="${p.accent}"/>
        <rect x="405" y="405" width="50" height="50" fill="${p.bg}"/>
      </svg>`,
  },
  {
    id: 'max-bill',
    name: 'Max Bill',
    era: 'Zurich Concrete Art',
    layoutMode: 'split-right',
    palette: {
      bg: '#C88A1E',
      ink: '#121210',
      accent: '#F6F2E7',
      accent2: '#8B1E1E',
      rule: 'rgba(18, 18, 16, 0.25)',
    },
    aiPromptStyle:
      'Inspired by Max Bill (Concrete Art): pure mathematical geometry, nested rotated squares and precision diagonal bisecting planes on warm ochre gold (#C88A1E) with deep black ink and crisp off-white luminous symmetry-breaking.',
    buildSvg: (p) => `
      <svg viewBox="0 0 600 600" width="600" height="600" aria-hidden="true">
        <g transform="translate(300,300)">
          <rect x="-210" y="-210" width="420" height="420" fill="${p.ink}" transform="rotate(45)"/>
          <rect x="-150" y="-150" width="300" height="300" fill="${p.accent}" transform="rotate(0)"/>
          <rect x="-105" y="-105" width="210" height="210" fill="${p.accent2}" transform="rotate(45)"/>
          <rect x="-65" y="-65" width="130" height="130" fill="${p.bg}" transform="rotate(0)"/>
        </g>
      </svg>`,
  },
  {
    id: 'carlo-vivarelli',
    name: 'Carlo Vivarelli',
    era: 'Constructivist Swiss Monumentalism',
    layoutMode: 'split-right',
    palette: {
      bg: '#B91C1C',
      ink: '#FAF8F5',
      accent: '#111111',
      accent2: '#FDE68A',
      rule: 'rgba(250, 248, 245, 0.28)',
    },
    aiPromptStyle:
      'Inspired by Carlo Vivarelli (Neue Grafik): stark Constructivist Swiss monumentalism, signal crimson ground (#B91C1C), dramatic black diagonal wedge slicing across crisp off-white architectural planes, commanding high-contrast simplicity.',
    buildSvg: (p) => `
      <svg viewBox="0 0 600 600" width="600" height="600" aria-hidden="true">
        <polygon points="60,540 540,60 540,260 260,540" fill="${p.accent}"/>
        <polygon points="60,60 360,60 60,360" fill="${p.ink}"/>
        <rect x="340" y="340" width="200" height="200" fill="${p.ink}"/>
        <rect x="400" y="400" width="80" height="80" fill="${p.bg}"/>
      </svg>`,
  },
  {
    id: 'ernst-keller',
    name: 'Ernst Keller',
    era: 'Father of Swiss Style',
    layoutMode: 'split-right',
    palette: {
      bg: '#3E2723',
      ink: '#F5EFE6',
      accent: '#D97706',
      accent2: '#A16207',
      rule: 'rgba(245, 239, 230, 0.25)',
    },
    aiPromptStyle:
      'Inspired by Ernst Keller (father of Swiss Style): grounded earthy umber ground (#3E2723), heavy simplified symbolic flat geometric emblem with woodcut-like clarity, warm amber gold (#D97706) and cream ink, disciplined poster monumentality.',
    buildSvg: (p) => `
      <svg viewBox="0 0 600 600" width="600" height="600" aria-hidden="true">
        <rect x="70" y="60" width="460" height="80" fill="${p.accent}"/>
        <polygon points="70,180 530,180 300,410" fill="${p.ink}"/>
        <rect x="180" y="430" width="240" height="110" fill="${p.accent}"/>
        <circle cx="300" cy="260" r="46" fill="${p.bg}"/>
      </svg>`,
  },
  {
    id: 'richard-paul-lohse',
    name: 'Richard Paul Lohse',
    era: 'Systemic Modular Concrete Art',
    layoutMode: 'split-right',
    palette: {
      bg: '#1E293B',
      ink: '#F8FAFC',
      accent: '#E11D48',
      accent2: '#10B981',
      rule: 'rgba(248, 250, 252, 0.24)',
    },
    aiPromptStyle:
      'Inspired by Richard Paul Lohse: systemic modular serial color bands, rhythmic horizontal and vertical chromatic progressions (crimson, emerald, warm amber, off-white) over deep slate (#1E293B), strict mathematical Swiss grid order.',
    buildSvg: (p) => `
      <svg viewBox="0 0 600 600" width="600" height="600" aria-hidden="true">
        <rect x="40" y="50" width="115" height="500" fill="${p.accent}"/>
        <rect x="175" y="130" width="115" height="420" fill="${p.accent2}"/>
        <rect x="310" y="50" width="115" height="360" fill="#F59E0B"/>
        <rect x="445" y="210" width="115" height="340" fill="${p.ink}"/>
        <rect x="40" y="280" width="520" height="48" fill="${p.bg}" opacity="0.88"/>
        <rect x="175" y="294" width="385" height="20" fill="${p.ink}"/>
      </svg>`,
  },
  {
    id: 'lora-lamm',
    name: 'Lora Lamm',
    era: 'Milanese-Swiss Mid-Century',
    layoutMode: 'split-right',
    palette: {
      bg: '#C85A32',
      ink: '#FBF7F0',
      accent: '#1E5B4C',
      accent2: '#F4D35E',
      rule: 'rgba(251, 247, 240, 0.28)',
    },
    aiPromptStyle:
      'Inspired by Lora Lamm (mid-century Milanese-Swiss modernism): warm terracotta ground (#C85A32), charming crisp flat illustrated semicircular curves and playful geometric petals in deep pine green, butter yellow, and cream.',
    buildSvg: (p) => `
      <svg viewBox="0 0 600 600" width="600" height="600" aria-hidden="true">
        <path d="M 80 300 A 220 220 0 0 1 520 300 Z" fill="${p.ink}"/>
        <path d="M 80 300 A 220 220 0 0 0 520 300 Z" fill="${p.accent}"/>
        <circle cx="210" cy="215" r="78" fill="${p.accent2}"/>
        <circle cx="390" cy="385" r="78" fill="${p.ink}"/>
        <circle cx="390" cy="385" r="32" fill="${p.bg}"/>
      </svg>`,
  },
  {
    id: 'niklaus-stoecklin',
    name: 'Niklaus Stoecklin',
    era: 'Basel Sachplakat (Object Poster)',
    layoutMode: 'split-right',
    palette: {
      bg: '#0F4C5C',
      ink: '#F7F4EA',
      accent: '#E36414',
      accent2: '#FB8B24',
      rule: 'rgba(247, 244, 234, 0.26)',
    },
    aiPromptStyle:
      'Inspired by Niklaus Stoecklin (Basel Sachplakat object poster): hyper-clear iconic geometric focal object centered inside a flat pine teal color field (#0F4C5C), crisp warm orange accent, unmistakable poster readability.',
    buildSvg: (p) => `
      <svg viewBox="0 0 600 600" width="600" height="600" aria-hidden="true">
        <rect x="110" y="60" width="380" height="480" rx="190" fill="${p.ink}"/>
        <rect x="170" y="120" width="260" height="360" rx="130" fill="${p.accent}"/>
        <circle cx="300" cy="300" r="82" fill="${p.bg}"/>
        <circle cx="300" cy="300" r="28" fill="${p.ink}"/>
      </svg>`,
  },
  {
    id: 'herbert-leupin',
    name: 'Herbert Leupin',
    era: 'Witty Swiss Graphic Storytelling',
    layoutMode: 'split-right',
    palette: {
      bg: '#3F5A2A',
      ink: '#FAF6EC',
      accent: '#E63946',
      accent2: '#F4D35E',
      rule: 'rgba(250, 246, 236, 0.26)',
    },
    aiPromptStyle:
      'Inspired by Herbert Leupin: witty playful Swiss poster craft, moss olive ground (#3F5A2A), vivid signal crimson and warm yellow geometric stacked shapes with charming high-contrast simplicity and crisp poster framing.',
    buildSvg: (p) => `
      <svg viewBox="0 0 600 600" width="600" height="600" aria-hidden="true">
        <circle cx="300" cy="145" r="95" fill="${p.accent}"/>
        <polygon points="150,270 450,270 300,440" fill="${p.accent2}"/>
        <rect x="120" y="460" width="360" height="80" rx="40" fill="${p.ink}"/>
        <circle cx="300" cy="145" r="32" fill="${p.ink}"/>
      </svg>`,
  },
  {
    id: 'donald-brun',
    name: 'Donald Brun',
    era: 'Basel Mid-Century Modernism',
    layoutMode: 'split-right',
    palette: {
      bg: '#9C3D1F',
      ink: '#F9F5EC',
      accent: '#F2B705',
      accent2: '#1B4965',
      rule: 'rgba(249, 245, 236, 0.28)',
    },
    aiPromptStyle:
      'Inspired by Donald Brun: cheerful crisp mid-century Swiss modernism, burnt sienna ground (#9C3D1F), bold color-block interlocking geometric silhouettes in saffron yellow, deep slate blue, and cream.',
    buildSvg: (p) => `
      <svg viewBox="0 0 600 600" width="600" height="600" aria-hidden="true">
        <rect x="60" y="60" width="230" height="230" rx="36" fill="${p.accent}"/>
        <rect x="310" y="60" width="230" height="230" rx="115" fill="${p.ink}"/>
        <rect x="60" y="310" width="230" height="230" rx="115" fill="${p.accent2}"/>
        <rect x="310" y="310" width="230" height="230" rx="36" fill="${p.accent}"/>
        <circle cx="425" cy="175" r="46" fill="${p.bg}"/>
      </svg>`,
  },
  {
    id: 'herbert-matter',
    name: 'Herbert Matter',
    era: 'Dynamic Scale-Contrast Swiss Modernism',
    layoutMode: 'split-right',
    palette: {
      bg: '#16181D',
      ink: '#F5F5F0',
      accent: '#2563EB',
      accent2: '#EF4444',
      rule: 'rgba(245, 245, 240, 0.24)',
    },
    aiPromptStyle:
      'Inspired by Herbert Matter: dramatic scale contrast, monumental oversized geometric planes and diagonal Swiss ribbons intersecting on deep charcoal (#16181D), electric cobalt blue and crimson layered depth.',
    buildSvg: (p) => `
      <svg viewBox="0 0 600 600" width="600" height="600" aria-hidden="true">
        <polygon points="40,520 260,60 440,60 220,520" fill="${p.accent}"/>
        <polygon points="220,520 440,60 560,60 340,520" fill="${p.ink}" opacity="0.92"/>
        <circle cx="190" cy="190" r="92" fill="${p.accent2}"/>
        <rect x="280" y="360" width="260" height="56" fill="${p.bg}"/>
      </svg>`,
  },
  {
    id: 'emil-cardinaux',
    name: 'Emil Cardinaux',
    era: 'Swiss Plakatstil Monumentality',
    layoutMode: 'split-right',
    palette: {
      bg: '#1D3557',
      ink: '#F1FAEE',
      accent: '#E63946',
      accent2: '#457B9D',
      rule: 'rgba(241, 250, 238, 0.26)',
    },
    aiPromptStyle:
      'Inspired by Emil Cardinaux (early Swiss Plakatstil): monumental flat alpine angular silhouettes and bold poster color planes in deep alpine indigo (#1D3557), steel blue, snow white, and Swiss crimson.',
    buildSvg: (p) => `
      <svg viewBox="0 0 600 600" width="600" height="600" aria-hidden="true">
        <polygon points="40,540 240,120 440,540" fill="${p.accent2}"/>
        <polygon points="180,540 390,70 560,540" fill="${p.ink}"/>
        <polygon points="390,70 460,260 365,220 330,270" fill="${p.accent}"/>
        <rect x="40" y="510" width="520" height="36" fill="${p.accent}"/>
      </svg>`,
  },
  {
    id: 'wolfgang-weingart',
    name: 'Wolfgang Weingart',
    era: 'Swiss Punk / New Wave Typography',
    layoutMode: 'split-right',
    palette: {
      bg: '#111113',
      ink: '#F4F4F0',
      accent: '#00C2A8',
      accent2: '#FF5C5C',
      rule: 'rgba(244, 244, 240, 0.24)',
    },
    aiPromptStyle:
      'Inspired by Wolfgang Weingart (Swiss Punk / Basel New Wave): controlled typographic rebellion, stepped halftone dot patterns, offset sliced geometric strips, ink black ground (#111113) with electric mint teal (#00C2A8) and sharp coral.',
    buildSvg: (p) => {
      const dots = []
      for (let r = 0; r < 7; r += 1) {
        for (let c = 0; c < 7; c += 1) {
          dots.push(
            `<circle cx="${90 + c * 68}" cy="${90 + r * 68}" r="${6 + ((r + c) % 4) * 4}" fill="${p.ink}" opacity="0.22"/>`
          )
        }
      }
      return `
        <svg viewBox="0 0 600 600" width="600" height="600" aria-hidden="true">
          ${dots.join('')}
          <g transform="skewY(-10)">
            <rect x="50" y="150" width="440" height="64" fill="${p.accent}"/>
            <rect x="110" y="250" width="440" height="64" fill="${p.ink}"/>
            <rect x="70" y="350" width="420" height="64" fill="${p.accent2}"/>
            <rect x="140" y="450" width="380" height="40" fill="${p.ink}" opacity="0.85"/>
          </g>
        </svg>`
    },
  },
  {
    id: 'rosmarie-tissi',
    name: 'Rosmarie Tissi',
    era: 'Playful Swiss Optical Geometry',
    layoutMode: 'split-right',
    palette: {
      bg: '#3B1D5A',
      ink: '#FAF7F2',
      accent: '#F59E0B',
      accent2: '#EC4899',
      rule: 'rgba(250, 247, 242, 0.26)',
    },
    aiPromptStyle:
      'Inspired by Rosmarie Tissi: playful geometric optical illusions, overlapping vibrant polygons and isometric ribbons on deep plum (#3B1D5A), warm amber and magenta pops with razor-sharp Swiss precision.',
    buildSvg: (p) => `
      <svg viewBox="0 0 600 600" width="600" height="600" aria-hidden="true">
        <polygon points="300,50 530,185 300,320 70,185" fill="${p.accent}"/>
        <polygon points="70,185 300,320 300,550 70,415" fill="${p.accent2}"/>
        <polygon points="530,185 530,415 300,550 300,320" fill="${p.ink}"/>
        <polygon points="300,150 430,225 300,300 170,225" fill="${p.bg}"/>
      </svg>`,
  },
  {
    id: 'siegfried-odermatt',
    name: 'Siegfried Odermatt',
    era: 'Zurich Typographic Wit',
    layoutMode: 'split-right',
    palette: {
      bg: '#18181B',
      ink: '#FAFAFA',
      accent: '#EF4444',
      accent2: '#71717A',
      rule: 'rgba(250, 250, 250, 0.22)',
    },
    aiPromptStyle:
      'Inspired by Siegfried Odermatt: clever typographic wit, unexpected geometric crops of bold oversized punctuation/brackets, razor-sharp graphite monochrome (#18181B) with a single electric red geometric hit.',
    buildSvg: (p) => `
      <svg viewBox="0 0 600 600" width="600" height="600" aria-hidden="true">
        <path d="M 110 70 L 290 70 L 290 140 L 180 140 L 180 460 L 290 460 L 290 530 L 110 530 Z" fill="${p.ink}"/>
        <path d="M 490 70 L 310 70 L 310 140 L 420 140 L 420 460 L 310 460 L 310 530 L 490 530 Z" fill="${p.ink}"/>
        <circle cx="300" cy="300" r="88" fill="${p.accent}"/>
      </svg>`,
  },
  {
    id: 'niklaus-troxler',
    name: 'Niklaus Troxler',
    era: 'Willisau Jazz Kinetic Posters',
    layoutMode: 'split-right',
    palette: {
      bg: '#0B3B2E',
      ink: '#F7F5EE',
      accent: '#F97316',
      accent2: '#FACC15',
      rule: 'rgba(247, 245, 238, 0.26)',
    },
    aiPromptStyle:
      'Inspired by Niklaus Troxler (Willisau Jazz posters): exuberant syncopated rhythmic stripes, kinetic musical vibration, deep forest green ground (#0B3B2E) electrified by tangerine orange and canary yellow alternating geometric beats.',
    buildSvg: (p) => {
      const bars = []
      const heights = [340, 480, 260, 520, 390, 460, 300, 500, 360]
      heights.forEach((h, idx) => {
        const x = 55 + idx * 56
        const y = 550 - h
        const fill =
          idx % 3 === 0 ? p.accent : idx % 3 === 1 ? p.accent2 : p.ink
        bars.push(
          `<rect x="${x}" y="${y}" width="36" height="${h}" fill="${fill}"/>`
        )
      })
      return `
        <svg viewBox="0 0 600 600" width="600" height="600" aria-hidden="true">
          ${bars.join('')}
          <polygon points="40,360 560,190 560,245 40,415" fill="${p.bg}"/>
        </svg>`
    },
  },
  {
    id: 'ralph-schraivogel',
    name: 'Ralph Schraivogel',
    era: 'Optical Moiré & Sculptural Depth',
    layoutMode: 'split-right',
    palette: {
      bg: '#0A0E1A',
      ink: '#F5F7FA',
      accent: '#38BDF8',
      accent2: '#818CF8',
      rule: 'rgba(245, 247, 250, 0.22)',
    },
    aiPromptStyle:
      'Inspired by Ralph Schraivogel: hypnotic optical moiré and concentric wave interference patterns on midnight ink (#0A0E1A), razor-fine luminous cyan (#38BDF8) and off-white sculptural kinetic rings.',
    buildSvg: (p) => {
      const rings = []
      for (let i = 1; i <= 11; i += 1) {
        const r = i * 24
        rings.push(
          `<circle cx="${275 + i * 4}" cy="${300 - i * 3}" r="${r}" fill="none" stroke="${i % 2 === 0 ? p.accent : p.ink}" stroke-width="${i % 3 === 0 ? 7 : 4}" opacity="${0.92 - i * 0.04}"/>`
        )
      }
      return `<svg viewBox="0 0 600 600" width="600" height="600" aria-hidden="true">${rings.join('')}</svg>`
    },
  },
  {
    id: 'melchior-imboden',
    name: 'Melchior Imboden',
    era: 'Sculptural Swiss Minimalism',
    layoutMode: 'split-right',
    palette: {
      bg: '#7C2D12',
      ink: '#FEFCE8',
      accent: '#18181B',
      accent2: '#F59E0B',
      rule: 'rgba(254, 252, 232, 0.26)',
    },
    aiPromptStyle:
      'Inspired by Melchior Imboden: bold sculptural Swiss minimalism, oversized cropped architectural monolith slabs on deep rust brick (#7C2D12), stark obsidian black and warm ivory contrast with commanding simplicity.',
    buildSvg: (p) => `
      <svg viewBox="0 0 600 600" width="600" height="600" aria-hidden="true">
        <rect x="60" y="40" width="210" height="520" fill="${p.accent}"/>
        <rect x="310" y="40" width="230" height="310" fill="${p.ink}"/>
        <rect x="310" y="390" width="230" height="170" fill="${p.accent2}"/>
        <rect x="160" y="250" width="260" height="60" fill="${p.bg}"/>
      </svg>`,
  },
  {
    id: 'dafi-kuhne',
    name: 'Dafi Kühne',
    era: 'Baby Ink Twice / Contemporary Letterpress Swiss',
    layoutMode: 'split-right',
    palette: {
      bg: '#261812',
      ink: '#F5EFE4',
      accent: '#E11D48',
      accent2: '#FBBF24',
      rule: 'rgba(245, 239, 228, 0.25)',
    },
    aiPromptStyle:
      'Inspired by Dafi Kühne (Baby Ink Twice): contemporary Swiss letterpress-meets-digital poster craft, heavy modular geometric wood-type blocks, crisp overprint ink bars in signal rose and amber over deep espresso (#261812), tactile print grain.',
    buildSvg: (p) => `
      <svg viewBox="0 0 600 600" width="600" height="600" aria-hidden="true">
        <rect x="50" y="60" width="500" height="120" fill="${p.ink}"/>
        <rect x="50" y="210" width="320" height="120" fill="${p.accent}"/>
        <rect x="400" y="210" width="150" height="330" fill="${p.accent2}"/>
        <rect x="50" y="360" width="320" height="180" fill="none" stroke="${p.ink}" stroke-width="18"/>
        <line x1="50" y1="360" x2="370" y2="540" stroke="${p.ink}" stroke-width="14"/>
      </svg>`,
  },
  {
    id: 'felix-pfaffli',
    name: 'Felix Pfäffli (Studio Feixen)',
    era: 'Contemporary Neo-Swiss Playfulness',
    layoutMode: 'split-right',
    palette: {
      bg: '#1D4ED8',
      ink: '#FEF08A',
      accent: '#0F172A',
      accent2: '#FFFFFF',
      rule: 'rgba(254, 240, 138, 0.3)',
    },
    aiPromptStyle:
      'Inspired by Felix Pfäffli (Studio Feixen): contemporary neo-Swiss kinetic playfulness, elastic undulating geometric wave ribbons, hyper-saturated electric cobalt blue (#1D4ED8) paired with acid lemon yellow (#FEF08A) and deep obsidian.',
    buildSvg: (p) => `
      <svg viewBox="0 0 600 600" width="600" height="600" aria-hidden="true">
        <path d="M 40 140 Q 170 40 300 140 T 560 140 L 560 225 Q 430 325 300 225 T 40 225 Z" fill="${p.ink}"/>
        <path d="M 40 280 Q 170 180 300 280 T 560 280 L 560 365 Q 430 465 300 365 T 40 365 Z" fill="${p.accent}"/>
        <path d="M 40 420 Q 170 320 300 420 T 560 420 L 560 505 Q 430 605 300 505 T 40 505 Z" fill="${p.accent2}"/>
      </svg>`,
  },
  {
    id: 'chris-do',
    name: 'Chris Do',
    era: 'Modern Minimalist Design Strategist',
    layoutMode: 'minimal-editorial',
    palette: {
      bg: '#111111',
      ink: '#FFFFFF',
      accent: '#F59E0B',
      accent2: '#525252',
      rule: 'rgba(255, 255, 255, 0.18)',
    },
    aiPromptStyle:
      'Inspired by Chris Do (The Futur): ultra-clean modern Swiss minimalism, pure charcoal black ground (#111111), crisp stark white bold grotesque typography with massive scale contrast, generous negative space, and a single punchy amber gold vertical accent bar.',
    buildSvg: (p) => `
      <svg viewBox="0 0 600 600" width="600" height="600" aria-hidden="true">
        <line x1="60" y1="60" x2="540" y2="60" stroke="${p.rule}" stroke-width="2"/>
        <line x1="60" y1="540" x2="540" y2="540" stroke="${p.rule}" stroke-width="2"/>
        <rect x="260" y="90" width="28" height="420" fill="${p.accent}"/>
        <rect x="330" y="180" width="190" height="240" fill="none" stroke="${p.ink}" stroke-width="6"/>
        <circle cx="425" cy="300" r="44" fill="${p.ink}"/>
      </svg>`,
  },
]

function listDesigners() {
  return SWISS_DESIGNERS.map((d) => ({
    id: d.id,
    name: d.name,
    era: d.era,
  }))
}

/**
 * Randomly selects one of the 24 Swiss designers (or returns a specific
 * designer when `designerId` is passed). Uses crypto.randomInt for unbiased
 * randomization and optionally avoids recently used designer IDs.
 */
function pickRandomDesigner({ designerId = '', avoidIds = [] } = {}) {
  const cleanId = String(designerId || '')
    .trim()
    .toLowerCase()
  if (cleanId) {
    const exact = SWISS_DESIGNERS.find(
      (d) => d.id === cleanId || d.name.toLowerCase().includes(cleanId)
    )
    if (exact) return exact
    throw new Error(
      `Unknown Swiss designer "${designerId}". Valid IDs: ${SWISS_DESIGNERS.map((d) => d.id).join(', ')}`
    )
  }

  const avoid = new Set((avoidIds || []).map((id) => String(id).toLowerCase()))
  const pool = SWISS_DESIGNERS.filter((d) => !avoid.has(d.id))
  const candidates = pool.length > 0 ? pool : SWISS_DESIGNERS
  const idx = crypto.randomInt(0, candidates.length)
  return candidates[idx]
}

module.exports = {
  SWISS_DESIGNERS,
  listDesigners,
  pickRandomDesigner,
}
