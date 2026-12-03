---
title: 'Running a Full Next.js Blog on Free Tiers: A Contentful + Netlify Case Study'
subtitle: 'How this entire personal website—hosting, headless CMS, image CDN, CI/CD, and bespoke hero posters—runs for roughly $1/month by paying only for the domain.'
slug: 'running-a-nextjs-blog-on-free-tiers-contentful-netlify-case-study'
excerpt: 'A data-backed case study breaking down Contentful Free, Netlify Free, and GitHub Free quotas (at the time of this writing), with real math on how many visitors, blog posts, and images a personal site can serve before ever paying a cent for infrastructure.'
author: 'Reggie Pangilinan'
featuredImage: './images/hero.png'
publishDate: '2026-12-03'
tags:
  - 'Next.js'
  - 'Contentful'
  - 'Netlify'
  - 'GitHub Actions'
  - 'Architecture'
  - 'TypeScript'
---

When developers spin up a personal website or technical blog, it is surprisingly easy to end up paying $20 to $50 a month before your first 100 readers even arrive—a managed host here, a CMS seat there, an image optimizer, and a CI runner on top.

This website takes the opposite approach. Outside of the custom domain name (roughly **$10–$15/year**, or about **$1/month**), every single piece of infrastructure powering [reggiepangilinan.com](https://reggiepangilinan.com)—hosting, headless CMS, global image CDN, automated deployments, and draft syncing—runs on **$0/month free tiers**.

Here is a complete case study of what each free tier actually includes _(all quotas verified against official pricing pages at the time of this writing)_, how many visitors, blog posts, and images this exact setup can handle before maxing out, and the architecture choices that multiply what you get for free.

![Infographic chart summarizing free-tier capacity across Contentful Free, Netlify Free, and GitHub Free for a personal Next.js blog](./images/free-tier-infographic.png)

## 🧾 The Full Stack & What Each Free Tier Includes

At the time of this writing, the entire site runs on four services:

- **Custom Domain (`reggiepangilinan.com`) — ~$10–$15/year**: The **only** recurring invoice.
- **[Netlify Free](https://www.netlify.com/pricing/) — $0/month**: Hosts the Next.js 16 app with custom domain, automatic SSL, unlimited Deploy Previews, serverless functions, and global edge CDN. Accounts created from September 2025 onward use Netlify's [credit-based Free plan](https://docs.netlify.com/manage/accounts-and-billing/billing/billing-for-credit-based-plans/how-credits-work/) (**300 credits/month** hard cap), while older legacy Free accounts retain **100 GB bandwidth/month** and **300 build minutes/month**.
- **[Contentful Free](https://www.contentful.com/pricing/) — $0/month**: Powers the blog CMS and global media CDN with **1 Starter Space**, **10,000 records**, **25 content types**, **2 environments**, **2 locales**, **100,000 API calls/month**, and **50 GB/month CDN asset bandwidth**—all with hard caps so there are never surprise overage bills.
- **[GitHub Free](https://github.com/pricing) — $0/month**: Hosts the source repository and runs [GitHub Actions](https://docs.github.com/en/actions/concepts/billing-and-usage) for CI (`lint`, `type-check`, `guards`, `build`) and automated Git-to-Contentful syncing. On public repositories, standard Linux runners are **completely free and unlimited** (even private repos get 2,000 Linux minutes/month on Free).

> Every free tier in this stack uses **hard caps rather than metered overages**. You will never wake up to a surprise $400 cloud bill because a post went viral overnight.

## 📦 Contentful Free Math: How Many Blog Posts & Images Can You Store?

One detail that catches people off guard on [Contentful's pricing page](https://www.contentful.com/pricing/) is how **records** are counted: your **10,000-record** limit in a Free Starter Space is shared across **both content entries and uploaded media assets**.

Let's plug in the real numbers from this website:

- **Records per blog post**: Each article uses `1` blog post entry + `1` bespoke `1600×900` hero poster + `1` to `2` inline diagrams = **3 to 4 Contentful records per post**.
- **Total blog posts before maxing out**: `10,000 records ÷ 3 to 4 records/post` = **2,500 to 3,300 full blog posts**, holding roughly **5,000 to 7,500+ images**.
- **In human time**: Even if you publish **one full illustrated article every single week without missing a week**, it would take **48 to 63 years** to fill Contentful's free Starter Space.

What about **Contentful's 50 GB/month CDN asset bandwidth**?

- Our raw uploaded hero posters average ~650 KB as PNGs, and inline diagrams average ~70 KB.
- However, [`BlogPostImage.tsx`](https://github.com/reggiepangilinan/mywebsite/blob/main/src/app/blog/%5Bslug%5D/BlogPostImage.tsx) and [`BlogListImage.tsx`](https://github.com/reggiepangilinan/mywebsite/blob/main/src/components/BlogListImage/BlogListImage.tsx) request `?fm=webp&q=85` directly from Contentful's Images API, which transcodes and serves them on the fly at roughly **80–150 KB** for a hero poster and **30–50 KB** for a diagram (~200 KB total per uncached article view).
- **Monthly image view ceiling**: `50 GB ÷ 200 KB` ≈ **~250,000 uncached article image reads per month** (and repeat visitors hit browser cache for 0 bytes).

And what about **Contentful's 100,000 API calls/month**?

- Because individual blog posts use **24-hour Incremental Static Regeneration (ISR)** configured in [`src/config/isr.ts`](https://github.com/reggiepangilinan/mywebsite/blob/main/src/config/isr.ts) (`revalidate = 86400`), 1,000 people reading the same post in a day trigger **just 1 Contentful API call**, not 1,000.
- Even combining `/blog`, `/sitemap.xml`, `/llms.txt`, and `/rss.xml`, a busy personal site with 50,000 monthly visits uses less than **8%** of the 100,000-call monthly allowance.

## 🚦 Netlify Free Math: How Many Visitors Can It Serve?

At the time of this writing, [Netlify's credit-based Free plan](https://www.netlify.com/pricing/) gives you **300 credits/month** (hard cap):

- **Production deploy**: `15 credits` (Deploy Previews, branch deploys, failed deploys, and rollbacks cost **0 credits**).
- **Bandwidth**: `20 credits per GB`.
- **Web requests**: `2 credits per 10,000 requests`.

Here is how a realistic month looks for a personal blog when you architect it cleanly:

- Suppose you ship **4 code deploys/month** (`4 × 15 = 60 credits`).
- That leaves **240 credits/month** for live traffic—roughly **11.5 GB of HTML/JS/CSS bandwidth (`230 credits`) + 50,000 web requests (`10 credits`)**.
- Because heavy blog images are served from **Contentful's CDN** (`images.ctfassets.net`) instead of Netlify, each uncached visit only pulls ~150–250 KB of HTML, CSS, and JS from Netlify.
- **Monthly traffic ceiling**: `11.5 GB ÷ ~200–250 KB` ≈ **40,000 to 60,000+ monthly pageviews** on the 300-credit Free plan (and on legacy 100 GB Netlify Free accounts, easily **hundreds of thousands of pageviews/month**).

## 🧠 Five Architecture Choices That Multiply Free Tiers

Picking free tiers is only half the story. The reason this site punches far above its $0 hosting bill is how the architecture avoids every single free-tier bottleneck:

- **1. Split the bandwidth across three CDNs**: Netlify serves lightweight HTML, CSS, and JS; Contentful's CDN serves WebP-optimized hero posters and diagrams; and GitHub serves embedded code gists lazily. No single provider has to carry the full weight of a page load.
- **2. 24-hour ISR + on-demand webhooks**: Individual posts cache for 24 hours in [`src/app/blog/[slug]/page.tsx`](https://github.com/reggiepangilinan/mywebsite/blob/main/src/app/blog/%5Bslug%5D/page.tsx), while [`POST /api/revalidate`](https://github.com/reggiepangilinan/mywebsite/blob/main/src/app/api/revalidate/route.ts) flushes the cache instantly whenever a post is published in Contentful. Traffic spikes hit edge cache instead of burning CMS API quota.
- **3. Zero-deploy content publishing**: Publishing a new article in Contentful updates the live site via ISR and webhooks **without running a Netlify production build**. Publishing 20 new blog posts in a month costs **0 Netlify deploy credits**.
- **4. Pure static generation for `/` and `/about`**: Your highest-traffic landing pages are pre-rendered at build time with zero CMS calls and minimal serverless compute.
- **5. In-place asset deduplication**: When our Git-to-Contentful pipeline in [`scripts/create-contentful-draft.js`](https://github.com/reggiepangilinan/mywebsite/blob/main/scripts/create-contentful-draft.js) syncs an updated image, it replaces the existing Contentful Media asset in-place instead of creating orphaned duplicates—keeping your 10,000-record pool spotless.

## ⚠️ Honest Trade-Offs & When You'd Outgrow Free

Free plans are phenomenal for personal sites, portfolios, and indie developer blogs, but it pays to know the boundaries upfront (as of this writing):

- **Hard stops instead of overages**: If you hit 300 credits on Netlify Free, Netlify pauses the site until the next billing cycle. If you hit 50 GB CDN bandwidth on Contentful Free, Contentful blocks Delivery API traffic until the month resets.
- **Contentful's paid jump is steep**: Going from Contentful Free ($0) to Contentful Lite jumps to $300/month. For a personal blog, you would almost never need Lite—and if you ever outgrew Contentful Free, your Markdown source of truth is already sitting right in Git (`published/<slug>/index.md`), making a migration to Git-backed MDX or another CMS trivial.
- **Batch your code deploys**: On Netlify's 300-credit plan, merging 15 tiny PRs in a single month burns 225 credits on deploys alone. Testing changes on free Deploy Previews (0 credits!) and batching non-urgent tweaks leaves almost all 300 credits for real readers.

## 🎯 Bottom Line

You do not need a $50/month cloud bill to run a fast, modern, professionally engineered personal website. With a **~$12/year domain** and a thoughtful architecture across **Netlify Free**, **Contentful Free**, and **GitHub Free**, a solo developer can comfortably serve **tens of thousands of monthly readers** and store **thousands of illustrated blog posts**—spending almost nothing while keeping the exact same production workflow used by enterprise engineering teams.
