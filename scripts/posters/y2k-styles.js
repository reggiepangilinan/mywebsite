/**
 * Y2K Modern Chrome Poster Engine (Primary Style Pool)
 *
 * Clean grid discipline + center vertical safe zone + flush-left domain & QR
 * colophon, fused with Y2K International Orange, sculpted liquid chrome,
 * wireframe geometry, and four-point metallic starbursts (zero noisy badges).
 */
const crypto = require('crypto')

const Y2K_STYLES = [
  {
    id: 'y2k-orange-chrome',
    name: 'Y2K International Orange + Chrome',
    era: 'Y2K Cyber-Minimalist',
    engine: 'y2k',
    layoutMode: 'split-right',
    palette: {
      bg: '#FF4D00',
      bgGrad:
        'radial-gradient(circle at 78% 46%, #FF7A2F 0%, #FF4D00 52%, #D93800 100%)',
      ink: '#FFFFFF',
      accent: '#FFFFFF',
      rule: 'rgba(255, 255, 255, 0.34)',
    },
    aiPromptStyle:
      'Clean modern Y2K graphic design poster on vibrant International Orange (#FF4D00) with crisp white typography, a sleek glossy 3D liquid chrome metallic orbital ring intersecting a wireframe sphere, and sharp Y2K four-point chrome sparkles on the right.',
    buildSvg: () => `
      <svg viewBox="0 0 600 600" width="600" height="600" aria-hidden="true">
        <defs>
          <linearGradient id="cRing1" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stop-color="#FFFFFF"/>
            <stop offset="22%" stop-color="#D4D8E2"/>
            <stop offset="46%" stop-color="#4A505E"/>
            <stop offset="64%" stop-color="#FFFFFF"/>
            <stop offset="84%" stop-color="#8A92A3"/>
            <stop offset="100%" stop-color="#F8FAFC"/>
          </linearGradient>
          <radialGradient id="cOrb1" cx="34%" cy="28%" r="72%">
            <stop offset="0%" stop-color="#FFFFFF"/>
            <stop offset="28%" stop-color="#E2E8F0"/>
            <stop offset="56%" stop-color="#5B6373"/>
            <stop offset="78%" stop-color="#1E222B"/>
            <stop offset="94%" stop-color="#CBD5E1"/>
            <stop offset="100%" stop-color="#FFFFFF"/>
          </radialGradient>
        </defs>
        <g stroke="rgba(255,255,255,0.45)" stroke-width="2" fill="none">
          <circle cx="315" cy="300" r="215"/>
          <ellipse cx="315" cy="300" rx="215" ry="72"/>
          <ellipse cx="315" cy="300" rx="215" ry="145"/>
          <ellipse cx="315" cy="300" rx="75" ry="215"/>
          <ellipse cx="315" cy="300" rx="150" ry="215"/>
        </g>
        <g transform="rotate(-24 315 300)">
          <ellipse cx="315" cy="300" rx="255" ry="78" fill="none" stroke="url(#cRing1)" stroke-width="34"/>
          <ellipse cx="315" cy="300" rx="255" ry="78" fill="none" stroke="rgba(255,255,255,0.85)" stroke-width="3"/>
        </g>
        <circle cx="315" cy="300" r="106" fill="url(#cOrb1)"/>
        <ellipse cx="282" cy="260" rx="34" ry="18" fill="#FFFFFF" opacity="0.72" transform="rotate(-28 282 260)"/>
        <path d="M 108 110 Q 116 144 150 152 Q 116 160 108 194 Q 100 160 66 152 Q 100 144 108 110 Z" fill="#FFFFFF"/>
        <path d="M 518 418 Q 523 442 547 447 Q 523 452 518 476 Q 513 452 489 447 Q 513 442 518 418 Z" fill="url(#cRing1)"/>
      </svg>`,
  },
  {
    id: 'y2k-titanium-chrome',
    name: 'Y2K Titanium + Liquid Chrome',
    era: 'Y2K Liquid Chrome Futurism',
    engine: 'y2k',
    layoutMode: 'split-left',
    palette: {
      bg: '#0B0D12',
      bgGrad:
        'radial-gradient(circle at 26% 48%, #1C2333 0%, #0D1017 55%, #07080B 100%)',
      ink: '#F8FAFC',
      accent: '#38BDF8',
      rule: 'rgba(226, 232, 240, 0.22)',
    },
    aiPromptStyle:
      'Clean modern Y2K liquid chrome poster on deep titanium obsidian (#0B0D12) with sculpted 3D silver metallic infinity torus on the left, subtle ice-cyan and acid-lime specular edge glint, crisp polar grid, and bold white headline on the right.',
    buildSvg: () => `
      <svg viewBox="0 0 600 600" width="600" height="600" aria-hidden="true">
        <defs>
          <linearGradient id="liq2" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stop-color="#FFFFFF"/>
            <stop offset="18%" stop-color="#BAE6FD"/>
            <stop offset="38%" stop-color="#334155"/>
            <stop offset="54%" stop-color="#F8FAFC"/>
            <stop offset="72%" stop-color="#64748B"/>
            <stop offset="88%" stop-color="#E2E8F0"/>
            <stop offset="100%" stop-color="#FFFFFF"/>
          </linearGradient>
          <linearGradient id="glow2" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stop-color="#38BDF8"/>
            <stop offset="50%" stop-color="#FFFFFF"/>
            <stop offset="100%" stop-color="#A3E635"/>
          </linearGradient>
        </defs>
        <g stroke="rgba(148,163,184,0.24)" stroke-width="1.5" fill="none">
          <circle cx="300" cy="300" r="245"/>
          <circle cx="300" cy="300" r="185"/>
          <circle cx="300" cy="300" r="125"/>
          <line x1="30" y1="300" x2="570" y2="300"/>
          <line x1="300" y1="30" x2="300" y2="570"/>
        </g>
        <g transform="rotate(-18 300 300)">
          <rect x="105" y="155" width="390" height="190" rx="95" fill="none" stroke="url(#liq2)" stroke-width="46"/>
          <rect x="105" y="155" width="390" height="190" rx="95" fill="none" stroke="url(#glow2)" stroke-width="4" opacity="0.9"/>
        </g>
        <g transform="rotate(42 300 300)">
          <ellipse cx="300" cy="300" rx="235" ry="64" fill="none" stroke="url(#liq2)" stroke-width="16"/>
        </g>
        <path d="M 110 105 Q 120 148 163 158 Q 120 168 110 211 Q 100 168 57 158 Q 100 148 110 105 Z" fill="url(#liq2)"/>
        <path d="M 482 395 Q 488 424 517 430 Q 488 436 482 465 Q 476 436 447 430 Q 476 424 482 395 Z" fill="#A3E635"/>
      </svg>`,
  },
  {
    id: 'y2k-cobalt-wipeout',
    name: 'Y2K Electric Cobalt + Chrome',
    era: 'The Designers Republic / WipEout',
    engine: 'y2k',
    layoutMode: 'hero-backdrop',
    palette: {
      bg: '#1638F0',
      bgGrad:
        'radial-gradient(circle at 72% 45%, #3B5BFF 0%, #1638F0 54%, #0B1E9C 100%)',
      ink: '#FFFFFF',
      accent: '#E2E8F0',
      rule: 'rgba(255, 255, 255, 0.3)',
    },
    aiPromptStyle:
      'Clean modern Y2K poster inspired by The Designers Republic (WipEout): hyper-saturated electric cobalt blue (#1638F0), sleek aerodynamic liquid chrome chevron blades sweeping behind bold stark white headline typography.',
    buildSvg: () => `
      <svg viewBox="0 0 1000 1000" width="1000" height="1000" aria-hidden="true">
        <defs>
          <linearGradient id="cBlade3" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stop-color="#FFFFFF"/>
            <stop offset="30%" stop-color="#CBD5E1"/>
            <stop offset="55%" stop-color="#334155"/>
            <stop offset="76%" stop-color="#FFFFFF"/>
            <stop offset="100%" stop-color="#94A3B8"/>
          </linearGradient>
        </defs>
        <g stroke="rgba(255,255,255,0.2)" stroke-width="2" fill="none">
          <circle cx="680" cy="480" r="340" stroke-dasharray="12 12"/>
          <line x1="120" y1="880" x2="880" y2="120"/>
        </g>
        <polygon points="440,860 720,160 850,160 570,860" fill="url(#cBlade3)" opacity="0.42"/>
        <polygon points="620,860 900,160 980,160 700,860" fill="url(#cBlade3)" opacity="0.58"/>
        <path d="M 820 180 Q 832 232 884 244 Q 832 256 820 308 Q 808 256 756 244 Q 808 232 820 180 Z" fill="#FFFFFF" opacity="0.9"/>
      </svg>`,
  },
  {
    id: 'y2k-acid-silver',
    name: 'Y2K Brushed Silver + Acid Lime',
    era: 'Y2K Industrial Metallic',
    engine: 'y2k',
    layoutMode: 'stacked-band',
    palette: {
      bg: '#D8DCE6',
      bgGrad: 'linear-gradient(145deg, #EEF1F6 0%, #CFD5E2 52%, #B6BFCE 100%)',
      ink: '#0E1015',
      accent: '#84CC16',
      rule: 'rgba(14, 16, 21, 0.22)',
    },
    aiPromptStyle:
      'Clean modern Y2K industrial poster on brushed titanium silver (#D8DCE6) with stark obsidian black headline typography above a sleek horizontal chrome & acid-lime (#A3E635) cyber wireframe band.',
    buildSvg: () => `
      <svg viewBox="0 0 1000 320" width="1000" height="320" aria-hidden="true">
        <defs>
          <linearGradient id="darkChrome4" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stop-color="#0F172A"/>
            <stop offset="28%" stop-color="#94A3B8"/>
            <stop offset="50%" stop-color="#FFFFFF"/>
            <stop offset="72%" stop-color="#1E293B"/>
            <stop offset="100%" stop-color="#64748B"/>
          </linearGradient>
        </defs>
        <g stroke="rgba(14,16,21,0.2)" stroke-width="2" fill="none">
          <line x1="0" y1="160" x2="1000" y2="160"/>
          <ellipse cx="500" cy="160" rx="460" ry="110"/>
          <ellipse cx="500" cy="160" rx="310" ry="110"/>
        </g>
        <rect x="60" y="95" width="880" height="130" rx="65" fill="none" stroke="url(#darkChrome4)" stroke-width="28"/>
        <circle cx="195" cy="160" r="34" fill="#0E1015"/>
        <circle cx="195" cy="160" r="14" fill="#A3E635"/>
        <circle cx="805" cy="160" r="34" fill="#0E1015"/>
        <circle cx="805" cy="160" r="14" fill="#A3E635"/>
        <path d="M 500 84 Q 512 148 576 160 Q 512 172 500 236 Q 488 172 424 160 Q 488 148 500 84 Z" fill="#0E1015"/>
      </svg>`,
  },
  {
    id: 'y2k-crimson-chrome',
    name: 'Y2K Signal Crimson + Chrome',
    era: 'Tokyo Cyber-Modernism',
    engine: 'y2k',
    layoutMode: 'split-right',
    palette: {
      bg: '#C80828',
      bgGrad:
        'radial-gradient(circle at 74% 48%, #E61E3F 0%, #C80828 54%, #8F041B 100%)',
      ink: '#FFFDF9',
      accent: '#FFFFFF',
      rule: 'rgba(255, 253, 249, 0.32)',
    },
    aiPromptStyle:
      'Clean modern Y2K Tokyo cyber-minimalist poster on saturated signal crimson (#C80828) with crisp stark white typography, sculpted liquid chrome geometric prism and radar rings, sharp metallic reflections.',
    buildSvg: () => `
      <svg viewBox="0 0 600 600" width="600" height="600" aria-hidden="true">
        <defs>
          <linearGradient id="cPrism5" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stop-color="#FFFFFF"/>
            <stop offset="32%" stop-color="#E2E8F0"/>
            <stop offset="56%" stop-color="#334155"/>
            <stop offset="78%" stop-color="#FFFFFF"/>
            <stop offset="100%" stop-color="#94A3B8"/>
          </linearGradient>
        </defs>
        <g stroke="rgba(255,255,255,0.34)" stroke-width="2" fill="none">
          <circle cx="310" cy="300" r="230"/>
          <circle cx="310" cy="300" r="165"/>
          <circle cx="310" cy="300" r="100"/>
        </g>
        <polygon points="310,65 510,300 310,535 110,300" fill="none" stroke="url(#cPrism5)" stroke-width="34"/>
        <polygon points="310,165 425,300 310,435 195,300" fill="url(#cPrism5)"/>
        <polygon points="310,235 365,300 310,365 255,300" fill="#0E0E10"/>
        <path d="M 110 105 Q 116 135 146 141 Q 116 147 110 177 Q 104 147 74 141 Q 104 135 110 105 Z" fill="#FFFFFF"/>
      </svg>`,
  },
  {
    id: 'y2k-emerald-cyber',
    name: 'Y2K Cyber Emerald + Chrome',
    era: 'Y2K Neo-Matrix Minimal',
    engine: 'y2k',
    layoutMode: 'split-left',
    palette: {
      bg: '#053B2B',
      bgGrad:
        'radial-gradient(circle at 25% 48%, #0B5E45 0%, #053B2B 54%, #022017 100%)',
      ink: '#F6FBF8',
      accent: '#34D399',
      rule: 'rgba(246, 251, 248, 0.26)',
    },
    aiPromptStyle:
      'Clean modern Y2K cyber-emerald poster on deep emerald (#053B2B) with glossy sculpted liquid chrome concentric rings on the left, subtle neon mint specular highlights, wireframe axis lines, and crisp stark off-white headline on the right.',
    buildSvg: () => `
      <svg viewBox="0 0 600 600" width="600" height="600" aria-hidden="true">
        <defs>
          <linearGradient id="cMint6" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stop-color="#FFFFFF"/>
            <stop offset="25%" stop-color="#A7F3D0"/>
            <stop offset="50%" stop-color="#1E293B"/>
            <stop offset="75%" stop-color="#FFFFFF"/>
            <stop offset="100%" stop-color="#6EE7B7"/>
          </linearGradient>
        </defs>
        <g stroke="rgba(167,243,208,0.28)" stroke-width="1.5" fill="none">
          <rect x="70" y="70" width="460" height="460"/>
          <line x1="70" y1="300" x2="530" y2="300"/>
          <line x1="300" y1="70" x2="300" y2="530"/>
        </g>
        <circle cx="300" cy="300" r="195" fill="none" stroke="url(#cMint6)" stroke-width="26"/>
        <circle cx="300" cy="300" r="120" fill="none" stroke="url(#cMint6)" stroke-width="20" stroke-dasharray="180 45"/>
        <circle cx="300" cy="300" r="56" fill="url(#cMint6)"/>
        <path d="M 485 100 Q 492 132 524 139 Q 492 146 485 178 Q 478 146 446 139 Q 478 132 485 100 Z" fill="#34D399"/>
      </svg>`,
  },
  {
    id: 'y2k-pearl-holographic',
    name: 'Y2K Iridescent Pearl + Chrome',
    era: 'Y2K Holographic Minimalism',
    engine: 'y2k',
    layoutMode: 'split-right',
    palette: {
      bg: '#EAEFF7',
      bgGrad:
        'radial-gradient(circle at 76% 45%, #FFFFFF 0%, #E5ECF7 55%, #D3DDF0 100%)',
      ink: '#0F172A',
      accent: '#2563EB',
      rule: 'rgba(15, 23, 42, 0.2)',
    },
    aiPromptStyle:
      'Clean modern Y2K holographic pearl poster on cool silver-pearl (#EAEFF7) with deep obsidian ink typography, a sculpted iridescent liquid chrome sphere with subtle cyan-violet holographic sheen and crisp vector orbital rings.',
    buildSvg: () => `
      <svg viewBox="0 0 600 600" width="600" height="600" aria-hidden="true">
        <defs>
          <radialGradient id="holoOrb7" cx="35%" cy="30%" r="70%">
            <stop offset="0%" stop-color="#FFFFFF"/>
            <stop offset="28%" stop-color="#C4B5FD"/>
            <stop offset="55%" stop-color="#38BDF8"/>
            <stop offset="78%" stop-color="#1E293B"/>
            <stop offset="94%" stop-color="#F472B6"/>
            <stop offset="100%" stop-color="#FFFFFF"/>
          </radialGradient>
        </defs>
        <g stroke="rgba(15,23,42,0.22)" stroke-width="2" fill="none">
          <ellipse cx="310" cy="300" rx="250" ry="86" transform="rotate(-22 310 300)"/>
          <ellipse cx="310" cy="300" rx="250" ry="86" transform="rotate(22 310 300)"/>
        </g>
        <circle cx="310" cy="300" r="145" fill="url(#holoOrb7)"/>
        <ellipse cx="268" cy="248" rx="44" ry="20" fill="#FFFFFF" opacity="0.78" transform="rotate(-28 268 248)"/>
        <path d="M 112 118 Q 120 152 154 160 Q 120 168 112 202 Q 104 168 70 160 Q 104 152 112 118 Z" fill="#0F172A"/>
      </svg>`,
  },
  {
    id: 'y2k-amber-titanium',
    name: 'Y2K Solar Amber + Chrome',
    era: 'Y2K Industrial Hardware',
    engine: 'y2k',
    layoutMode: 'stacked-band',
    palette: {
      bg: '#F59E0B',
      bgGrad:
        'radial-gradient(circle at 76% 46%, #FBBF24 0%, #F59E0B 55%, #D97706 100%)',
      ink: '#0F1012',
      accent: '#0F1012',
      rule: 'rgba(15, 16, 18, 0.24)',
    },
    aiPromptStyle:
      'Clean modern Y2K industrial hardware poster on saturated solar amber (#F59E0B) with stark obsidian black headline typography stacked above a sleek sculpted liquid chrome horizontal capsule graphic.',
    buildSvg: () => `
      <svg viewBox="0 0 1000 320" width="1000" height="320" aria-hidden="true">
        <defs>
          <linearGradient id="cCap8" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stop-color="#FFFFFF"/>
            <stop offset="25%" stop-color="#E2E8F0"/>
            <stop offset="52%" stop-color="#1E293B"/>
            <stop offset="76%" stop-color="#FFFFFF"/>
            <stop offset="100%" stop-color="#475569"/>
          </linearGradient>
        </defs>
        <g stroke="rgba(15,16,18,0.24)" stroke-width="2" fill="none">
          <line x1="0" y1="80" x2="1000" y2="80"/>
          <line x1="0" y1="240" x2="1000" y2="240"/>
        </g>
        <rect x="80" y="70" width="540" height="180" rx="90" fill="url(#cCap8)"/>
        <rect x="125" y="110" width="450" height="100" rx="50" fill="#0F1012"/>
        <circle cx="770" cy="160" r="88" fill="url(#cCap8)"/>
        <path d="M 915 95 Q 924 148 977 160 Q 924 172 915 225 Q 906 172 853 160 Q 906 148 915 95 Z" fill="#0F1012"/>
      </svg>`,
  },
  {
    id: 'y2k-obsidian-orange',
    name: 'Y2K Obsidian + Electric Orange Chrome',
    era: 'Y2K Dark Mode Hardware',
    engine: 'y2k',
    layoutMode: 'hero-backdrop',
    palette: {
      bg: '#09090B',
      bgGrad:
        'radial-gradient(circle at 74% 50%, #2B1206 0%, #0E0B0A 52%, #070709 100%)',
      ink: '#FAFAFA',
      accent: '#FF4D00',
      rule: 'rgba(255, 77, 0, 0.34)',
    },
    aiPromptStyle:
      'Clean modern Y2K dark hardware poster on pitch obsidian (#09090B) with glowing International Orange (#FF4D00) and brushed liquid chrome interlocking orbital rings sweeping behind crisp white display typography.',
    buildSvg: () => `
      <svg viewBox="0 0 1000 1000" width="1000" height="1000" aria-hidden="true">
        <defs>
          <linearGradient id="cOrg9" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stop-color="#FFFFFF"/>
            <stop offset="28%" stop-color="#FF7A2F"/>
            <stop offset="56%" stop-color="#FF4D00"/>
            <stop offset="82%" stop-color="#CBD5E1"/>
            <stop offset="100%" stop-color="#FFFFFF"/>
          </linearGradient>
        </defs>
        <g transform="rotate(-20 680 500)" opacity="0.58">
          <circle cx="680" cy="500" r="310" fill="none" stroke="url(#cOrg9)" stroke-width="44"/>
          <ellipse cx="680" cy="500" rx="410" ry="125" fill="none" stroke="url(#cOrg9)" stroke-width="24"/>
        </g>
        <path d="M 850 180 Q 860 225 905 235 Q 860 245 850 290 Q 840 245 795 235 Q 840 225 850 180 Z" fill="#FF4D00"/>
      </svg>`,
  },
  {
    id: 'y2k-cyber-magenta',
    name: 'Y2K Cyber Magenta + Chrome Wave',
    era: 'Y2K Pop Futurism',
    engine: 'y2k',
    layoutMode: 'stacked-band',
    palette: {
      bg: '#A21CAF',
      bgGrad:
        'radial-gradient(circle at 75% 42%, #D946EF 0%, #A21CAF 52%, #701A75 100%)',
      ink: '#FFFFFF',
      accent: '#FDE047',
      rule: 'rgba(255, 255, 255, 0.3)',
    },
    aiPromptStyle:
      'Clean modern Y2K pop-futurism poster on vibrant cyber magenta (#A21CAF) with crisp stark white headline above a glossy sculpted liquid chrome wave ribbon and sharp yellow-white four-point starbursts.',
    buildSvg: () => `
      <svg viewBox="0 0 1000 320" width="1000" height="320" aria-hidden="true">
        <defs>
          <linearGradient id="cWave10" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stop-color="#FFFFFF"/>
            <stop offset="30%" stop-color="#F5D0FE"/>
            <stop offset="55%" stop-color="#3B0764"/>
            <stop offset="78%" stop-color="#FFFFFF"/>
            <stop offset="100%" stop-color="#E879F9"/>
          </linearGradient>
        </defs>
        <path d="M 20 175 Q 170 40 320 175 T 620 175 T 980 175" fill="none" stroke="url(#cWave10)" stroke-width="56" stroke-linecap="round"/>
        <path d="M 20 175 Q 170 40 320 175 T 620 175 T 980 175" fill="none" stroke="#FFFFFF" stroke-width="4" opacity="0.85"/>
        <path d="M 120 50 Q 128 84 162 92 Q 128 100 120 134 Q 112 100 78 92 Q 112 84 120 50 Z" fill="#FDE047"/>
        <path d="M 885 200 Q 892 230 922 237 Q 892 244 885 274 Q 878 244 848 237 Q 878 230 885 200 Z" fill="#FFFFFF"/>
      </svg>`,
  },
  {
    id: 'y2k-arctic-cyan',
    name: 'Y2K Arctic Cyan + Wireframe Chrome',
    era: 'Y2K Digital Horizon',
    engine: 'y2k',
    layoutMode: 'split-left',
    palette: {
      bg: '#0369A1',
      bgGrad:
        'radial-gradient(circle at 26% 48%, #0EA5E9 0%, #0369A1 54%, #0C4A6E 100%)',
      ink: '#F8FAFC',
      accent: '#E0F2FE',
      rule: 'rgba(248, 250, 252, 0.3)',
    },
    aiPromptStyle:
      'Clean modern Y2K digital horizon poster on arctic cyan (#0369A1) with a sculpted liquid chrome wireframe radar dish on the left and crisp stark white display typography on the right.',
    buildSvg: () => `
      <svg viewBox="0 0 600 600" width="600" height="600" aria-hidden="true">
        <defs>
          <linearGradient id="cIce11" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stop-color="#FFFFFF"/>
            <stop offset="30%" stop-color="#BAE6FD"/>
            <stop offset="56%" stop-color="#1E3A5F"/>
            <stop offset="80%" stop-color="#FFFFFF"/>
            <stop offset="100%" stop-color="#7DD3FC"/>
          </linearGradient>
        </defs>
        <g stroke="rgba(255,255,255,0.34)" stroke-width="2" fill="none">
          <circle cx="300" cy="300" r="235"/>
          <circle cx="300" cy="300" r="170"/>
          <circle cx="300" cy="300" r="105"/>
          <line x1="65" y1="300" x2="535" y2="300"/>
          <line x1="300" y1="65" x2="300" y2="535"/>
        </g>
        <path d="M 300 85 A 215 215 0 0 1 515 300 L 300 300 Z" fill="url(#cIce11)" opacity="0.88"/>
        <circle cx="300" cy="300" r="64" fill="url(#cIce11)"/>
        <path d="M 115 435 Q 124 470 159 478 Q 124 486 115 521 Q 106 486 71 478 Q 106 470 115 435 Z" fill="#FFFFFF"/>
      </svg>`,
  },
  {
    id: 'y2k-chrome-monolith',
    name: 'Y2K Gunmetal + Giant Chrome Star',
    era: 'Y2K Chrome Emblem',
    engine: 'y2k',
    layoutMode: 'hero-backdrop',
    palette: {
      bg: '#16181F',
      bgGrad:
        'radial-gradient(circle at 72% 48%, #2A2F3D 0%, #16181F 55%, #0C0D11 100%)',
      ink: '#FFFFFF',
      accent: '#E2E8F0',
      rule: 'rgba(226, 232, 240, 0.24)',
    },
    aiPromptStyle:
      'Clean modern Y2K chrome emblem poster on gunmetal charcoal (#16181F) with a monumental sculpted four-point liquid chrome star radiating crisp silver rays behind bold white display typography.',
    buildSvg: () => `
      <svg viewBox="0 0 1000 1000" width="1000" height="1000" aria-hidden="true">
        <defs>
          <linearGradient id="cStar12" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stop-color="#FFFFFF"/>
            <stop offset="28%" stop-color="#CBD5E1"/>
            <stop offset="52%" stop-color="#334155"/>
            <stop offset="76%" stop-color="#FFFFFF"/>
            <stop offset="100%" stop-color="#94A3B8"/>
          </linearGradient>
        </defs>
        <g stroke="rgba(255,255,255,0.14)" stroke-width="2" fill="none">
          <circle cx="670" cy="500" r="360"/>
          <circle cx="670" cy="500" r="240"/>
        </g>
        <path d="M 670 120 Q 705 445 960 500 Q 705 555 670 880 Q 635 555 380 500 Q 635 445 670 120 Z" fill="url(#cStar12)" opacity="0.52"/>
        <path d="M 670 250 Q 690 468 860 500 Q 690 532 670 750 Q 650 532 480 500 Q 650 468 670 250 Z" fill="#FFFFFF" opacity="0.28"/>
      </svg>`,
  },
]

function listY2kStyles() {
  return Y2K_STYLES.map((s) => ({ id: s.id, name: s.name, era: s.era }))
}

function pickRandomY2kStyle(styleId = '') {
  const clean = String(styleId || '')
    .trim()
    .toLowerCase()
  if (clean) {
    const found = Y2K_STYLES.find(
      (s) => s.id === clean || s.name.toLowerCase().includes(clean)
    )
    if (found) return found
    throw new Error(
      `Unknown Y2K style "${styleId}". Valid IDs: ${Y2K_STYLES.map((s) => s.id).join(', ')}`
    )
  }
  return Y2K_STYLES[crypto.randomInt(0, Y2K_STYLES.length)]
}

module.exports = {
  Y2K_STYLES,
  listY2kStyles,
  pickRandomY2kStyle,
}
