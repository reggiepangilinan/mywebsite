# 🇨🇭 Swiss Design Language Guideline

This guide defines the visual and structural design language for **Reggie Pangilinan's** personal website. Inspired by the **Swiss International Typographic Style** (Josef Müller-Brockmann, Massimo Vignelli, Dieter Rams), the goal is maximum clarity, calm breathing room, and timeless minimalism.

---

## 1. Grid & Alignment

- **Single Flush-Left Axis**: Align the Header brand mark (`Reggie Pangilinan`), Hero content, page/section headings, content blocks, and Footer colophon onto one shared flush-left axis inside `.container` (`max-width: 1200px`).
- **12-Column Mathematical Grid**: Use proportional column spans (e.g., `6 / 3 / 3` for the Footer colophon, `3` equal columns for capability pillars) so elements distribute cleanly across desktop viewports without hollow dead zones.
- **Avoid Generic Centered Cards**: Do not wrap short copy in rounded drop-shadow boxes or center-align multi-line body text.

---

## 2. Whitespace First, Minimal Lines

- **Organize UI Through Space, Not Lines**: Prefer Swiss design techniques — **Gestalt proximity** (tighter spacing within an item, clearly larger `--space-3xl` to `--space-5xl` gaps between distinct items/sections), **typographic hierarchy** (weight, scale, muted metadata), **shared left alignment**, and **subtle tonal surface shifts** (`--color-bg` ↔ `--color-bg-secondary`) — over drawing horizontal divider rules between sections, feeds, or list items.
- **Lineless Lists & Feeds**: Do not place repeating `border-bottom` / `border-top` lines between blog posts, feature items, or masthead/search/feed sections. Let generous vertical rhythm (`gap: var(--space-3xl)` to `var(--space-4xl)`) separate each entry cleanly.
- **Avoid Line Clutter**: Never stack multiple borders around headings, cards, and footers. Reserve `1px solid var(--color-border)` strictly for major structural chrome boundaries (such as the sticky Header bottom edge, Footer top edge, or discrete interactive inputs).
- **Tasteful Indices**: Tabular monospace numerals (`01`, `02`, `03` with `font-variant-numeric: tabular-nums`) may be used quietly (`--color-text-muted`, reduced opacity) to anchor structured pillars—never as noisy oversized badges or boxed labels.

---

## 3. Typography & Hierarchy

- **Primary Typeface**: **Inter** (`--font-inter` loaded in `src/app/layout.tsx`, mapped to `--font-family` in `src/app/globals.css`) across the entire site for clean Swiss neo-grotesque proportions.
- **Solid Plain Text**: Headings, navigation links, logo, and footer links use solid `var(--color-text)` (never white-to-gray or black-to-gray text gradients).
- **Scale & Tracking**:
  - Primary display headings (`h1` and major chapter `h2`): `clamp(2.25rem, 4.5vw, 3.25rem)`, weight `800`, tight line-height (`1.08`), tight letter-spacing (`-0.035em`).
  - Micro-labels / eyebrows / column headings: uppercase, `0.6875rem`–`0.75rem`, tracked (`0.08em`–`0.14em`), `--color-text-muted`.
  - Body copy: comfortable reading measure (`32ch`–`62ch`), line-height `1.6`–`1.7`, `--color-text-secondary`.
- **Consistent Brand Mark**: Always render the full name **Reggie Pangilinan** identically at `18px` (`1.125rem` / `--font-size-lg`, weight `700`, `-0.02em` tracking, quiet `opacity: 0.75` hover) in both the Header and Footer.

---

## 4. Monochrome Palette & Purposeful Color Restraint

All theme tokens live in [`src/app/globals.css`](../../src/app/globals.css):

- **Site Chrome**: Pure black & white monochrome (`#0a0a0a` / `#141414` dark; `#ffffff` / `#f5f5f5` light) with WCAG AA/AAA text contrast.
- **Inline Code**: Crisp high-contrast monochrome pills (`--inline-code-bg`, `--inline-code-text`, `--inline-code-border`).
- **Purposeful Color Exceptions Only**:
  - **Embedded GitHub Gists**: Classic **VS Code Dark+ / Light+** syntax highlighting on neutral code surfaces.
  - **Ask AI Trigger**: Rainbow Gemini gradient on `.searchLabel` in the Header.
  - **Open to Work Status**: Semantic green indicator when `OPEN_TO_WORK_MODE=true`.

---

## 5. Viewport Rhythm

- **Full-Viewport Poster Slides**: Primary landing sections on `/` (Hero and `#what-i-do`) use `min-height: calc(100svh - var(--header-height))` with vertical centering so each chapter holds the viewport cleanly like a Swiss poster slide across viewports. Keep `#what-i-do` stacked vertically in a flush-left Swiss index list (`01` / `02` / `03`) across all viewports for consistent rhythm.
- **Compact Utility Chrome**: Keep the Header (`68px`) and Footer colophon compact and subordinate to page content across all routes (`/`, `/about`, `/blog`, `/blog/[slug]`).

---

## 6. Motion & Accessibility

- Keep hover and entrance transitions restrained (`0.15s`–`0.5s ease`, subtle `1px`–`2px` elevation shifts, zero artificial `800ms` scroll delays).
- Always provide clear `:focus-visible` outlines using `var(--color-focus)`.
- Always respect `@media (prefers-reduced-motion: reduce)` by disabling looping animations (such as the waving hand) and scroll transitions.

---

_See also: [CSS Variables](./CSS_VARIABLES.md) · [Component Convention](./COMPONENT_CONVENTION.md)_
