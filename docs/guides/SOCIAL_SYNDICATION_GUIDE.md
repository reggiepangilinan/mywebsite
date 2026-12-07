# 📣 Automated Social Syndication Guide (Buffer)

This guide explains how published blog posts are automatically cross-posted to **Instagram**, **Threads**, **X (Twitter)**, and any other social channel connected to your **Buffer** account — using **1 single API key** (`BUFFER_API_KEY`) and **zero Meta/X Developer Portal setup**.

## 🏗️ Architecture Overview

- **Source of Truth**: Live published posts fetched directly from your website's public `/api/search/index` endpoint (`scripts/social/lib/contentful.js`) — **zero Contentful secrets required**, guaranteeing only posts actually live on your blog are syndicated.
- **Auto-Discovered Channels**: `scripts/social/lib/buffer.js` queries Buffer's GraphQL API (`https://api.buffer.com`) to discover every connected channel in your Buffer organization automatically.
- **Platform-Tailored Media Upload**: Your blog's `16:9` hero images stay untouched. During syndication, **Instagram** automatically gets a `1080×1080` (`1:1`) dark-matte framed JPEG (`?fm=jpg&q=90&w=1080&h=1080&fit=pad&bg=rgb:0a0a0a`) so poster typography is never cropped on the IG grid, while **X, Threads, and other channels** share the full `16:9` landscape JPEG (`?fm=jpg&q=90&w=1440`).
- **Zero-AI Deterministic Copy**: `scripts/social/lib/captions.js` reuses each post's existing Open Graph summary (`title` + `subtitle` / `excerpt` + canonical blog URL + tags), automatically tailored to each network's limits:
  - **Instagram**: Up to 2,200 chars + hashtags + feed post metadata (`type: post`, `shouldShareToFeed: true`).
  - **Threads**: Strictly `<= 490` UTF-8 bytes + clickable blog URL.
  - **X (Twitter)**: Strictly `<= 275` weighted chars (accounting for X's 23-char `t.co` URL length) + clickable blog URL.
  - **LinkedIn / Bluesky / Mastodon / Future Channels**: Clean default formatting respecting each network's character cap.
- **Idempotent Ledger**: `data/social-syndication.json` records `{ postId, postedAt }` per `slug` and per `service` so posts are never duplicated (even if edited/republished in Contentful), and connecting a new channel in Buffer later automatically backfills your archive to just the new channel.
- **Automation**: `.github/workflows/social-syndicate.yml` checks Contentful every **2 hours** and supports manual `workflow_dispatch` for dry-runs, 1-post smoke tests, and batch backfills.

---

## 🛠️ 2-Minute Buffer Setup

### 1. Connect Your Channels in Buffer (Free Plan = 3 Channels)

1. Sign up or log in at [buffer.com](https://buffer.com/) (Free plan supports up to **3 channels** — e.g. **Instagram**, **Threads**, and **X**).
2. Connect your accounts via normal 1-click login:
   - **Instagram**: Make sure your IG account is switched to **Creator** or **Business** in the Instagram mobile app (_Settings → Account type and tools_) so Buffer publishes automatically instead of sending manual reminder notifications.
   - **Threads**: Connect your Threads profile.
   - **X (Twitter)**: Connect your X account (or LinkedIn / Bluesky).

### 2. Generate Your Personal Buffer API Key

1. Go to [publish.buffer.com/settings/api](https://publish.buffer.com/settings/api).
2. Click **Create API Key** (name it e.g. `mywebsite-syndication`).
3. Ensure the key includes **`posts:write`**, **`assets:write`**, and **`assets:read`** permissions (all enabled by default on personal keys).
4. Copy the key immediately (Buffer only shows it once).

### 3. Add `BUFFER_API_KEY` to GitHub Secrets

1. Open your GitHub repository → **Settings → Secrets and variables → Actions → New repository secret**.
2. Name: **`BUFFER_API_KEY`**
3. Value: paste your Buffer API key and save.

---

## 🚀 Smoke Test & Backfill All Existing Posts

1. **Dry Run (safe preview)**:
   - Open **Actions → Social Syndication → Run workflow**.
   - Keep `dry_run: true`, `limit: 20`, `order: oldest` and inspect the logs to verify every connected Buffer channel and generated caption.
2. **1-Post Live Smoke Test**:
   - Run workflow with `dry_run: false`, `slug: automating-my-blog-workflow-github-actions-gemini`, `mode: shareNow`.
   - Confirm the post goes live on Instagram, Threads, and X with the hero poster attached, and that `data/social-syndication.json` was committed.
3. **Backfill All Remaining Existing Posts**:
   - Run workflow with `dry_run: false`, `mode: shareNow`, `limit: 20`, `delay_seconds: 45`, `order: oldest`.
   - Using `shareNow` publishes immediately (avoiding Buffer Free's 10-post queue cap), and `order: oldest` publishes chronologically so your newest blog post lands cleanly at the top of your Instagram grid.

---

## 🧩 Adding More Channels Later

Simply connect the new channel (e.g. LinkedIn, Bluesky, Mastodon) in Buffer's dashboard. No code changes or new API keys are needed — on the next scheduled run, `scripts/social/syndicate.js` automatically discovers the new channel and syndicates any posts missing that service in `data/social-syndication.json`.

---

## 🔗 Related Documentation

- [Automated Blog Workflow](./AUTOMATED_BLOG_WORKFLOW.md)
- [Social Share Guide](./SOCIAL_SHARE_GUIDE.md)
- [Blog Setup](../setup/BLOG_SETUP.md)
