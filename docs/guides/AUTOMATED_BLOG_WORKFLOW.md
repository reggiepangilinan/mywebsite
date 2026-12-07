# Automated Blog Posting & Mobile Grilling Workflow

This guide documents the automated blog ideation, mobile grilling, drafting, and phased social distribution workflow for `reggiepangilinan.com`.

## Overview

The workflow runs natively on **GitHub Actions + GitHub Issues + Google Gemini API**, feeding directly into the existing Git-to-Contentful pipeline (`.github/workflows/push-contentful-draft.yml`).

- **Cadence**: Twice a week — **Wednesday & Saturday at 8:00 AM PST** (`0 16 * * 3,6` UTC).
- **Discovery Sources**: Hacker News top stories, TL;DR RSS feeds (`tech`, `ai`, `webdev`), and Dev.to top recent posts from the last 3–4 days, automatically deduplicated against `published/` and `drafts/`.
- **Mobile Reply Loop**: GitHub sends instant notifications to **Gmail** and **GitHub Mobile**. Replying directly from Gmail on your phone (or GitHub Mobile) posts a comment on the Issue and triggers Gemini within ~15 seconds.
- **Ad-Hoc Posts**: Open a new GitHub Issue titled `[Blog Idea] <topic or URL>` (or labeled `blog-idea`) anytime from GitHub Mobile or web to enter the exact same grilling → PR pipeline.

## One-Time Setup (GitHub Repository Settings)

1. **Add Gemini API Key**:
   - Go to **Settings → Secrets and variables → Actions → New repository secret**.
   - Name: `GEMINI_API_KEY` (create a dedicated free-tier key at Google AI Studio so your Netlify website key stays isolated).
   - _(Optional)_ Add Actions variables `GEMINI_MODEL` (default: `gemini-pro-latest`, with automatic `/v1beta/models` live discovery fallback) or `GEMINI_IMAGE_MODEL` (default: `gemini-3.5-flash-image`).
2. **Allow GitHub Actions to Open PRs**:
   - Go to **Settings → Actions → General → Workflow permissions**.
   - Check **"Allow GitHub Actions to create and approve pull requests"** and click **Save**.
3. **Verify Email Replies**:
   - Ensure GitHub email notifications are enabled for Issues in your GitHub Notification Settings so every pitch and grilling round lands in your Gmail inbox (allowing direct reply-by-email from your phone).

## Workflow State Machine

| Label           | Meaning                                       | Next Step                                                               |
| :-------------- | :-------------------------------------------- | :---------------------------------------------------------------------- |
| `blog-pitch`    | Scheduled Wed/Sat 3-topic pitch               | Reply `1`, `2`, or `3` (+ optional thoughts), `"write it"`, or `"skip"` |
| `blog-idea`     | Ad-hoc `[Blog Idea]` issue                    | Automatically triggers a 4-question grilling round                      |
| `blog-grilling` | 4 sharp grilling questions posted             | Reply with your opinions/war stories (voice-to-text works great!)       |
| `blog-drafted`  | PR opened with draft, hero image & Social Kit | Review & merge PR to `main` → auto-syncs to Contentful draft            |
| `blog-skipped`  | Cycle skipped                                 | Issue closed; next pitch arrives Wed/Sat                                |

## Quick Reply Commands

- `1`, `2`, or `3` — Pick a pitched topic to start the grilling round.
- Include `write it` — Skip extra grilling and go straight to drafting + PR.
- `skip` — Skip this cycle and close the issue.
- `revise: <your notes>` _(on any open `blog/*` PR)_ — Automatically applies your edits to `drafts/<slug>/index.md`, re-runs all CI checks, pushes a new commit to the same PR, re-syncs the unpublished Contentful draft, and replies with updated preview links.

### Draft & Live Preview Right From the PR

Every PR touching `drafts/**` (and every `revise:` update) automatically syncs the post as an **unpublished draft** in Contentful via `.github/workflows/blog-pr-preview.yml` and posts clean, secret-safe preview links:

- **Contentful Studio Draft Entry** (`https://app.contentful.com/spaces/<space>/entries/<id>`) — click **Open preview** inside Contentful for the live rendered Next.js draft preview.
- **Rendered Markdown on GitHub** (`drafts/<slug>/index.md`) & **Hero Poster** (`drafts/<slug>/images/hero.png`).

## Security & Integrity Guardrails

- `.github/workflows/blog-autopilot-respond.yml` strictly checks `github.actor == github.repository_owner` before running. Comments or issues from bots or external users are ignored.
- `GEMINI_API_KEY` is never logged.
- **Mandatory Fact-Check & Live Reference Verification**: Every automated draft (and `revise:` update) runs a dedicated second-pass fact-check — strictly checking technical accuracy on critical topics like security, cryptography, and benchmarks — and live-verifies every cited URL (`2xx`/`3xx`). Any broken or unverified URL is stripped, and any factual claim lacking a valid backing reference is omitted rather than published.
- Every generated draft runs `npm run lint`, `npm run type-check`, `npm run guards`, and `npm run build` before opening a Pull Request.

## Desktop / High-Craft Polishing (`blog-autopilot` Skill)

When you are on desktop in Antigravity, you can invoke the **`blog-autopilot`** skill anytime:

- Live interactive grilling on an ad-hoc topic or URL.
- Generating or upgrading a bespoke `1200×1200` (`1:1` square) Swiss International Style hero poster (`drafts/<slug>/images/hero.png`) or mobile-friendly portrait (`3:4`) infographic.

## Hero Poster Generation (Y2K-Primary + 24-Designer Swiss Engine + Zero-Miss Fallback)

Every automated blog draft guarantees a clean `1200×1200` (`1:1` square) `drafts/<slug>/images/hero.png` (keeping the headline inside the center vertical safe zone for `16:9`/`1.91:1` blog & OG previews, with zero letterbox bars on Instagram, X, Threads, and LinkedIn, and zero noisy pills or badges). `scripts/posters/engine.js` randomly blends three visual modes paired with **8 display typography presets** (`scripts/posters/typography.js`) and **4 layout compositions** (`split-right`, `split-left`, `hero-backdrop`, `stacked-band`):

- **Y2K × 24 Swiss Designers Remix (~45%)**: Reinterprets the 24 iconic Swiss designers (`scripts/posters/swiss-designers.js`) in glossy Y2K liquid chrome finishes.
- **Pure Y2K Modern Chrome (~30%)**: 12 bespoke Y2K Modern Chrome compositions (`scripts/posters/y2k-styles.js`).
- **OG Swiss International Style (~25%)**: Classic timeless posters from the 24-designer Swiss roster.

Each post alternates between two rendering paths (logged in the PR checklist, never printed on the poster):

1. **AI Image API** (even post count): Calls Gemini image generation first (`1:1` square) enriched with the selected style + typography art-direction brief.
2. **HTML/SVG + `qrcode` + Headless Chrome** (odd post count): Renders a bespoke `1200×1200` poster + real scannable QR code via preinstalled headless Chrome.
3. **Immediate Fallback**: If the AI image API fails (e.g., free-tier HTTP `429` or `404`), `scripts/blog-autopilot.js` **immediately falls back** to the HTML/SVG + headless Chrome generator so no blog post ever ships without a hero image.
4. **Local Sample Preview**: Run `node scripts/posters/render-samples.js --list`, `--all-y2k`, `--all-y2k-swiss`, or `--all-swiss` anytime to preview styles locally.

## Social Distribution (Phased)

### Phase 1 — Bundled Social Distribution Kit (Active)

Every PR description and issue completion comment automatically includes ready-to-paste copy tailored to your post:

- **X (Twitter)**: Single punchy post + 3-tweet mini-thread.
- **LinkedIn**: Practitioner-focused hook + takeaways.
- **Reddit**: Recommended subreddits + a non-promotional discussion post (kept manual so your account never trips subreddit self-promo filters).

### Phase 2 — Automated Sharing on Contentful Publish (Blueprint)

When you publish a post in Contentful, `.github/workflows/push-contentful-draft.yml` archives `drafts/<slug>/` into `published/<slug>/`. A future `.github/workflows/social-share.yml` workflow can trigger on new `published/<slug>/index.md` commits to auto-post to:

- **X (Twitter)** Free tier write-only API (~500 posts/month).
- **Bluesky** AT Protocol API (free).
- **Dev.to** API with `canonical_url` pointing back to `reggiepangilinan.com/blog/<slug>` for SEO.
- **Reddit** remains human-in-the-loop using Phase 1's discussion copy.

## Related Files

- `scripts/blog-autopilot.js` — Trend discovery, Gemini grilling, draft & Social Kit generator.
- `.github/workflows/blog-autopilot-pitch.yml` — Wed & Sat scheduled pitch workflow (also supports manual `workflow_dispatch`).
- `.github/workflows/blog-autopilot-respond.yml` — Real-time issue & comment handler.
- `.github/workflows/push-contentful-draft.yml` — Existing Git-to-Contentful draft sync & publisher archival.
