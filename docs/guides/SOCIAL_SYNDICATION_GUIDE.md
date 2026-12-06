# 📣 Automated Social Syndication Guide

This guide explains how published blog posts are automatically cross-posted to **Instagram** and **Threads** (and how to add future social platforms like LinkedIn, X/Twitter, or Bluesky).

## 🏗️ Architecture Overview

- **Source of Truth**: Published `blogPost` entries in Contentful Delivery API (`scripts/social/lib/contentful.js`).
- **Idempotent Ledger**: `data/social-syndication.json` records `{ postId, permalink, postedAt }` per `slug` and per `platform` so posts are never double-posted (even if you edit or republish a typo in Contentful).
- **Zero-AI Deterministic Copy**: `scripts/social/lib/captions.js` reuses each post's existing Open Graph summary (`title` + `subtitle` / `excerpt`), canonical URL, and tags:
  - **Instagram**: Full `16:9` Swiss hero poster converted on-the-fly to JPEG via Contentful CDN (`?fm=jpg&q=90&w=1440`, required by Instagram's JPEG-only API) + OG summary + canonical URL + clean hashtags (max 2,200 chars).
  - **Threads**: Full `16:9` Swiss hero poster (`IMAGE` post) + OG summary + clickable canonical blog URL (strictly `<= 490` UTF-8 bytes to stay under Meta's 500-byte cap) + primary `topic_tag`.
- **Pluggable Providers**: Each network lives in `scripts/social/providers/<platform>.js` and is registered in `scripts/social/providers/index.js`.
- **Automation**:
  - `.github/workflows/social-syndicate.yml` checks Contentful every **2 hours** and supports manual `workflow_dispatch` (including dry-run, 1-post smoke test, and full batch backfill with 45s spacing).
  - `.github/workflows/social-refresh-tokens.yml` refreshes 60-day Meta long-lived tokens every **21 days**.

---

## 🛠️ One-Time Meta Setup (Free, Zero App Review Required)

Because you are posting **only to your own accounts**, your Meta app can stay in **Development Mode** — you do **not** need Meta App Review or Business Verification.

### 1. Switch Instagram to a Creator or Business Account

1. Open the Instagram mobile app → **Settings and privacy** → **Account type and tools** → **Switch to professional account**.
2. Choose **Creator** (or **Business**).
3. No Facebook Page is needed because this integration uses **Instagram API with Instagram Login** (`graph.instagram.com`).

### 2. Create One Meta App (Instagram + Threads)

1. Go to [developers.facebook.com](https://developers.facebook.com/) → **My Apps** → **Create App**.
2. Choose **Business** (or select both the **Instagram** and **Threads** use cases).
3. **Instagram setup**:
   - Under **Instagram → API setup with Instagram business login**, add your Instagram account as an **Instagram Tester** (accept the invite in Instagram Settings → Website permissions → Apps and websites → Tester invites).
   - Click **Generate token** next to your account (this produces a 60-day long-lived token with `instagram_business_basic` and `instagram_business_content_publish`).
   - Copy your **Instagram User ID** (numeric ID shown next to the account, or query `GET https://graph.instagram.com/v25.0/me?fields=id,username&access_token=<TOKEN>`).
4. **Threads setup**:
   - Add the **Threads** use case to your app and add your Threads account under **App roles → Roles → Threads Testers** (accept the invite in Threads Settings → Account → Website permissions → Invites).
   - Authorize with scopes `threads_basic,threads_content_publish` and exchange for a 60-day long-lived token via `GET https://graph.threads.net/access_token?grant_type=th_exchange_token&client_secret=<THREADS_APP_SECRET>&access_token=<SHORT_TOKEN>`.
   - Copy your **Threads User ID** (`GET https://graph.threads.net/v1.0/me?fields=id,username&access_token=<TOKEN>`).

### 3. Add GitHub Actions Secrets

In your GitHub repository → **Settings → Secrets and variables → Actions**, add:

- `INSTAGRAM_USER_ID` — Your Instagram professional user ID
- `INSTAGRAM_ACCESS_TOKEN` — Your 60-day Instagram Login access token
- `THREADS_USER_ID` — Your Threads user ID
- `THREADS_ACCESS_TOKEN` — Your 60-day Threads access token
- `SOCIAL_SECRETS_ADMIN_TOKEN` _(recommended)_ — Fine-grained GitHub PAT scoped **only** to this repository with **Secrets: Read and write**, allowing `.github/workflows/social-refresh-tokens.yml` to automatically rotate your 60-day Meta tokens every 21 days.

---

## 🚀 Running a Smoke Test & Backfilling All Existing Posts

1. **Dry Run (safe preview)**:
   - Open **Actions → Social Syndication → Run workflow**.
   - Keep `dry_run: true`, `limit: 20`, `order: oldest` and inspect the generated captions and `?fm=jpg` URLs in the logs.
2. **1-Post Live Smoke Test**:
   - Run workflow with `dry_run: false`, `slug: automating-my-blog-workflow-github-actions-gemini`.
   - Verify both Instagram and Threads posts look great and `data/social-syndication.json` was committed.
3. **Backfill All Remaining Existing Posts**:
   - Run workflow with `dry_run: false`, `limit: 20`, `delay_seconds: 45`, `order: oldest`.
   - Because `order: oldest` publishes chronologically, your newest post lands cleanly at the top of your Instagram profile grid!

---

## 🧩 Adding Future Social Platforms (LinkedIn, X, Bluesky, etc.)

1. Create `scripts/social/providers/<platform>.js` implementing:
   - `id`: unique lowercase key stored in `data/social-syndication.json`
   - `label`: human-readable name for logs
   - `isConfigured(env)`: returns `true` when required secrets are present
   - `validatePost(post)`: returns `{ ok: true }` or `{ ok: false, reason }`
   - `preview(post)`: returns dry-run preview object
   - `publish(post, env)`: publishes and returns `{ postId, permalink }`
2. Register the provider in `scripts/social/providers/index.js`.
3. Pass the new secrets into `.github/workflows/social-syndicate.yml`.

Because `data/social-syndication.json` tracks each platform independently per slug, adding LinkedIn or Bluesky later automatically backfills your archive to the new platform without re-posting to Instagram or Threads.

---

## 🔗 Related Documentation

- [Automated Blog Workflow](./AUTOMATED_BLOG_WORKFLOW.md)
- [Social Share Guide](./SOCIAL_SHARE_GUIDE.md)
- [Blog Setup](../setup/BLOG_SETUP.md)
