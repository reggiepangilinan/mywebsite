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
   - `/api/delete-all-posts` must remain disabled unless `ENABLE_DELETE_ALL_POSTS=true` is explicitly set.
   - Keep internal/diagnostic routes (`/dev-info`, `/debug`, `/api`) disallowed in `SITE_CONFIG.robots.disallow`.
6. **Documentation Cross-References**: All docs under `docs/` are checked by `npm run check:docs` against `docs/README.md` for broken links and orphaned files.

## Verification Checklist

Run these commands before committing or opening a PR:

```bash
npm run lint
npm run type-check
npm run guards
npm run build
```

## Git & Deployment Workflow

- Always work on a feature branch and open a Pull Request against `main`.
- Wait for GitHub Actions CI (`lint`, `type-check`, `guards`, `build`) and the Netlify Deploy Preview to pass before merging to `main`.
- Never commit secrets or `.env.local` files.
