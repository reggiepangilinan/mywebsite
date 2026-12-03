---
title: 'Client-Side QR Code Sharing and Smart Open Graph Cards in Next.js'
subtitle: 'Making articles effortless to share in person and crisp when pasted into LinkedIn, X, or Slack—with zero extra design work.'
slug: 'client-side-qr-sharing-and-smart-seo-metadata-nextjs'
excerpt: 'How I built PostShareBar (copy link, Web Share API, and downloadable client-side QR codes) alongside word-boundary SEO truncation and auto-cropped 1200×630 Open Graph cards.'
author: 'Reggie Pangilinan'
featuredImage: './images/hero.png'
publishDate: '2026-12-02'
tags:
  - 'Next.js'
  - 'SEO'
  - 'UX'
  - 'Contentful'
  - 'TypeScript'
---

Sharing a blog post shouldn't feel like an afterthought—whether someone is copying a URL into Slack, sharing from their phone, or scanning a slide at a meetup. 📱

Instead of dropping in heavy third-party social share widgets (which usually come with tracking scripts and clunky styling), I built two small pieces into `reggiepangilinan.com`: a lightweight [`PostShareBar`](https://github.com/reggiepangilinan/mywebsite/blob/main/src/components/PostShareBar/PostShareBar.tsx) and a smart metadata pipeline in [`src/lib/seo.ts`](https://github.com/reggiepangilinan/mywebsite/blob/main/src/lib/seo.ts).

---

## 📲 1. `PostShareBar`: Copy, Native Share & Instant QR Codes

Every blog post renders [`PostShareBar`](https://github.com/reggiepangilinan/mywebsite/blob/main/src/components/PostShareBar/PostShareBar.tsx) in two places—a compact bar next to the post metadata at the top, and a fuller prompt at the bottom of the article.

It gives readers three zero-bloat actions:

- **One-click Copy Link**: Copies the canonical URL with instant checkmark feedback.
- **Native Web Share API**: Uses `navigator.share()` on mobile and supported browsers (checked safely without hydration mismatches via `useSyncExternalStore`).
- **Client-Side QR Code Generator + PNG Download**: Generates a high-contrast QR code right in the browser using `qrcode`, complete with a one-click PNG download—super handy if I ever want to drop a link to a post onto a presentation slide!

![Smart Sharing & Open Graph Pipeline](./images/qr-share-and-og-pipeline.png)

---

## ✂️ 2. Word-Boundary SEO Truncation

Nothing makes a link preview look sloppy faster than a title or description chopped right in the middle of a word.

In [`src/lib/seo.ts`](https://github.com/reggiepangilinan/mywebsite/blob/main/src/lib/seo.ts), `truncateAtWord()` trims titles and descriptions cleanly at word boundaries and strips trailing punctuation before appending `…`:

- **Page / OG / Twitter titles**: kept within **60 characters** (falling back cleanly if adding `| Reggie Pangilinan` pushes it over).
- **Meta descriptions**: trimmed cleanly to **155 characters**.
- **Social card descriptions**: trimmed to **125 characters** so LinkedIn, X, and Slack previews stay punchy.

---

## 🖼️ 3. Automatic `1200×630` Open Graph Social Cards

Exporting a custom `1200×630` social thumbnail in Figma for every single blog post is the kind of friction that makes you stop writing. 😅

Instead, `getOgImageUrl()` in [`src/app/blog/[slug]/page.tsx`](https://github.com/reggiepangilinan/mywebsite/blob/main/src/app/blog/%5Bslug%5D/page.tsx) passes the post's Contentful featured image through [`optimizeContentfulImage()`](https://github.com/reggiepangilinan/mywebsite/blob/main/src/lib/contentful-image-optimizer.ts) with exact Open Graph parameters:

- `width: 1200`, `height: 630`
- `fit: 'fill'`, `focus: 'center'`
- `format: 'jpg'`, `quality: 85` (progressive JPEG for universal social crawler compatibility)

And on Netlify PR deploy previews, `getMetadataAssetBaseUrl()` in [`src/lib/seo.ts`](https://github.com/reggiepangilinan/mywebsite/blob/main/src/lib/seo.ts) automatically uses `DEPLOY_PRIME_URL` so you can validate OG tags and social cards **before** merging to `main`.

---

## ✨ Wrapping Up

Small polish details compound quickly: zero-tracker sharing with built-in QR codes, clean word-boundary titles, and automated `1200×630` social cards mean every post looks intentional the second someone shares the link.

You can check out [`PostShareBar.tsx`](https://github.com/reggiepangilinan/mywebsite/blob/main/src/components/PostShareBar/PostShareBar.tsx) and [`src/lib/seo.ts`](https://github.com/reggiepangilinan/mywebsite/blob/main/src/lib/seo.ts) in the public repo on GitHub.
