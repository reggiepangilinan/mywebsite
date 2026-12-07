---
title: 'Auto-Syndicating My Blog to Social Media for $0/mo'
subtitle: 'How I wired GitHub Actions, Buffer’s GraphQL API, and my public blog index into an extensible, zero-maintenance distribution loop — plus the exact free-tier runway math.'
slug: 'automated-social-syndication-workflow'
excerpt: 'Writing a post is only half the work; remembering to share it everywhere is the part most developers drop. Here is the exact $0/month stack I built to auto-syndicate every new post across social platforms using GitHub Actions, Buffer GraphQL, and a plain JSON ledger in Git.'
author: 'Reggie Pangilinan'
featuredImage: './images/hero.png'
publishDate: '2026-12-07'
tags:
  - 'GitHub Actions'
  - 'Next.js'
  - 'Contentful'
  - 'Web Development'
  - 'Automation'
---

Publishing a blog post is the easy part. Remembering to resize the hero image for Instagram, write a punchy caption for X, add hashtags, paste the link, and do it consistently every single time I hit publish — that is the part that quietly falls off the calendar.

After automating my ideation, drafting, and Contentful sync pipeline, I still had one manual gap left at the very end: **distribution**. So I closed the loop. Now, whenever a post goes live on my blog, it automatically syndicates to my connected social accounts (**X** and **Instagram**, with room for **Threads** or **LinkedIn**) — with **one API key**, **zero database**, and a **$0/month** bill.

Here is how the whole thing works, what the stack looks like, how far the free tier actually stretches before you hit a wall, and why it is worth building in the first place.

## ⚙️ The Basics: How the Loop Works

I wanted a workflow with zero moving parts to babysit. No webhook debugging, no long-lived server, and no third-party automation platform charging me per task.

The entire flow comes down to five simple steps:

![The $0/mo social syndication loop](./images/syndication-flow.png)

- **1. Publish once in Contentful**: I review my draft in Contentful and click **Publish**. Next.js makes the post live and immediately exposes it through my site's public `/api/search/index` JSON endpoint.
- **2. Scheduled GitHub Actions cron (every 2 hours at `:23`)**: [`.github/workflows/social-syndicate.yml`](https://github.com/reggiepangilinan/mywebsite/blob/main/.github/workflows/social-syndicate.yml) wakes up every two hours on an off-peak minute (`23 */2 * * *`) — or immediately when I trigger it manually via `workflow_dispatch` — and runs [`scripts/social/syndicate.js`](https://github.com/reggiepangilinan/mywebsite/blob/main/scripts/social/syndicate.js).
- **3. Diff against a Git ledger**: The script fetches my live posts and compares each slug against [`data/social-syndication.json`](https://github.com/reggiepangilinan/mywebsite/blob/main/data/social-syndication.json). Anything already recorded for a channel is skipped, making the job completely idempotent — it can run 12 times a day and never double-post.
- **4. Format the poster and publish via Buffer**: For each unsyndicated post, the script auto-discovers every channel connected to my Buffer account, builds a platform-tailored caption with hashtags, formats the hero artwork cleanly for each network, uploads the image to Buffer's Upload Service, and publishes immediately (`shareNow`).
- **5. Commit the ledger back to Git**: Once a post goes out, GitHub Actions writes the post ID and timestamp into `data/social-syndication.json` and commits it back to `main` with `[skip ci]` so it does not trigger a redundant website build.

> 💡 **Real-world GitHub Actions cron gotcha:** I originally scheduled this job for the top of the hour (`0 */2 * * *`), and GitHub Actions quietly dropped scheduled runs during peak global load — something [GitHub's `schedule` event docs](https://docs.github.com/en/actions/writing-workflows/choosing-when-your-workflow-runs/events-that-trigger-workflows#schedule) explicitly warn can happen. Picking an off-peak minute like `23 */2 * * *` (while keeping `workflow_dispatch` for instant manual runs) avoids the top-of-the-hour traffic jam.

> 💡 **Why poll `/api/search/index` instead of Contentful directly?** Because it guarantees I only ever syndicate posts that are _actually live_ on my site, and it means my syndication workflow needs **zero Contentful credentials** in GitHub Secrets.

## 🧱 The Stack (and Why I Ditched Direct Meta APIs)

Before landing on this setup, I tried the "obvious" engineer route: wiring directly into Meta's Developer Portal for Instagram and Threads. That turned into a swamp of Business Manager verification screens, Unified Login quirks, expiring 60-day OAuth tokens, and separate app reviews for every platform.

Switching to **Buffer's GraphQL API** collapsed all of that complexity into a single bearer token (`BUFFER_API_KEY`). Here is every layer of the final stack:

- **Source of truth — Next.js `/api/search/index`**: Already powers my site's client-side search, so [`scripts/social/lib/contentful.js`](https://github.com/reggiepangilinan/mywebsite/blob/main/scripts/social/lib/contentful.js) reads the live JSON feed directly with plain `fetch`.
- **Orchestrator — Node.js 22 on GitHub Actions**: [`scripts/social/syndicate.js`](https://github.com/reggiepangilinan/mywebsite/blob/main/scripts/social/syndicate.js) uses native `fetch` with zero extra SDKs. It supports `--dry-run`, `--slug=<slug>`, `--services=instagram,twitter`, and `--order=oldest` (handy for backfilling older posts so the newest post lands on top of an Instagram grid).
- **Social router — Buffer GraphQL API + Upload Service**: [`scripts/social/lib/buffer.js`](https://github.com/reggiepangilinan/mywebsite/blob/main/scripts/social/lib/buffer.js) queries my organizations and connected channels at `https://api.buffer.com`, uploads hero images via `https://uploads.buffer.com/uploads/url`, polls until the asset is `ready`, and calls `createPost`. Connecting a new channel in Buffer's dashboard means my workflow starts publishing to it automatically with zero code changes.
- **Platform-aware captions — [`scripts/social/lib/captions.js`](https://github.com/reggiepangilinan/mywebsite/blob/main/scripts/social/lib/captions.js)**: Formats concise link-and-hashtag posts for X, richer storytelling captions with hashtags for Instagram (where links live in bio), and clean conversational copy for Threads.
- **Image framing — Contentful Images API + `1:1` square posters**: Older landscape `16:9` hero images get framed on the fly into a `1080×1080` dark-matte square (`?fm=jpg&q=90&w=1080&h=1080&fit=pad&bg=rgb:0a0a0a`) so Instagram never crops the headline, while X receives the full landscape poster. Moving forward, I also standardized all new hero posters to `1200×1200` (`1:1`) with the title locked in the center safe zone so they look native everywhere.
- **State store — Git JSON ledger**: [`scripts/social/lib/ledger.js`](https://github.com/reggiepangilinan/mywebsite/blob/main/scripts/social/lib/ledger.js) tracks every `(slug, service)` pair right in [`data/social-syndication.json`](https://github.com/reggiepangilinan/mywebsite/blob/main/data/social-syndication.json). No Postgres, no Redis, no billing alerts.

## 💸 The Cost: $0/Month

Every single piece of this pipeline runs on permanent free tiers — not 14-day trials:

- **Buffer Free Plan**: **$0/month forever** — includes up to **3 connected channels**, 10 scheduled posts per channel at a time (which refill immediately when using `shareNow`), and API access with up to **5 API keys**.
- **GitHub Actions**: **$0/month** — standard GitHub-hosted Linux runners are free and unmetered on public repositories.
- **Hosting & CMS (Netlify + Contentful)**: **$0/month** — the syndication job only reads my public `/api/search/index` route and serves image transformations when a new post publishes.
- **Database / Queue**: **$0/month** — replaced entirely by a flat JSON file committed to Git.

## 🛫 The Runway: How Far Can You Go on the Free Tier?

"Free" only matters if you know where the ceiling is. I ran the exact math against the published limits so I know when — if ever — I would need to upgrade:

- **Buffer API request budget**: According to [Buffer's pricing page](https://buffer.com/pricing), the Free plan includes **1,000 API requests per channel per 30 days (up to 3,000 requests/month across 3 channels)**, with burst caps of 150 requests per 15 minutes and 600 per 24 hours.
- **My actual monthly usage**: My cron runs every 2 hours (`12 runs/day ≈ 360 runs/month`). When there are no new posts, the script makes just **2 GraphQL calls** (`getOrganizations` + `getChannels`) — that is **~720 requests/month** of idle polling. Publishing one new post across 3 channels adds roughly **6 to 8 requests** (image upload, readiness poll, and `createPost` per channel). Even if I published **20 posts a month**, total usage would be around **~880 requests/month** — under **30% of the 3,000/month free ceiling**.
- **Buffer queue slot limit (10 posts/channel)**: Because my workflow publishes immediately with `shareNow` instead of piling up a 30-day backlog in Buffer's queue, those 10 slots stay empty and refill right away.
- **GitHub Actions compute**: On a **public repository** like mine, standard Linux runners are free with no monthly minute cap. If you build this in a **private repository**, GitHub Free gives you **2,000 Linux minutes/month**. Each syndication run takes roughly 25–35 seconds (billed as 1 minute), so polling every 2 hours uses **~360 minutes/month** — about **18%** of a private repo's free allowance. (Switching the cron to every 6 hours drops that to ~120 minutes/month.)
- **Where the free tier actually ends**: The only realistic trigger to pay is **channel count**. Buffer Free caps you at **3 connected channels** (for example: X, Instagram, and Threads or LinkedIn). If you want a 4th channel, Buffer Essentials starts at **$5/channel/month** billed yearly (or $6/month billed monthly) — and note that upgrading prices _all_ connected channels, so 4 channels would be $20/month billed yearly.

For a solo developer blogging 2 to 8 times a month across up to 3 social networks, the free runway is essentially **indefinite**.

## 🤔 Why Would Anyone Want to Do This?

If you only publish once a quarter, posting manually takes five minutes and you do not need any of this. But once you start writing regularly, three real problems show up fast:

- **The "publish and forget" tax**: After spending hours researching, writing, and verifying a post, the last thing you want to do is context-switch into three different social apps, fight aspect ratios, and rewrite captions. Skipping distribution means great technical writing sits unread.
- **API maintenance fatigue**: Building and maintaining direct integrations with X, Instagram, Threads, and LinkedIn means juggling four developer portals, four OAuth refresh flows, and four breaking API changes a year. Putting Buffer in front as a thin abstraction layer lets me maintain **one** small GraphQL client instead of four fragile integrations.
- **No vendor lock-in on your writing**: In the IndieWeb world, this pattern is called **POSSE** — _Publish on your Own Site, Syndicate Elsewhere_. Your blog remains the canonical home you own and control; social platforms are just distribution pipes pointing back to it.

## 🎯 What Is the Real Value?

The biggest win is not saving ten minutes of copy-pasting — it is **consistency**.

Every time I publish a post now, my X feed and Instagram grid stay alive automatically with sharp, properly framed artwork, consistent hashtags, and a direct path back to my site. There is no friction between shipping an article and letting people know it exists.

On the engineering side, it is also a reminder that good automation does not have to be heavy. One GitHub Actions YAML file, a few hundred lines of plain Node.js, one API key, and a JSON file in Git replaced what could easily have been a paid SaaS subscription or an over-engineered cloud backend — and it quietly runs in the background every two hours for **$0/month**.

If you want to inspect or borrow any piece of it, the entire syndication pipeline is open in my repo starting at [`scripts/social/syndicate.js`](https://github.com/reggiepangilinan/mywebsite/blob/main/scripts/social/syndicate.js).

## 📚 References

- [Buffer Pricing — Free Plan Limits & API Allowances](https://buffer.com/pricing)
- [Buffer GraphQL API Developer Documentation](https://developers.buffer.com/)
- [Buffer API Quick Start Guide](https://developers.buffer.com/guides/getting-started.html)
- [GitHub Actions Billing & Usage Documentation](https://docs.github.com/en/actions/concepts/billing-and-usage)
- [GitHub Actions `schedule` Event Documentation](https://docs.github.com/en/actions/writing-workflows/choosing-when-your-workflow-runs/events-that-trigger-workflows#schedule)
- [Netlify Pricing](https://www.netlify.com/pricing/)
- [Source Code: `scripts/social/syndicate.js`](https://github.com/reggiepangilinan/mywebsite/blob/main/scripts/social/syndicate.js)
- [Source Code: `.github/workflows/social-syndicate.yml`](https://github.com/reggiepangilinan/mywebsite/blob/main/.github/workflows/social-syndicate.yml)
