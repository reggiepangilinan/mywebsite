---
title: 'Swiss Design Meets Punk Rock: How I Built an Automated Hero Poster System for My Blog'
subtitle: 'Ditching generic stock banners for bespoke 16:9 posters inspired by Swiss modernism, Saul Bass, and DIY punk zines—generated in code and synced automatically to Contentful.'
slug: 'swiss-design-meets-punk-rock-blog-hero-posters'
excerpt: 'A plain-English look at the HTML/SVG poster generator behind my blog hero images, a quick intro to the Swiss International Style and punk-zine energy that inspired it, and how every poster flows from Git to Contentful.'
author: 'Reggie Pangilinan'
featuredImage: './images/hero.png'
publishDate: '2026-12-03'
tags:
  - 'Next.js'
  - 'Contentful'
  - 'GitHub Actions'
  - 'Design'
  - 'UX'
  - 'TypeScript'
---

Scroll through most engineering blogs and you will spot the same visual fatigue right away: either a blank wall of text, a generic stock photo of a laptop in a coffee shop, or a glossy AI-generated sci-fi brain that has nothing to do with the article.

I wanted every post on this site to feel like walking past a curated wall of exhibition posters or record sleeves—something unmistakably human, crisp, readable at a glance, and a little bit rebellious.

So instead of opening Figma for an hour every time I write an article, I turned bespoke `1600×900` hero poster generation into a standard, automated step in my blog workflow.

## 🇨🇭 A Quick Primer: What Is Swiss Design?

If you have never studied graphic design, you have still seen **Swiss Design** (officially called the **International Typographic Style**) everywhere—on airport signage, museum posters, Braun appliances, and Apple product pages.

Born in Switzerland in the 1950s and championed by legends like **Josef Müller-Brockmann**, Swiss Design was built around a radical idea: **clarity is beauty**. Instead of decorating a page with flourishes, you organize information with mathematical discipline:

- **Strict modular grids**: Every headline, line, and shape locks onto invisible horizontal and vertical rails so the eye knows immediately where to look.
- **Asymmetric, flush-left typography**: Text aligns hard to the left (almost never centered) with generous negative space so the layout breathes.
- **Clean grotesque sans-serif type**: Heavy, no-nonsense typefaces like Helvetica, Neue Haas Grotesk, and Univers set with tight line spacing and dramatic size contrast between headlines and captions.
- **Hairline rules and flat geometry**: Thin divider lines and simple geometric shapes carry the meaning—no drop shadows, no glossy gradients, no visual clutter.

> Swiss Design gives a poster its bones. Even from across the room, you immediately know what the piece is about.

## 🎸 Adding Saul Bass & a Dose of Punk Rock

Pure Swiss Design is timeless, but if you apply the exact same white-paper-and-black-box template to ten blog posts in a row, it can start to feel a little too polite—even predictable.

That is where two other influences came in:

- **Saul Bass (mid-century film posters)**: Think of the iconic posters for _Vertigo_, _Anatomy of a Murder_, or _North by Northwest_. Bass kept the bold, flat cut-paper simplicity of modernism, then tilted it into **dramatic skewed 3D perspective**—whirling optical vortices, cantilevered monoliths, and jagged shapes that feel like they are lunging off the wall.
- **DIY punk rock & zine culture**: Punk gig flyers from the late '70s and '80s were xeroxed on saturated colored paper—acid yellow, crimson, forest green, burnt terracotta—with high-contrast knockout bars, raw paper grain, and zero interest in looking "corporate."

Blending the two gave me the exact balance I wanted: **Swiss grid discipline for instant legibility, plus Saul Bass perspective and punk-zine color for attitude**.

To keep the blog feed feeling curated and unpredictable, every post deliberately mixes up both the **color ground** (deep forest emerald, olive moss, burnt terracotta, warm ochre, deep rust, pine teal, earthy espresso umber, Prussian indigo, signal crimson, electric cobalt) and the **visual energy**—alternating between:

- **Wild, kinetic 3D-skewed Saul Bass compositions** (like tilted _Vertigo_-style optical vortices, nested preview portals, or orbital tag constellations)
- **Ultra-minimalist Swiss modernist compositions** (generous negative space, iconic Bauhaus/Constructivist geometry, and strict orthogonal hairline grids)

Every poster anchors `reggiepangilinan.com` flush-left on the bottom baseline, balanced by a compact, scannable QR code colophon.

## ⚙️ How the Poster Generator Works (In Plain English)

You might assume generating crisp, print-style posters requires heavy design software or flaky image-generation APIs that misspell words. Instead, the generator uses the most reliable layout engine on the planet: **a web browser**.

![Blog hero poster pipeline showing Markdown and hero.png flowing through GitHub Actions to Contentful Media and uncropped 16:9 display in Next.js](./images/hero-pipeline-diagram.png)

Here is what actually happens under the hood, step by step:

- **1. Code the poster as HTML + SVG**: Each poster is a tiny self-contained `1600×900` HTML page. CSS Grid locks the Swiss typography to a 12-column mathematical grid, inline `<svg>` draws the topic-specific geometric artwork (and a subtle SVG fractal-noise filter adds tactile print paper grain), and CSS 3D transforms (`perspective` + `rotateY` / `rotateX` / `rotateZ`) create the skewed Saul Bass depth on the wilder posters.
- **2. Generate a real scannable QR code**: Using the [`qrcode`](https://www.npmjs.com/package/qrcode) library already in this repo, the script renders a crisp vector SVG QR code pointing to `https://reggiepangilinan.com` and tucks it into the bottom footer baseline as a clean Swiss colophon mark.
- **3. Snap a pixel-perfect PNG with headless Chrome**: Instead of taking a manual screenshot, headless Chrome opens the local HTML file at `--window-size=1600,900` and writes a razor-sharp `images/hero.png` straight into the post's folder. Because the browser renders real vector fonts and SVG paths, every letter is spelled accurately and stays crisp at any zoom level.
- **4. Commit to Git and let GitHub Actions sync Contentful**: Each post references its local poster in YAML frontmatter (`featuredImage: "./images/hero.png"`). When the pull request merges to `main`, [`scripts/create-contentful-draft.js`](https://github.com/reggiepangilinan/mywebsite/blob/main/scripts/create-contentful-draft.js) automatically uploads the PNG to Contentful Media (deduplicating by filename so re-runs never create duplicates), publishes the asset, and links it to the blog post's `featuredImage` field.

The whole design spec lives right inside [`AGENTS.md`](https://github.com/reggiepangilinan/mywebsite/blob/main/AGENTS.md), so generating a bespoke poster is now a built-in standard step for every new post I write.

## 🖼️ Making Sure the Website Doesn't Ruin the Posters

Once the first batch of posters went live, I immediately noticed three classic web-layout bugs that were fighting against the artwork:

- **The caption was covering the bottom of the poster**: On individual post pages, `.imageCaption` was positioned `absolute` at the bottom of the hero image with a dark translucent bar—sitting right on top of `reggiepangilinan.com` and the QR code. I refactored [`BlogPostImage.tsx`](https://github.com/reggiepangilinan/mywebsite/blob/main/src/app/blog/%5Bslug%5D/BlogPostImage.tsx) and [`blog-post.module.css`](https://github.com/reggiepangilinan/mywebsite/blob/main/src/app/blog/%5Bslug%5D/blog-post.module.css) so captions render cleanly _below_ the image frame instead of overlaying it.
- **Forced cropping was slicing off poster edges**: The blog list thumbnails in [`BlogListImage.tsx`](https://github.com/reggiepangilinan/mywebsite/blob/main/src/components/BlogListImage/BlogListImage.tsx) previously requested `&fit=fill` at a `16:10` aspect ratio, which shaved off the left and right edges of `16:9` posters. Switching the CDN query to preserve natural aspect ratio and setting every hero/list container to exact `16 / 9` with `object-fit: contain` keeps every single pixel intact.
- **Right-aligned thumbnails & busy hover zoom**: On [`BlogPostList.tsx`](https://github.com/reggiepangilinan/mywebsite/blob/main/src/components/BlogPostList/BlogPostList.tsx), standard post rows originally placed the thumbnail on the right side and zoomed it in (`scale(1.03)`) on hover. Moving the thumbnails to the **left side** (matching the featured lead post) and removing the hover zoom makes scanning the blog feed calmer and far more natural.

## ✨ Why This Approach Sticks

Treating blog art as a small design system in code solves three problems at once:

- **Zero creative bottleneck**: Writing a new post no longer stalls while hunting for a banner image or fighting AI text artifacts.
- **Unmistakable identity**: Whether a poster shows up on `/blog`, inside an article, or as an Open Graph preview card on social media, it immediately looks like it belongs here.
- **Fun to iterate**: Want to introduce earthy terracotta tones, tilt a composition into 3D perspective, or refine the QR colophon? It is just CSS and SVG—version-controlled right alongside the code.

If you are scrolling through the blog list now, every cover you see came straight out of this pipeline—part Zurich exhibition wall, part 1960s movie title sequence, and part midnight punk zine.
