---
title: 'Auto-Embedding GitHub Gists in Contentful Rich Text with Lazy-Loaded PrismJS'
subtitle: "Paste a Gist link on its own line in Contentful and get syntax-highlighted code—without shipping a syntax highlighter to posts that don't need one."
slug: 'auto-embedding-github-gists-contentful-rich-text'
excerpt: 'How RichTextRenderer detects standalone GitHub Gist URLs in Contentful Rich Text and renders them via a custom GitHubGist component with dynamically imported PrismJS grammars.'
author: 'Reggie Pangilinan'
featuredImage: './images/hero.png'
publishDate: '2026-12-02'
tags:
  - 'Next.js'
  - 'Contentful'
  - 'React'
  - 'Performance'
  - 'TypeScript'
---

If you've ever written technical articles in Contentful's Rich Text editor, you've probably hit the same speed bump: there's no great native multi-line syntax-highlighted code block. 🧩

You can build custom embedded entry types for code snippets, or paste raw HTML—but both feel clunky when all you want is to share a clean, versioned snippet.

My workaround on `reggiepangilinan.com` is simple: **paste a GitHub Gist URL on its own line in Contentful**, and let [`RichTextRenderer`](https://github.com/reggiepangilinan/mywebsite/blob/main/src/components/RichTextRenderer/RichTextRenderer.tsx) turn it into an interactive, syntax-highlighted [`GitHubGist`](https://github.com/reggiepangilinan/mywebsite/blob/main/src/components/GitHubGist/GitHubGist.tsx) block automatically.

---

## 🔍 1. Intercepting Standalone Gist URLs at the Paragraph Level

In [`src/components/RichTextRenderer/RichTextRenderer.tsx`](https://github.com/reggiepangilinan/mywebsite/blob/main/src/components/RichTextRenderer/RichTextRenderer.tsx), the custom `BLOCKS.PARAGRAPH` renderer checks whether a paragraph contains **only** a single Gist link or Gist script snippet.

`parseGitHubGistUrl()` handles three common paste formats:

- Standard Gist URLs (`https://gist.github.com/username/gistId`, with optional revision or `?file=...`)
- `.js` embed URLs (`https://gist.github.com/username/gistId.js`)
- Full `<script src="https://gist.github.com/..."></script>` tags

Handling this at the **paragraph** level (instead of inside `INLINES.HYPERLINK`) avoids invalid HTML like nesting a `<div>` inside a `<p>`—while still letting normal inline links to Gists inside a sentence render as regular hyperlinks!

![Auto-Embedding GitHub Gists with Lazy PrismJS](./images/gist-lazy-prism-flow.png)

---

## 🪶 2. Lazy-Loading PrismJS (One Language Grammar at a Time)

Syntax highlighters can quietly bloat a JavaScript bundle if you import every language up front.

Inside [`src/components/GitHubGist/GitHubGist.tsx`](https://github.com/reggiepangilinan/mywebsite/blob/main/src/components/GitHubGist/GitHubGist.tsx), two choices keep the client bundle lean:

- **Dynamic PrismJS import**: `prismjs` is only loaded via `await import('prismjs')` on the client when a `GitHubGist` component actually mounts. Readers visiting a non-code post download zero syntax-highlighter JavaScript.
- **Per-language grammar imports**: Once the Gist metadata comes back from GitHub's API, `highlightCode()` maps the file's language (`TypeScript`, `Python`, `C#`, `Shell`, etc.) and dynamically imports **only** that specific `prismjs/components/prism-*` grammar (plus its dependency, like `prism-javascript` before `prism-typescript`).

---

## 🛡️ 3. Security Headers & CSP Considerations

Because [`GitHubGist`](https://github.com/reggiepangilinan/mywebsite/blob/main/src/components/GitHubGist/GitHubGist.tsx) fetches Gist JSON from GitHub's public API and displays the Gist author's avatar, [`src/proxy.ts`](https://github.com/reggiepangilinan/mywebsite/blob/main/src/proxy.ts) explicitly allows:

- `https://api.github.com` in `connect-src`
- `https://avatars.githubusercontent.com` in `img-src`

That keeps the site's Content Security Policy tight while letting Gist embeds load cleanly without console errors.

---

## ✨ Wrapping Up

Intercepting Gist URLs inside `RichTextRenderer` turned a CMS limitation into a super pleasant authoring experience—and dynamically importing PrismJS per language keeps performance sharp across the rest of the blog.

You can browse both components in [`RichTextRenderer.tsx`](https://github.com/reggiepangilinan/mywebsite/blob/main/src/components/RichTextRenderer/RichTextRenderer.tsx) and [`GitHubGist.tsx`](https://github.com/reggiepangilinan/mywebsite/blob/main/src/components/GitHubGist/GitHubGist.tsx) on GitHub.
