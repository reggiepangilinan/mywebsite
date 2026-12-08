# Comprehensive Website Cost Analysis — \$0/Month Free-Tier Architecture

## Executive Summary

**Target Monthly Cost: \$0.00 / month**  
**Hosting & Runtime Stack**: Next.js 16 (App Router) on **Netlify Free Tier** (`@netlify/plugin-nextjs`), **Contentful Free Tier** (CMS + image transforms), **Google Gemini API** (AI search with local lexical fallback), **GitHub Actions** (CI, blog draft sync, social syndication), and **Buffer Free Tier**.

This analysis documents how every route, API endpoint, and background workflow stays comfortably within free-tier quotas.

---

## 📊 Component-by-Component Quota & Cost Breakdown

### 🏠 Static Pages (SSG — \$0)

| Page                                    | Rendering Strategy                                          | Contentful Calls | Netlify Functions |
| :-------------------------------------- | :---------------------------------------------------------- | :--------------- | :---------------- |
| **Home (`/`)**                          | Static Server Component (`SSG`)                             | 0                | 0                 |
| **About (`/about`)**                    | Static (`SSG`, `OPEN_TO_WORK_MODE` evaluated at build time) | 0                | 0                 |
| **Diagnostics (`/dev-info`, `/debug`)** | Gated to `404` in production                                | 0                | 0                 |

### 📝 Blog System (Hybrid Dynamic + 24h ISR + On-Demand Webhooks)

| Component                                | Strategy                                                                     | Contentful Projection                                                     | Revalidation                                  |
| :--------------------------------------- | :--------------------------------------------------------------------------- | :------------------------------------------------------------------------ | :-------------------------------------------- |
| **Blog List (`/blog`)**                  | Dynamic (`force-dynamic`)                                                    | `getBlogPostSummaries()` (`select`, `include: 1`, no body)                | Immediate (tracked in `#12` for optional ISR) |
| **Blog Posts (`/blog/[slug]`)**          | On-demand ISR (`dynamicParams = true`, no build-time `generateStaticParams`) | Full entry (`include: 2`), skips extra `getAssets()` when resolved inline | 24 hours (`86400s`) + `POST /api/revalidate`  |
| **Paginated Blog (`/blog/page/[page]`)** | ISR                                                                          | `getBlogPostSummaries()` (`select`, `include: 1`, no body)                | 1 hour (`3600s`)                              |

### 🤖 SEO, Feeds & AI Discovery

| Endpoint               | Strategy                                   | Contentful Projection                                   | Cache-Control                                 |
| :--------------------- | :----------------------------------------- | :------------------------------------------------------ | :-------------------------------------------- |
| **`/robots.txt`**      | Static Route Handler                       | 0                                                       | 24 hours (`s-maxage=86400`)                   |
| **`/sitemap.xml`**     | Dynamic + CDN cache + webhook revalidation | `getBlogPostSummaries()` (`include: 0`, no body/images) | 1 hour (`s-maxage=3600`, `no-store` on error) |
| **`/sitemap-isr.xml`** | ISR (6 hours)                              | `getBlogPostSummaries()` (`include: 0`, no body/images) | 6 hours (`21600s`, `no-store` on error)       |
| **`/rss.xml`**         | Dynamic + CDN cache + webhook revalidation | `getBlogPostSummaries()` (`include: 0`)                 | 5 minutes (`s-maxage=300`)                    |
| **`/llms.txt`**        | Dynamic + CDN cache + webhook revalidation | `getBlogPostSummaries()` (`include: 0`)                 | 5 minutes (`s-maxage=300`)                    |

### 🔍 Search & Operational APIs

| Endpoint                                         | Free-Tier Guardrails                                                                                                                                                                                                                                                                                                          |
| :----------------------------------------------- | :---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **`POST /api/search` & `POST /api/blog/search`** | Trusted Netlify edge IP (`x-nf-client-connection-ip`) sliding-window rate limit (10 req/min), 10-minute response cache, 5-minute in-memory Contentful catalog cache, local pre-ranking (top 15 full snippets + compact metadata for remaining posts to cut Gemini input tokens ~70–85%), and zero-cost local lexical fallback |
| **`GET /api/search/index`**                      | `getBlogPostSummaries()` (`include: 0`), lazy-loaded only when `⌘K` opens, 5-minute CDN cache                                                                                                                                                                                                                                 |
| **`POST /api/revalidate`**                       | Constant-time auth (header or Contentful webhook body), invalidates posts, `/blog`, sitemaps, `/rss.xml`, and `/llms.txt`                                                                                                                                                                                                     |
| **`GET /api/draft` & `/api/disable-draft`**      | Signed single-slug HMAC preview links + Contentful Studio preview                                                                                                                                                                                                                                                             |
| **`GET /api/status`**                            | Lightweight uncached health JSON (0 external API calls)                                                                                                                                                                                                                                                                       |

### ⚙️ GitHub Actions Automation (\$0 on Public Repo)

- **CI (`ci.yml`)**: Runs `lint`, `type-check`, `guards`, `test` (fast Vitest ~2–4s), and `build` with read-only permissions.
- **Social Syndication (`social-syndicate.yml`)**: Pure Node built-ins (no `npm ci` step), runs every 2 hours at `:23`.
- **Contentful Draft Sync (`push-contentful-draft.yml`)**: Triggered only on `drafts/**` or `published/**` pushes to `main`.

---

## 🎯 Key \$0/Month Architectural Guardrails

1. **Zero Netlify Image CDN Spend**: `images: { unoptimized: true }` in `next.config.ts`. Static portraits live in `public/`, while Contentful blog images use Contentful's free `images.ctfassets.net` query transforms (`optimizeContentfulImage`).
2. **Zero Build-Time Blog Explosion**: `/blog/[slug]` relies on on-demand 24-hour ISR instead of build-time `generateStaticParams`, keeping Netlify Deploy Previews fast and build minutes low.
3. **Zero Paid Add-Ons**: No external Redis, paid APM, or paid search SaaS — in-process caches, rate limiters, and structured `console.error`/`console.warn` logs keep everything self-contained and free.

---

## 📚 Related Documentation

- **[Cost Optimization Summary](./COST_OPTIMIZATION_SUMMARY.md)**
- **[ISR Configuration Guide](./ISR_CONFIGURATION_GUIDE.md)**
- **[SEO Cost Optimization](./SEO_COST_OPTIMIZATION.md)**
- **[Server vs Client Analysis](./SERVER_VS_CLIENT_ANALYSIS.md)**

---

_Last updated: December 2026 — verified for Next.js 16 on Netlify Free Tier._
