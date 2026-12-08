# Agent Maintenance Guide

This file defines the repository architecture, conventions, and verification steps for Antigravity and other coding agents maintaining this website.

## Architecture Overview

- **Framework**: Next.js (App Router, TypeScript)
- **Styling**: CSS Modules only (no Tailwind CSS); theme tokens live in `src/app/globals.css`
- **Hosting**: Netlify with `@netlify/plugin-nextjs` (`netlify.toml`)
- **CMS**: Contentful (`src/lib/contentful.ts`) powering `/blog`, `/blog/page/[page]`, and `/blog/[slug]`
- **Rendering Strategy**: Hybrid SSG + ISR
  - Static/SSG: `/` and `/about` (`OPEN_TO_WORK_MODE` is evaluated at build time)
  - Dynamic/ISR: Blog posts use 24-hour ISR (`src/config/isr.ts`) plus on-demand webhook revalidation via `POST /api/revalidate`
- **Key Features to Preserve**:
  - Home, About (with `OPEN_TO_WORK_MODE` toggle and resume download), and Blog (pagination, RichText rendering, GitHub Gist embedding, dark/light theme toggle)
  - Dynamic SEO routes: `/robots.txt`, `/sitemap.xml`, `/sitemap-isr.xml`
  - Developer & diagnostic routes: `/dev-info`, `/debug`, `/api/status`, `/api/revalidate`

## Repository Conventions

1. **Component Folder Structure**: Every reusable component under `src/components/` lives in its own folder:
   ```text
   src/components/ComponentName/
   ├── ComponentName.tsx
   ├── ComponentName.module.css
   └── index.tsx
   ```
   Import via `@/components/ComponentName`.
2. **Centralized Site Config & Guards**: Never hardcode personal domain, email, name, social handles/URLs, or profile/OG image paths in source files. Always import from `SITE_CONFIG` in `src/config/site.ts`.
   - If you change `SITE_CONFIG.guards` in `src/config/site.ts`, run `npm run sync:guards` to regenerate `scripts/guard-config.js` (do not hand-edit `scripts/guard-config.js`).
3. **ISR Revalidate Exports**: Next.js requires static literal numbers for `export const revalidate = ...` in page files. Keep page literals in sync with `src/config/isr.ts`.
4. **Zero-Secret Local Builds**: Builds and checks must succeed without Contentful credentials via the graceful fallback in `src/lib/contentful.ts`. See `.env.example` for all supported environment variables.
5. **Security Rules**:
   - Never log webhook secrets or tokens in `/api/revalidate` or other API routes.
   - Do not reintroduce destructive bulk-delete HTTP endpoints (retired `/api/delete-all-posts`; keep `contentful-management` in `devDependencies` / CLI scripts only).
   - Keep internal/diagnostic routes (`/dev-info`, `/debug`, `/api`) disallowed in `SITE_CONFIG.robots.disallow` and gated to non-production environments (`/dev-info`, `/debug`).
6. **Documentation Cross-References**: All docs under `docs/` are checked by `npm run check:docs` against `docs/README.md` for broken links and orphaned files.
7. **Swiss Design Language**: Follow [`docs/guides/SWISS_DESIGN_LANGUAGE.md`](./docs/guides/SWISS_DESIGN_LANGUAGE.md) for all UI work — single flush-left 12-column grid axis, whitespace/tonal contrast before borders, solid plain text colors (no white/gray text gradients), monochrome site chrome (reserving color for VS Code Gist syntax, "Ask AI", and "Open to Work"), compact Footer colophon, and `prefers-reduced-motion` support.

## Verification Checklist

Run these commands before committing or opening a PR:

```bash
npm run lint
npm run type-check
npm run guards
npm run build
```

## Blog Post Writing Guidelines

When creating or updating blog post drafts under `drafts/`:

- **Folder Structure**: Organize each post in its own slug folder (`drafts/<slug>/index.md` + `drafts/<slug>/images/`). Merging to `main` automatically syncs the draft (and uploads/embeds local images) to Contentful; once published in Contentful, the workflow archives the folder to `published/<slug>/`.
- **Hero Image (`featuredImage`) — Standard Step**: Every new blog post must include a bespoke `1200×1200` (`1:1` square) hero image saved at `drafts/<slug>/images/hero.png` and referenced in YAML frontmatter as `featuredImage: "./images/hero.png"` (automatically uploaded, published, and linked in Contentful by `scripts/create-contentful-draft.js`). Keep the primary headline and subhead inside the **center vertical safe zone** (middle ~60% height) so `16:9` blog cards and `1.91:1` Open Graph previews never clip the title, while Instagram, X, Threads, and LinkedIn display the full `1:1` poster with zero letterbox bars. Design every hero image in an expressive Swiss International Style inspired by poster legends like Saul Bass and Chris Do—combining strict Swiss grid discipline with bold, unmistakable poster presence and unpredictable variety across posts:
  > Build each composition on a saturated, high-impact poster ground—varying boldly across posts, including rich greens and earthy tones (deep forest emerald, olive/moss green, pine teal, burnt terracotta, deep rust/sienna, earthy umber, warm ochre/amber) alongside electric cobalt blue, signal crimson, and rich charcoal ink—rather than defaulting to white. Deliberately alternate the visual energy from post to post so the blog grid feels curated and unpredictable: mix **wild, kinetic 3D-skewed Saul Bass compositions** (tilted _Vertigo_-style optical vortices, nested preview portals, orbital tag rings, jagged signal cuts) with **ultra-minimalist Swiss modernist compositions** (generous negative space, iconic flat Bauhaus/Constructivist geometry, strict orthogonal hairline grids), always directly evoking the post's subject. Omit sequential post numbers (like `NO. 01`) so the artwork stays timeless as the blog grows. Follow a strict mathematical modular grid with asymmetric flush-left alignment (no centered text). Set primary display typography in an extra-bold, heavy, or black grotesque sans-serif (Helvetica Black / Neue Haas Grotesk Black / Univers 85/95 style) with tight line height, punchy scale contrast, and crisp vector-like edges. Guarantee every line of text stays razor-legible with strong contrast against the background (using clean contrast zones, knockout bars, or solid footer backing where needed). Use thin hairline rule lines sparingly without clutter or drop shadows, and finish with subtle tactile paper/print grain. Keep copy concise and spelled accurately so the post's core topic hits immediately, with `reggiepangilinan.com` flush-left on the bottom baseline balanced by a tasteful, compact scannable QR code for `https://reggiepangilinan.com` as a clean Swiss colophon mark (no noisy labels or heavy borders).
  - **Unified Y2K-Primary + 24-Designer Swiss Roster & Zero-Miss Fallback (`scripts/posters/engine.js`)**: Automatically blends three clean, badge-free styles paired with **8 display typography presets** (`scripts/posters/typography.js`) and **4 layout compositions** (`split-right`, `split-left`, `hero-backdrop`, `stacked-band`):
    1. **Y2K × 24 Swiss Designers Remix (~45%, primary)**: Reinterprets any of the **24 iconic Swiss & modernist designers** in `scripts/posters/swiss-designers.js` (Josef Müller-Brockmann, Armin Hofmann, Emil Ruder, Max Huber, Karl Gerstner, Max Bill, Carlo Vivarelli, Ernst Keller, Richard Paul Lohse, Lora Lamm, Niklaus Stoecklin, Herbert Leupin, Donald Brun, Herbert Matter, Emil Cardinaux, Wolfgang Weingart, Rosmarie Tissi, Siegfried Odermatt, Niklaus Troxler, Ralph Schraivogel, Melchior Imboden, Dafi Kühne, Felix Pfäffli / Studio Feixen, and Chris Do) through glossy Y2K liquid-chrome finishes (International Orange, Titanium Obsidian, Electric Cobalt, Brushed Silver + Acid Lime, Signal Crimson, Cyber Emerald, Iridescent Pearl, Obsidian Orange).
    2. **Pure Y2K Modern Chrome (~30%, primary)**: 12 bespoke clean Y2K compositions (`scripts/posters/y2k-styles.js`) with sculpted liquid chrome, wireframe spheres, and four-point starbursts.
    3. **OG Swiss International Style (~25%, occasional)**: Classic timeless compositions from the 24-designer Swiss roster.
       Keep every poster artwork clean (zero `SYSTEM // 2026` pills, zero sequential numbers, zero designer credits on the artwork itself — log engine/style/font in the PR description/logs only — and avoid repetitive 4-point AI sparkle icons). **Write the blog post content first**, then generate **2 distinct hero poster variations as standard** based on the finished post so Reggie can compare and pick his favorite before merging. **Context-Aware Brand Logos (`scripts/posters/brands.js`)**: Automatically incorporate clean, recognizable monochrome/chrome company or tech-stack brand logos whenever brands are part of the blog post's stack or subject; if no brand applies, seamlessly revert to abstract Y2K-primary + 24-Designer Swiss artwork. Deliberately **alternate** across posts between **(1) AI image generation** (Gemini image API / `generate_image`) and **(2) code-generated HTML/SVG + `qrcode` + headless Chrome** (`1200×1200` screenshot), immediately falling back to HTML/SVG + headless Chrome whenever AI image generation is unavailable.
- **Tone & Style**: Write in **first person** (`I` / `my`, not `we` / `our`) so posts read authentically as Reggie's own voice (daily drivers: **.NET, Azure, React, and Node.js**, keeping architectural advice approachable and plain-English without unexplained acronym walls). Keep the tone direct, grounded, and honest (avoid corporate buzzwords or repetitive phrasing like "A candid..."). Use emojis tastefully (e.g. in section headers or callouts) to keep posts lively and engaging without cluttering the copy.
- **Fact-Checking & Verified References (Integrity Rule)**: Always fact-check technical claims, benchmarks, dates, and security/cryptography recommendations before drafting or revising — especially on critical topics like security, privacy, or production architecture. Cite primary sources inline and in a `## 📚 References` section, and **verify that every cited URL is real and reachable**. If a factual claim cannot be backed by a valid, verified reference, **do not include that claim in the post**. Never embed external image URLs (`https://...`) in Markdown body copy since Contentful only embeds local `./images/...` assets.
- **Reader-Visible Scope**: Focus on architecture, trade-offs, and features readers can see on the site or verify in the public repo (avoid writing about hidden/internal-only toggles or diagnostic routes).
- **RichTextRenderer Compatibility**: Start body headings at `##` (`H1` is ignored since the page title is already `<h1>`) and avoid Markdown tables (`BLOCKS.TABLE` is ignored — use bullet lists or blockquotes instead).
- **Visuals & Links**: Prefer simple, high-contrast minimalist diagrams and infographics (`![alt](./images/...)`) over long code dumps, and link referenced repository files directly to GitHub (`[\`path/to/file.ts\`](https://github.com/reggiepangilinan/mywebsite/blob/main/path/to/file.ts)`), which open in a new tab. For in-body infographics and diagrams, **prefer a vertical, mobile-friendly portrait layout first** (e.g., `3:4` or `2:3` such as `1080×1440` with large, phone-legible typography and single-column or stacked cards); only revert to a horizontal (`16:9`) layout when a wide timeline or side-by-side matrix genuinely requires horizontal space. (Hero images `featuredImage` use `1200×1200` / `1:1` square.)
- **Related Posts**: Cross-post links are rendered automatically by the `<RelatedPosts />` component at the bottom of `/blog/[slug]` using shared frontmatter `tags` (so drafts never 404 and older posts never need manual edits). Reuse consistent tags across related posts (e.g., `Next.js`, `Contentful`, `Netlify`, `TypeScript`, `GitHub Actions`, `Security`, `SEO`) instead of maintaining a manual "Related Posts" section in Markdown.

## Git & Deployment Workflow

- Always work on a feature branch and open a Pull Request against `main`.
- Wait for GitHub Actions CI (`lint`, `type-check`, `guards`, `build`) and the Netlify Deploy Preview to pass before merging to `main`.
- Never commit secrets or `.env.local` files.
