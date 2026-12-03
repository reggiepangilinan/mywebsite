---
title: 'Four Silent Sitemap & SEO Bugs I Found Auditing My Next.js 16 Blog'
subtitle: 'Why /sitemap.xml was secretly frozen at build time, the hidden 10-post cap, stale lastmod dates, and missing paginated canonicals—and how I fixed all four.'
slug: 'auditing-and-fixing-nextjs-sitemap-seo-bugs'
excerpt: 'An SEO audit of reggiepangilinan.com uncovered four real bugs in /sitemap.xml, Contentful pagination limits, lastmod timestamps, and /blog/page/[page] canonicals.'
author: 'Reggie Pangilinan'
publishDate: '2026-12-02'
tags:
  - 'Next.js'
  - 'SEO'
  - 'Contentful'
  - 'Netlify'
  - 'TypeScript'
---

Sitemaps are one of those features you set up once, see returning `200 OK` XML, and assume will just work forever. 🔍

When I started publishing more posts on `reggiepangilinan.com`, I did a full audit of [`robots.txt`](https://github.com/reggiepangilinan/mywebsite/blob/main/src/app/robots.txt/route.ts), [`sitemap.xml`](https://github.com/reggiepangilinan/mywebsite/blob/main/src/app/sitemap.xml/route.ts), [`sitemap-isr.xml`](https://github.com/reggiepangilinan/mywebsite/blob/main/src/app/sitemap-isr.xml/route.ts), and my paginated blog routes to verify whether Google would discover every new post automatically—without me ever touching Google Search Console again.

Good thing I checked: the audit caught **four silent bugs** that were quietly undermining indexing.

![4 Sitemap & SEO Fixes — reggiepangilinan.com](./images/nextjs-sitemap-seo-audit.png)

---

## 🧊 1. `/sitemap.xml` Was Statically Frozen at Build Time

This was the biggest surprise—and you could actually see it hiding in plain sight in the `next build` route table!

In Next.js App Router, a `GET` Route Handler with **no** `export const revalidate` and **no** `export const dynamic` is statically prerendered once at build time and never revalidated on its own.

My [`src/app/sitemap-isr.xml/route.ts`](https://github.com/reggiepangilinan/mywebsite/blob/main/src/app/sitemap-isr.xml/route.ts) had `export const revalidate = 21600`, **but** [`src/app/robots.txt/route.ts`](https://github.com/reggiepangilinan/mywebsite/blob/main/src/app/robots.txt/route.ts) pointed Google to `/sitemap.xml`—and [`src/app/sitemap.xml/route.ts`](https://github.com/reggiepangilinan/mywebsite/blob/main/src/app/sitemap.xml/route.ts) had **no `revalidate` export at all**!

That meant every time I published a new post in Contentful, it wouldn't show up in `/sitemap.xml` until the next full Netlify deploy.

### The Fix

Adding `export const revalidate = 21600` (6 hours) to [`src/app/sitemap.xml/route.ts`](https://github.com/reggiepangilinan/mywebsite/blob/main/src/app/sitemap.xml/route.ts) turned it into a true ISR route (`○ /sitemap.xml  6h  1y` in `next build`). Now it refreshes automatically every 6 hours **and** immediately whenever my Contentful webhook calls `revalidatePath('/sitemap.xml')` in [`src/app/api/revalidate/route.ts`](https://github.com/reggiepangilinan/mywebsite/blob/main/src/app/api/revalidate/route.ts).

---

## 💣 2. The Hidden 10-Post Cap

Both [`src/app/sitemap.xml/route.ts`](https://github.com/reggiepangilinan/mywebsite/blob/main/src/app/sitemap.xml/route.ts) and [`src/app/sitemap-isr.xml/route.ts`](https://github.com/reggiepangilinan/mywebsite/blob/main/src/app/sitemap-isr.xml/route.ts) were fetching posts like this:

- `const { items: blogPosts } = await getBlogPosts()`

Easy to overlook—except `getBlogPosts(limit = 10, skip = 0)` in [`src/lib/contentful.ts`](https://github.com/reggiepangilinan/mywebsite/blob/main/src/lib/contentful.ts) defaults to **`limit = 10`**!

Everything looked fine while I had fewer than 10 posts. The exact day I published post #11, my oldest articles would have quietly vanished from both sitemaps. 😅

### The Fix

Passing `getBlogPosts(1000, 0)` (Contentful's max single-page limit) in both sitemap routes ensures every published article stays listed as the blog grows.

---

## 🕒 3. Stale `<lastmod>` Timestamps & XML Escaping

Previously, every blog post's `<lastmod>` tag only read `fields.publishDate`. If I went back a week later to fix broken links, add a diagram, or update a section, the `<lastmod>` date in `/sitemap.xml` never moved—so search crawlers had no signal to re-crawl the updated article.

### The Fix

I added a small `getPostLastMod()` helper in [`src/app/sitemap.xml/route.ts`](https://github.com/reggiepangilinan/mywebsite/blob/main/src/app/sitemap.xml/route.ts) and [`src/app/sitemap-isr.xml/route.ts`](https://github.com/reggiepangilinan/mywebsite/blob/main/src/app/sitemap-isr.xml/route.ts) that:

- Compares `fields.publishDate` against Contentful's `post.sys.updatedAt` and outputs the **later** date.
- Uses the newest `lastmod` across all posts for the `/blog` index entry too.
- Runs every `<loc>` URL through `escapeXml()` (`&`, `<`, `>`, `"`, `'`) so the XML never breaks on unexpected characters.

---

## 🔗 4. Missing Canonical URLs on Paginated Pages

My homepage, `/about`, `/blog`, and `/blog/[slug]` all had clean canonical URLs via [`src/lib/seo.ts`](https://github.com/reggiepangilinan/mywebsite/blob/main/src/lib/seo.ts), but [`src/app/blog/page/[page]/page.tsx`](https://github.com/reggiepangilinan/mywebsite/blob/main/src/app/blog/page/%5Bpage%5D/page.tsx) built its own `generateMetadata()` and omitted `alternates.canonical`.

### The Fix

Added `alternates: { canonical: joinUrl(SITE_CONFIG.url, '/blog/page/' + pageNumber) }` right alongside its existing `robots: pageNumber > 3 ? 'noindex, follow' : 'index, follow'` rule so every paginated page declares its exact canonical URL cleanly.

---

## ✅ 5. Submit Once, Stay Synced Automatically

One common question with dynamic blogs is whether you need to manually resubmit your sitemap to Google Search Console every time you publish a new post.

**No!** Once `https://reggiepangilinan.com/sitemap.xml` is submitted once in Search Console:

- [`robots.txt`](https://github.com/reggiepangilinan/mywebsite/blob/main/src/app/robots.txt/route.ts) advertises `/sitemap.xml` and blocks internal routes.
- Publishing in Contentful triggers [`POST /api/revalidate`](https://github.com/reggiepangilinan/mywebsite/blob/main/src/app/api/revalidate/route.ts), which immediately refreshes `/sitemap.xml` (backed up by 6-hour ISR).
- Draft Preview pages automatically output `noindex, nofollow` so unpublished drafts never leak into search results.

---

## ✨ Wrapping Up

Checking your `next build` route table and reading your sitemap generator line-by-line takes five minutes and can save months of invisible indexing issues. If you're running a Next.js App Router blog with a headless CMS, double-check that your `/sitemap.xml` route actually has a `revalidate` interval and isn't silently capped by a default pagination limit!

You can inspect all three updated files in [`sitemap.xml/route.ts`](https://github.com/reggiepangilinan/mywebsite/blob/main/src/app/sitemap.xml/route.ts), [`sitemap-isr.xml/route.ts`](https://github.com/reggiepangilinan/mywebsite/blob/main/src/app/sitemap-isr.xml/route.ts), and [`blog/page/[page]/page.tsx`](https://github.com/reggiepangilinan/mywebsite/blob/main/src/app/blog/page/%5Bpage%5D/page.tsx) on GitHub.
