# Copilot Instructions

<!-- Workspace-specific custom instructions. Keep aligned with AGENTS.md at the repository root. -->

## Project Overview

This is a personal portfolio and blog built with:

- **Framework**: Next.js (App Router) with TypeScript
- **Styling**: CSS Modules (no Tailwind CSS)
- **Rendering**: Hybrid SSG (`/`, `/about`) + ISR & on-demand revalidation (`/blog`, `/api/revalidate`)
- **CMS**: Contentful (`src/lib/contentful.ts`)
- **Hosting**: Netlify (`@netlify/plugin-nextjs`, `netlify.toml`)

## Development Guidelines

1. **Styling**: Use CSS Modules for all component styles (`ComponentName.module.css`).
2. **Rendering & ISR**: Do NOT enable `output: 'export'` — the site relies on Next.js API routes, dynamic SEO routes, middleware/proxy headers, and ISR on Netlify. Keep literal `revalidate` exports aligned with `src/config/isr.ts`.
3. **Site Config Guards**: Never hardcode personal domain, email, name, social links, or profile/OG image paths. Import `SITE_CONFIG` from `@/config/site`. If you edit `SITE_CONFIG.guards`, run `npm run sync:guards`.
4. **Components**: Create reusable components with TypeScript interfaces using the folder structure below.
5. **Images**: Use Next.js `Image` component (`images.unoptimized: true` is configured in `next.config.ts`).
6. **Responsive Design**: Implement mobile-first responsive design using CSS Grid and Flexbox.
7. **Security**: Never log secrets in API routes; keep `/api/delete-all-posts` gated behind `ENABLE_DELETE_ALL_POSTS=true`.
8. **Verification**: Run `npm run lint`, `npm run type-check`, `npm run guards`, and `npm run build` before opening a PR.

## Component Convention

Each component must have its own folder structure:

```text
src/components/ComponentName/
├── ComponentName.tsx          # Main component file
├── ComponentName.module.css   # CSS modules for styling
└── index.tsx                  # Re-export for clean imports
```

This enables clean imports: `import ComponentName from '@/components/ComponentName'`.

## File Structure

- `src/app/` — App Router pages, layouts, dynamic SEO routes, and API routes
- `src/components/` — Reusable React components (each in its own folder)
- `src/config/` — Centralized configuration (`site.ts`, `isr.ts`, `blog.ts`)
- `src/lib/` — Contentful client, SEO helpers, URL utilities, and logging
- `src/hooks/` — Custom React hooks
- `scripts/` — Guard and validation scripts
- `public/` — Static assets
- `docs/` — Project documentation (indexed from `docs/README.md`)

See `AGENTS.md` for full maintenance and PR workflow guidelines.
