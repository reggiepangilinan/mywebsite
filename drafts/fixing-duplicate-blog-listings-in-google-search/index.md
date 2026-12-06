---
title: 'Why My Blog Showed Up 5 Times in Google Search (and How I Fixed It)'
subtitle: 'Tracking down duplicate blog listings in Google, explaining canonical tags and noindex in plain English, and knowing how long it takes for search results to clean up.'
slug: 'fixing-duplicate-blog-listings-in-google-search'
excerpt: 'A quick site: search on my own domain revealed five identical copies of my blog listing in Google. Here is what caused it, why it hurts SEO, how I fixed it in Next.js, and how long it takes to verify.'
author: 'Reggie Pangilinan'
featuredImage: './images/hero.png'
publishDate: '2026-12-06'
tags:
  - 'Next.js'
  - 'SEO'
  - 'TypeScript'
  - 'Web Development'
---

I typed `site:reggiepangilinan.com` into Google on my phone expecting to see my homepage, my About page, and a clean list of my recent articles.

Instead, I saw **Blog - Reggie Pangilinan** repeated five times in a row. Same title. Same description. Even the breadcrumb URL underneath every single one just said `https://reggiepangilinan.com`.

At first glance it looked like a weird Google glitch. Once I dug into my own HTML metadata, though, I realized it was a real bug in my own code—and one that is surprisingly easy to trigger on almost any modern web framework.

---

## 🔍 How to Spot This on Your Own Site

You do not need an expensive SEO tool to catch duplicate indexing bugs. Two free checks will surface them in under two minutes:

- **Run a `site:` search in Google**: Type `site:yourdomain.com` (or `site:yourdomain.com/blog`) into Google. If you see the exact same listing title and description stacked over and over, search engines are indexing multiple URLs that all serve the same page shell.
- **Check Google Search Console**: Open the **Pages** report (under **Indexing**) and look at both your indexed URLs and excluded URLs. Pay close attention to query-string URLs like `?tag=...`, `?sort=...`, or `?page=...`, and inspect any listing page with the **URL Inspection** tool to see what Google chose as its **Google-selected canonical**.
- **Inspect your live HTML `<head>`**: View source (or run `curl -s https://yourdomain.com/blog | grep -iE 'canonical|robots'`) to confirm your page is actually emitting the `<link rel="canonical">` and `<meta name="robots">` tags you think it is.

---

## 🧩 Cause and Effect: Why It Happened

Three small decisions combined to create the duplicate listings on my site:

- **Crawlable filter links**: Every blog post card and article footer renders real links to tag-filtered views like `/blog?tag=Next.js`, `/blog?tag=TypeScript`, and `/blog?tag=Contentful`. That is great for readers clicking around, but it also gives Googlebot a fresh list of query-string URLs to crawl.
- **Inherited root canonical URL**: In Next.js App Router, metadata defined in a parent layout merges downward into child routes unless a child overrides it. My root layout declared `alternates.canonical` as my homepage (`https://reggiepangilinan.com`), while my `/blog` layout and `/blog` page did not set their own canonical URL. As a result, `/blog` and every `/blog?tag=...` URL inherited the homepage canonical and shared the exact same `Blog — Reggie Pangilinan` title and description.
- **Indexed pagination pages**: My paginated blog routes (`/blog/page/2`, `/blog/page/3`) were also set to `index, follow`, adding even more near-duplicate listing pages to the index.

### Does this actually hurt SEO?

Yes, in three practical ways:

- **Split ranking signals**: When `/blog` points its canonical tag at `/`—and multiple `/blog?tag=...` URLs get indexed separately—Google has to guess which URL represents what, diluting signals between your homepage and your blog index.
- **Index clutter**: Duplicate listing pages push your actual, high-value articles further down when someone searches your brand or domain.
- **Wasted crawl time**: Googlebot spends time recrawling filtered permutations of the same list instead of discovering and refreshing your real posts.

---

## 📖 Plain-English Primer: Canonical Tags & `noindex`

You do not need to memorize SEO jargon to understand the fix. Only two HTML `<head>` tags matter here:

- **Canonical tag (`<link rel="canonical" href="...">`)**: Think of this as telling Google, _"Multiple URLs can show this content, so please treat this one specific address as the official master copy."_ Google uses it to consolidate links and ranking signals onto one clean URL.
- **Robots `noindex, follow` (`<meta name="robots" content="noindex, follow">`)**: This is a two-part instruction. **`noindex`** tells Google _"do not show this URL in search results."_ **`follow`** tells Google _"still follow the links on this page so you can discover and index the actual blog posts."_

> **Watch out for the `robots.txt` trap**: A common mistake is blocking `/blog?tag=` inside `robots.txt` to clean up duplicates. Google's own documentation warns against this—if Googlebot is blocked from crawling a URL by `robots.txt`, it can never read the `noindex` tag on that page, so already-indexed duplicates can linger in search results anyway. Leave the URLs crawlable and let `noindex, follow` do its job.

---

## 🛠️ The Approach I Used to Fix It

Instead of breaking tag filtering for readers or hacking `robots.txt`, I cleaned up the metadata across three files so Google gets one unmistakable signal for every blog route:

![Before vs. After Canonical and Noindex flow for blog listing URLs](./images/canonical-flow.png)

- **Set an explicit `/blog` canonical in [`src/app/blog/layout.tsx`](https://github.com/reggiepangilinan/mywebsite/blob/main/src/app/blog/layout.tsx)**: Added `alternates.canonical` and `openGraph.url` pointing to `/blog` so the blog index never inherits the root homepage canonical.
- **Mark query-filtered views `noindex, follow` in [`src/app/blog/page.tsx`](https://github.com/reggiepangilinan/mywebsite/blob/main/src/app/blog/page.tsx)**: Added a server-side `generateMetadata({ searchParams })` function. Every `/blog` request emits `canonical: /blog`. If `tag` or `q` is present in the query string, it emits `robots: { index: false, follow: true }`; otherwise, it emits `robots: { index: true, follow: true }`.
- **Keep paginated listings crawlable but out of the index in [`src/app/blog/page/[page]/page.tsx`](https://github.com/reggiepangilinan/mywebsite/blob/main/src/app/blog/page/%5Bpage%5D/page.tsx)**: Set pages 2 and beyond to `robots: 'noindex, follow'`. Readers can still paginate normally and crawlers can still follow links to older posts, while search results stay focused on `/blog` and individual `/blog/[slug]` articles.

Individual blog posts under [`src/app/blog/[slug]/page.tsx`](https://github.com/reggiepangilinan/mywebsite/blob/main/src/app/blog/%5Bslug%5D/page.tsx) already emitted their own self-referencing canonical URLs, so they needed zero changes.

---

## ⏱️ How Long It Takes & How to Verify the Fix

Verification happens in two stages—one instant, and one that requires a little patience:

### 1. Immediate Verification (Right After Deploy)

As soon as the deploy goes live, verify the raw HTML response before waiting on Google:

- Check `/blog` — confirm `<link rel="canonical" href="https://reggiepangilinan.com/blog">` and `<meta name="robots" content="index, follow">`.
- Check `/blog?tag=Next.js` — confirm `<link rel="canonical" href="https://reggiepangilinan.com/blog">` and `<meta name="robots" content="noindex, follow">`.
- Check `/blog/page/2` — confirm `<meta name="robots" content="noindex, follow">`.

If those three responses match, your side of the fix is 100% live.

### 2. Google Search Cleanup (A Few Days to a Few Weeks)

Google does not update its search index the instant you deploy. According to Google Search Central, recrawling and reprocessing updated URLs typically takes **anywhere from a few days to a few weeks**, depending on how often Googlebot revisits your site.

To speed things up and track progress:

- **Use Google Search Console's URL Inspection tool**: Inspect `https://reggiepangilinan.com/blog` (and a couple of the duplicate `?tag=` URLs), click **Test Live URL** to confirm Googlebot sees the new canonical and `noindex` tags, and click **Request Indexing** once. (Google notes that submitting the same URL repeatedly will not make it crawl faster.)
- **Watch the `Pages` report**: Over the next 1–3 weeks, the duplicate `?tag=` and `/blog/page/2` URLs will move out of **Indexed** into **Excluded by 'noindex' tag**, and `site:reggiepangilinan.com` will clean itself up naturally.

---

## 📚 References

- [What is URL Canonicalization — Google Search Central](https://developers.google.com/search/docs/crawling-indexing/canonicalization)
- [How to Specify a Canonical with `rel="canonical"` and Other Methods — Google Search Central](https://developers.google.com/search/docs/crawling-indexing/consolidate-duplicate-urls)
- [Block Search Indexing with `noindex` (and Why Not `robots.txt`) — Google Search Central](https://developers.google.com/search/docs/crawling-indexing/block-indexing)
- [Ask Google to Recrawl Your URLs — Google Search Central](https://developers.google.com/search/docs/crawling-indexing/ask-google-to-recrawl)
- [`generateMetadata` API Reference — Next.js Docs](https://nextjs.org/docs/app/api-reference/functions/generate-metadata)
