# Personal Website

A modern personal portfolio and blog built with **Next.js 16** (App Router, Turbopack), **React 19**, **TypeScript**, and **CSS Modules**, hosted on **Netlify** with **Contentful CMS**.

## ✨ Features

- 🚀 **Next.js 16 & React 19**: App Router, Turbopack, and React 19
- 📱 **Responsive Design**: Mobile-first layout with dark/light theme toggle
- 🎨 **CSS Modules**: Scoped styling with design tokens in `src/app/globals.css` (no Tailwind CSS)
- 📝 **Dynamic Blog**: Contentful CMS integration with RichText rendering, pagination, and API-based GitHub Gist embedding
- ⚡ **Hybrid SSG + ISR**: Static Home/About pages + 24-hour ISR and on-demand webhook revalidation (`/api/revalidate`)
- 🔍 **Dynamic SEO**: Auto-generated `/robots.txt`, `/sitemap.xml`, and `/sitemap-isr.xml`
- 💼 **Open to Work Mode**: Build-time toggle for professional profile sections and resume download
- 🛡️ **Automated Quality & Guards**: ESLint 9 flat config, TypeScript checks, `SITE_CONFIG` hardcoded-value guards, docs cross-reference checks, GitHub Actions CI, and Dependabot
- 🛠️ **Developer Tools**: Built-in diagnostic routes (`/dev-info`, `/debug`, `/api/status`, `/api/revalidate`)

## 🏗️ Architecture

- **Static Pages (SSG)**: `/` and `/about` (`OPEN_TO_WORK_MODE` evaluated at build time)
- **Dynamic Blog & ISR**: Contentful-powered `/blog`, `/blog/page/[page]`, and `/blog/[slug]` with 24-hour ISR (`src/config/isr.ts`) and webhook revalidation
- **Centralized Configuration**: Site metadata/guards (`src/config/site.ts`), ISR (`src/config/isr.ts`), and blog settings (`src/config/blog.ts`)
- **Request Proxy & Headers**: Security headers, CSP, and double-slash URL normalization in `src/proxy.ts`
- **Hosting**: Netlify with `@netlify/plugin-nextjs` (`netlify.toml`, Node.js 22 LTS)

## 🚀 Quick Start

### Prerequisites

- Node.js 22+
- npm

### Installation

```bash
# Clone the repository
git clone <repository-url>
cd mywebsite

# Install dependencies
npm ci

# Start development server
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) to view the site.

### Environment Setup

Local development and production builds work **without** Contentful credentials via the graceful fallback in `src/lib/contentful.ts`.

To enable live Contentful data or optional flags locally, copy [`.env.example`](./.env.example) to `.env.local`:

```bash
cp .env.example .env.local
```

Supported environment variables:

```bash
CONTENTFUL_SPACE_ID=your_space_id
CONTENTFUL_ACCESS_TOKEN=your_access_token
REVALIDATION_SECRET=your_webhook_secret

# Optional: Control job search content visibility (requires rebuild)
OPEN_TO_WORK_MODE=false

# Optional: Diagnostic logging
ENABLE_ISR_LOGS=false
DEBUG=false

# Optional: Dangerous bulk delete endpoint guard (/api/delete-all-posts)
ENABLE_DELETE_ALL_POSTS=false
```

### 💼 Open to Work Mode

Control the visibility of professional content on the About page:

- Set `OPEN_TO_WORK_MODE=true` to show the Open to Work banner, Key Skills, Tech Stack, Recent Experience, and Resume download
- Set to `false` or omit to hide job search related content
- **Rebuild required** — changes take effect on rebuild/redeploy because `/about` is statically generated
- See [Open to Work Mode Guide](./docs/guides/OPEN_TO_WORK_MODE.md) for details

## 📚 Documentation

- **[Agent Maintenance Guide](./AGENTS.md)** — Repository conventions, guard rules, security constraints, and PR workflow for Antigravity and coding agents
- **[Documentation Index](./docs/README.md)** — Full catalog of setup, feature, configuration, and deployment docs:
  - **[Setup Guides](./docs/setup/)** — Blog, favicon, email, and repository setup
  - **[Feature Guides](./docs/guides/)** — SEO, webhooks, Gist embedding, Open to Work mode, and code quality
  - **[Configuration](./docs/configuration/)** — ISR, rendering strategy, and cost optimization
  - **[Deployment](./docs/deployment/)** — Netlify setup, revalidation, and logging
  - **[Guards](./docs/guards/)** — Automated `SITE_CONFIG` pattern validation

## 🛠️ Available Scripts

```bash
npm run dev          # Start development server (Turbopack)
npm run build        # Build for production
npm run start        # Start production server
npm run lint         # Run ESLint (flat config)
npm run lint:fix     # Run ESLint with auto-fix
npm run type-check   # Run TypeScript compiler check
npm run guards       # Validate/sync SITE_CONFIG guards, lint, hardcoded-value scan, and docs check
npm run sync:guards  # Regenerate scripts/guard-config.js from src/config/site.ts
```

## 📁 Project Structure

```text
.agents/                    # Antigravity cloud environment setup
.github/                    # GitHub Actions CI, Dependabot, and Copilot instructions
AGENTS.md                   # Agent maintenance guide and workflow conventions
src/
├── app/                    # Next.js App Router pages, SEO routes, and API routes
│   ├── about/              # About page (SSG)
│   ├── blog/               # Blog listing, pagination, and posts (ISR)
│   ├── dev-info/           # Development dashboard
│   ├── debug/              # RichText localStorage debug viewer
│   ├── api/                # API routes (/api/revalidate, /api/status, /api/delete-all-posts)
│   ├── robots.txt/         # Dynamic robots.txt
│   ├── sitemap.xml/        # Dynamic sitemap.xml
│   └── sitemap-isr.xml/    # ISR-cached sitemap
├── components/             # Reusable React components (folder-per-component convention)
├── config/                 # Centralized configuration (site.ts, isr.ts, blog.ts)
├── contexts/               # React contexts (ThemeContext)
├── hooks/                  # Custom React hooks
├── lib/                    # Contentful client, SEO helpers, URL utilities, and loggers
└── proxy.ts                # Next.js 16 proxy for URL normalization & security headers
scripts/                    # Guard validation, syncing, and helper scripts
docs/                       # Project documentation
public/                     # Static assets
```

## 📋 Development Conventions

### Component Structure

Each component under `src/components/` lives in its own folder:

```text
src/components/ComponentName/
├── ComponentName.tsx          # Main component file
├── ComponentName.module.css   # CSS Modules for styling
└── index.tsx                  # Re-export for clean imports
```

Import components via `@/components/ComponentName`.

### Centralized Site Config & Guards

Never hardcode personal domain, email, name, social handles/URLs, or profile/OG image paths in source files — always import `SITE_CONFIG` from `@/config/site`. Run `npm run guards` before committing.

## 🚀 Deployment & Workflow

- **CI**: GitHub Actions (`.github/workflows/ci.yml`) runs `lint`, `type-check`, `guards`, and `build` on every PR and push to `main`.
- **Dependency Updates**: Dependabot (`.github/dependabot.yml`) opens weekly update PRs for npm packages and GitHub Actions.
- **Previews & Production**: Every Pull Request gets a Netlify Deploy Preview; merging to `main` deploys to production. See the [Netlify Deployment Guide](./docs/deployment/NETLIFY_DEPLOY.md) for details.

## 🤝 Contributing

1. Create a feature branch from `main`
2. Make your changes following [AGENTS.md](./AGENTS.md)
3. Verify locally with `npm run lint && npm run type-check && npm run guards && npm run build`
4. Open a Pull Request and confirm GitHub Actions CI and the Netlify Deploy Preview pass before merging

## 📄 License

This project is licensed under the MIT License.
