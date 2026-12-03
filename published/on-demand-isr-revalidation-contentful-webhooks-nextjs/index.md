---
title: 'Instant Cache Updates Without Full Rebuilds: On-Demand ISR with Contentful Webhooks in Next.js 16'
subtitle: 'How a single /api/revalidate endpoint keeps 24-hour cached blog posts, the blog index, and sitemaps fresh the second you click Publish.'
slug: 'on-demand-isr-revalidation-contentful-webhooks-nextjs'
excerpt: 'Wiring Contentful webhooks to Next.js 16 on-demand ISR on Netlify: slug sanitization, secret-safe logging, cascading revalidatePath() calls, and a 24-hour safety net.'
author: 'Reggie Pangilinan'
featuredImage: './images/hero.png'
publishDate: '2026-12-02'
tags:
  - 'Next.js'
  - 'ISR'
  - 'Contentful'
  - 'Netlify'
  - 'Webhooks'
---

Long ISR cache windows are awesome for speed and staying well inside free-tier limits—until you spot a typo five seconds after publishing a post. 😅

On `reggiepangilinan.com`, individual blog posts cache for **24 hours** (`revalidate = 86400`). Waiting a full day (or triggering a full Netlify site rebuild) for a one-word fix wasn't going to cut it.

The sweet spot is pairing a **24-hour ISR fallback** with **on-demand webhook revalidation** so Contentful tells Next.js the exact paths to refresh the moment an entry changes.

---

## ⚡ 1. How the Webhook Flow Works

Instead of polling Contentful every few minutes, the update is event-driven:

- You click **Publish** (or **Unpublish**) on a `blogPost` entry in Contentful Studio.
- Contentful fires a `POST` webhook to [`/api/revalidate`](https://github.com/reggiepangilinan/mywebsite/blob/main/src/app/api/revalidate/route.ts) with the shared `REVALIDATION_SECRET`, `contentType`, and `slug`.
- The route handler validates the secret and sanitizes the slug, then calls Next.js's `revalidatePath()` across every affected route.
- Netlify serves fresh HTML on the very next request—no full build required.

![On-Demand ISR Revalidation — Next.js 16](./images/on-demand-isr-webhook-flow.png)

---

## 🔒 2. Validating Secrets & Sanitizing Logs

Webhook endpoints are publicly reachable URLs, so keeping [`src/app/api/revalidate/route.ts`](https://github.com/reggiepangilinan/mywebsite/blob/main/src/app/api/revalidate/route.ts) clean and defensive matters:

- **Secret verification**: Every request must include a `secret` matching `process.env.REVALIDATION_SECRET`. If the env var is missing, it returns `500`; if the secret doesn't match, it returns `401`.
- **Never log secrets**: When logging incoming webhook payloads for debugging, the handler strips the raw `secret` and only logs `hasSecret: Boolean(secret)`. That way, Netlify function logs stay useful without ever leaking credentials.
- **Strict slug validation**: Incoming slugs are trimmed of leading/trailing slashes and checked against `/^[a-zA-Z0-9\-_]+$/`. If a malformed or missing slug arrives, it safely falls back to revalidating `/blog` at the layout level instead of failing silently.

---

## 🌊 3. Cascading Invalidation (More Than Just One URL)

A common mistake with on-demand ISR is only calling `revalidatePath('/blog/' + slug)` and forgetting every other route that references that post.

When a `blogPost` webhook arrives, [`src/app/api/revalidate/route.ts`](https://github.com/reggiepangilinan/mywebsite/blob/main/src/app/api/revalidate/route.ts) cascades invalidation across:

- **The post itself**: `revalidatePath('/blog/' + cleanSlug)` and `revalidatePath('/blog/' + cleanSlug, 'page')`
- **The blog index**: `revalidatePath('/blog')` and `revalidatePath('/blog', 'layout')`
- **SEO & crawl routes**: [`/sitemap.xml`](https://github.com/reggiepangilinan/mywebsite/blob/main/src/app/sitemap.xml/route.ts), [`/sitemap-isr.xml`](https://github.com/reggiepangilinan/mywebsite/blob/main/src/app/sitemap-isr.xml/route.ts), and [`/robots.txt`](https://github.com/reggiepangilinan/mywebsite/blob/main/src/app/robots.txt/route.ts)

It also supports manual `type: 'path'` and `type: 'tag'` (`revalidateTag(tag, 'max')`) payloads if I ever want to clear a specific route or cache tag by hand.

---

## 🕒 4. Keeping the 24-Hour Fallback in Sync

Even if a webhook ever drops or fails during a transient outage, [`src/app/blog/[slug]/page.tsx`](https://github.com/reggiepangilinan/mywebsite/blob/main/src/app/blog/%5Bslug%5D/page.tsx) still has `export const revalidate = 86400` and `export const dynamicParams = true` as a safety net.

Because Next.js requires `revalidate` to be a static literal in page files, I keep the expected timing documented in [`src/config/isr.ts`](https://github.com/reggiepangilinan/mywebsite/blob/main/src/config/isr.ts) and call `ISR_CONFIG.validatePageRevalidate('blog-post', revalidate)` so any drift shows up immediately.

---

## ✨ Wrapping Up

Combining 24-hour ISR with a tiny, defensive webhook handler gives you static-site speed, minimal CMS API calls, and near-instant edits—all without waiting on full CI/CD rebuilds every time you fix a sentence.

You can check out the complete implementation in [`src/app/api/revalidate/route.ts`](https://github.com/reggiepangilinan/mywebsite/blob/main/src/app/api/revalidate/route.ts) on GitHub.
