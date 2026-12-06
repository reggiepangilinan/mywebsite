---
title: 'How I Automated My Entire Blog Workflow (From Phone Grilling to Contentful Preview for $0)'
subtitle: 'A plain-English deep dive into how I wired GitHub Actions, GitHub Issues, Google Gemini, headless Chrome, and Contentful into a twice-weekly, phone-friendly blogging loop—while keeping my own voice in every post.'
slug: 'automating-my-blog-workflow-github-actions-gemini'
excerpt: 'Want to blog consistently to learn new tech without spending every evening staring at a blank editor? Here is how I built a $0 automated blogging loop using GitHub Actions, Gemini, Gmail replies, fact-checking, Contentful Studio draft previews, and alternating Swiss hero posters.'
author: 'Reggie Pangilinan'
featuredImage: './images/hero.png'
publishDate: '2026-12-06'
tags:
  - 'AI'
  - 'GitHub Actions'
  - 'Next.js'
  - 'Contentful'
  - 'Web Development'
  - 'Security'
  - 'Architecture'
---

I started writing on [reggiepangilinan.com](https://reggiepangilinan.com) for a simple reason: teaching what I am learning is the fastest way to actually understand it. My daily drivers are **.NET, Azure, React, and Node.js**, and with AI and web engineering moving so fast right now, I wanted a sustainable habit—roughly **two posts a week**—that forces me to stay sharp on the latest trends.

The problem was never ideas. The problem was friction. By the time I read the news, decide on a topic, open a code editor, design a cover image, fact-check my claims, and wire up my CMS, a week has already disappeared.

At the same time, I still wanted every post with my name on it to reflect my own thoughts, experience, and real-world engineering takeaways—not just an automated summary of the news.

So I built a middle path: an **automated blog autopilot** that pitches me trending topics twice a week, **grills me for my real opinions right from Gmail on my phone**, fact-checks every claim against live URLs, generates a bespoke Swiss-style hero poster, runs all my repository checks, and hands me a direct **Contentful Studio draft link** right inside a GitHub Pull Request—all for **\$0/month**.

Before I show how all the moving parts fit together, I want to explain the basic building blocks in plain English so anyone can follow along.

## 💡 The Building Blocks (In Plain English First)

If you strip away the buzzwords, this entire automation relies on six everyday web concepts:

- **1. A Cron Schedule (A Cloud Alarm Clock):** A "cron job" is just a timer that runs a script automatically on a fixed schedule. Mine rings twice a week—**Wednesday and Saturday at 8:00 AM**—using [GitHub Actions](https://docs.github.com/en/actions/writing-workflows/choosing-when-your-workflow-runs/events-that-trigger-workflows) (GitHub's built-in automation runner, which is free for public repositories).
- **2. RSS Feeds & Public APIs (Automated Newsstands):** Instead of manually scrolling five websites every morning, my script reads public feeds from **Hacker News**, **TL;DR** (`tech`, `ai`, and `webdev` RSS feeds), and **Dev.to** from the last 3–4 days. It skips anything I have already written about by checking my `drafts/` and `published/` folders.
- **3. GitHub Issues as a Mobile Inbox (Reply From Gmail!):** I wanted to reply from my phone without building a custom mobile app or paying for a server. GitHub has a super underrated superpower: whenever a GitHub Issue is assigned to you, GitHub emails you in **Gmail**—and **replying directly to that email from the Gmail app on your phone automatically posts your reply as a comment on the Issue**. Voice-to-text brain dumps work great here.
- **4. Event-Driven Triggers (Instant Replies, Zero Polling):** Instead of checking for my reply once an hour, GitHub Actions listens to the `issue_comment` event. The moment I hit Send on my phone, GitHub wakes up the workflow in roughly **15 seconds**.
- **5. Headless Chrome (A Browser Without a Window):** To create crisp `1600×900` hero posters without paying for an image API, my script builds a tiny HTML + SVG webpage, injects a real scannable QR code, and opens it in **headless Chrome** (normal Google Chrome running invisibly in the terminal) to snap a pixel-perfect PNG screenshot.
- **6. Secret-Safe Contentful Draft Previews:** My site is a **public** GitHub repository, so I never expose my preview secret in a PR comment. Instead, GitHub Actions syncs each PR draft directly to **Contentful Studio** as an unpublished entry and posts a direct link—one click on **Open preview** inside Contentful launches [Next.js Draft Mode](https://nextjs.org/docs/app/guides/draft-mode) with the preview secret safely locked inside Contentful.

> **The core idea:** AI handles the busywork (news gathering, formatting, fact-check auditing, poster rendering, and Git plumbing), while I stay 100% in charge of the opinions, editorial direction, and the final Publish button.

## 🔄 The End-to-End Loop: From Phone to Published

Here is how a post actually travels from a morning coffee thought on my phone to a live article on my website:

![Six-step automated blog workflow from Wed and Sat cron pitch to Gmail grilling, fact-checking, Contentful Studio preview, and publish](./images/end-to-end-loop.jpg)

### Step 1: Twice-Weekly Topic Pitch (or Ad-Hoc Anytime)

Every Wednesday and Saturday at 8:00 AM, [`.github/workflows/blog-autopilot-pitch.yml`](https://github.com/reggiepangilinan/mywebsite/blob/main/.github/workflows/blog-autopilot-pitch.yml) runs [`scripts/blog-autopilot.js`](https://github.com/reggiepangilinan/mywebsite/blob/main/scripts/blog-autopilot.js) in `pitch` mode.

It collects roughly 25–35 fresh stories from the last 3–4 days, deduplicates them against my existing posts, and asks Google Gemini to rank the **top 3 most discussable topics** with a 2-sentence summary, why developers care, a suggested fullstack angle, and 3 starter questions for #1. Then it opens a GitHub Issue labeled `blog-pitch` and assigns it to me.

What if an idea hits me on a Tuesday afternoon? I don't have to wait for the schedule—I just open a new GitHub Issue titled `[Blog Idea] <topic or URL>` from GitHub Mobile, and it plugs straight into the exact same pipeline.

### Step 2: Mobile Grilling (Turning News Into My Actual Voice)

When the GitHub notification hits Gmail on my phone, I hit Reply with `1`, `2`, or `3` (plus any quick gut reaction).

Within ~15 seconds, [`.github/workflows/blog-autopilot-respond.yml`](https://github.com/reggiepangilinan/mywebsite/blob/main/.github/workflows/blog-autopilot-respond.yml) wakes up, reads the thread, moves the label to `blog-grilling`, and replies with **4 sharp, opinionated questions**:

- A hype-vs-reality BS detector
- Production trade-offs across modern backends (.NET, Azure, React, Node.js, and fullstack stacks)
- What I want to test or learn hands-on
- A contrarian or overlooked angle

I reply right from Gmail with my raw thoughts (or reply `skip` to pass, or include `write it` if I want to skip extra grilling).

### Step 3: Drafting, Fact-Checking & Alternating Hero Posters

Once I answer the grilling questions, [`scripts/blog-autopilot.js`](https://github.com/reggiepangilinan/mywebsite/blob/main/scripts/blog-autopilot.js) runs four steps automatically:

1. **First-Person Draft**: Turns my raw interview answers into a structured Markdown post in `drafts/<slug>/index.md`, written strictly in first person (`I` / `my`) with plain-English explanations and zero Markdown tables (for Contentful RichText compatibility).
2. **Mandatory Second-Pass Fact-Check & Live URL Verification**: Collects every cited URL, live-checks each one over HTTP (`2xx`/`3xx`), runs a dedicated second Gemini pass auditing technical and security accuracy, strips any broken links or unsupported claims, and appends a verified-only `## 📚 References` section.
3. **Zero-Miss Alternating Hero Poster**: Deliberately alternates across posts between **AI image generation** and **code-generated HTML/SVG + `qrcode` + headless Chrome** (`1600×900`). If the AI image API is ever rate-limited or unavailable on a free-tier key, it **immediately falls back** to the HTML/SVG + Chrome generator so no post ever ships without `images/hero.png`.
4. **Full CI Verification & Social Distribution Kit**: Runs `npm run lint`, `npm run type-check`, `npm run guards`, and `npm run build`, opens a Pull Request on branch `blog/<slug>`, and attaches ready-to-paste copy for **X**, **LinkedIn**, and **Reddit** (keeping Reddit manual so I never trip self-promotion spam filters).

### Step 4: Contentful Studio Preview & Mobile `revise:` Loops

Opening a PR isn't the end of editing—usually a first draft still needs tightening. So whenever **any** PR touches `drafts/**`, [`.github/workflows/blog-pr-preview.yml`](https://github.com/reggiepangilinan/mywebsite/blob/main/.github/workflows/blog-pr-preview.yml) automatically syncs the post and images to **Contentful as an unpublished draft** (reusing [`scripts/create-contentful-draft.js`](https://github.com/reggiepangilinan/mywebsite/blob/main/scripts/create-contentful-draft.js)) and posts an in-place **👀 Draft & Preview** comment right on the PR linking directly to:

- **Contentful Studio** (click **Open preview** inside Contentful to view the live Next.js draft via [`src/app/api/draft/route.ts`](https://github.com/reggiepangilinan/mywebsite/blob/main/src/app/api/draft/route.ts))
- **Rendered Markdown on GitHub** (`drafts/<slug>/index.md`)
- **The `1600×900` Hero Poster** (`drafts/<slug>/images/hero.png`)

If I spot anything I want to tweak—too much jargon, a missing angle, or a sharper takeaway—I just reply on the PR with:

```text
revise: ease readers into the concepts and drop unnecessary acronyms
```

GitHub Actions checks out the `blog/<slug>` branch, applies my edits, re-runs the fact-checker and all build checks, pushes a new commit to the same PR, and re-syncs the unpublished Contentful draft automatically.

## 🔀 Multiple Ways In, One Consistent Result

One design decision I am really happy with is that I am not locked into a single way of starting a post. I keep the exact same editorial rules, plain-English voice, fact-checking bar, and Swiss hero poster standards synced across **both**:

- **The GitHub Actions workflow** — hands-free twice-weekly pitches and ad-hoc `[Blog Idea]` issues driven from Gmail or GitHub Mobile.
- **A reusable AI agent skill (`blog-autopilot`) + [`AGENTS.md`](https://github.com/reggiepangilinan/mywebsite/blob/main/AGENTS.md)** — for interactive desktop sessions whenever I want to brainstorm live, generate custom diagrams, or polish a deep-dive post directly in my editor.

Because both paths follow the same guidelines and land as a Pull Request touching `drafts/**`, they flow through the exact same CI checks, automatic Contentful draft sync, and PR preview comment—giving me consistent results no matter how I start a post.

## 🛡️ 5 Guardrails That Keep an Automated Blog Honest

Building automation on a **public** repository with AI in the loop forces you to think defensively from day one. Here are the five guardrails I wired in:

![Five guardrails for an honest automated blog covering owner lock, mandatory fact-check, secret-safe Contentful Studio previews, zero-miss hero posters, and human publish gate](./images/safety-and-integrity-guardrails.jpg)

- **1. Owner-Only Actor Lock:** Every comment and issue trigger in [`blog-autopilot-respond.yml`](https://github.com/reggiepangilinan/mywebsite/blob/main/.github/workflows/blog-autopilot-respond.yml) checks `github.actor == github.repository_owner`. Random visitors or bots commenting on a public issue cannot burn my API quota or open PRs.
- **2. Strict Fact-Checking & Omission Rule:** If a factual claim cannot be backed by a valid, reachable reference, the pipeline omits it rather than guessing. Every cited URL is live-checked before the PR opens.
- **3. Secret-Safe Draft Previews:** Public PRs never expose `CONTENTFUL_PREVIEW_SECRET`. Every PR links straight to the unpublished entry in Contentful Studio, where previewing stays safely behind my Contentful login.
- **4. Zero-Miss Hero Posters (No External Image Links):** Contentful only embeds local `./images/...` assets, so the script strips any external `https://...` image links automatically and guarantees a local `1600×900` `images/hero.png` via the Chrome fallback.
- **5. Human Merge & Publish Gate:** Nothing ever auto-merges to `main` and nothing ever auto-publishes in Contentful. Every post still passes my own eyes before going live.

## 🐛 Real Bugs I Hit While Building This (And How I Fixed Them)

None of this worked perfectly on the first run. Shipping a real test post immediately uncovered four practical bugs that made the final workflow much stronger:

- **Retired Gemini Model IDs (`HTTP 404`):** My very first live run failed because older `gemini-2.5-*` model names were already retired on the [Gemini API](https://ai.google.dev/gemini-api/docs/models). Instead of hardcoding a single model name again, I added **live `/v1beta/models` auto-discovery** in [`scripts/blog-autopilot.js`](https://github.com/reggiepangilinan/mywebsite/blob/main/scripts/blog-autopilot.js)—if a configured model ever returns `404` or `429`, the script queries the live model list and falls back automatically.
- **Free-Tier Image API Limits (`HTTP 429`):** Google AI Studio's free tier gives generous text quota (~6 calls/week is barely a blip), but image generation models return `429` without billing attached. Building the **HTML/SVG + `qrcode` + headless Chrome fallback** turned a paid dependency into a \$0, razor-sharp vector poster generator.
- **Stale Scripts on Older PR Branches:** When I tested `revise:` on my first draft PR, the job failed because checking out the PR branch loaded an _older_ copy of `scripts/blog-autopilot.js` from before `revise` existed! Fixing the workflow to always run `origin/main`'s latest script solved that permanently.
- **Tightening Technical Fact-Checking:** Reviewing an early automated draft reminded me how easily an AI can gloss over subtle technical nuances—which is what led me to make the **second-pass fact-check + live reference verification** mandatory on every single post.

## 💰 What Does All of This Cost?

**\$0/month:**

- **GitHub Actions:** Free for public repositories (and a tiny fraction of the free tier even on private repos).
- **Google AI Studio (`GEMINI_API_KEY`):** Created in its own dedicated Google Cloud project so its free-tier quota is 100% isolated from my live website's `⌘K` search quota. At 2 posts/week, the workflow makes roughly 6–10 API calls per week.
- **Headless Chrome + `qrcode`:** Preinstalled on GitHub Actions `ubuntu-latest` runners, zero external rendering service required.
- **Contentful + Netlify:** Runs cleanly inside the same free tiers powering the rest of this site.

If you want to inspect the full setup guide or adapt this pattern for your own blog, everything is open in the repository under [`docs/guides/AUTOMATED_BLOG_WORKFLOW.md`](https://github.com/reggiepangilinan/mywebsite/blob/main/docs/guides/AUTOMATED_BLOG_WORKFLOW.md) and [`scripts/blog-autopilot.js`](https://github.com/reggiepangilinan/mywebsite/blob/main/scripts/blog-autopilot.js). Automation shouldn't replace your voice—it should clear away the busywork so your voice actually makes it to the page.

## 📚 References

- [GitHub Actions: Events that trigger workflows (`schedule` and `issue_comment`)](https://docs.github.com/en/actions/writing-workflows/choosing-when-your-workflow-runs/events-that-trigger-workflows)
- [Next.js App Router Guide: Draft Mode](https://nextjs.org/docs/app/guides/draft-mode)
- [Google Gemini API: Models Documentation](https://ai.google.dev/gemini-api/docs/models)
- [Repository Workflow Guide (`docs/guides/AUTOMATED_BLOG_WORKFLOW.md`)](https://github.com/reggiepangilinan/mywebsite/blob/main/docs/guides/AUTOMATED_BLOG_WORKFLOW.md)
- [Blog Autopilot Script (`scripts/blog-autopilot.js`)](https://github.com/reggiepangilinan/mywebsite/blob/main/scripts/blog-autopilot.js)
