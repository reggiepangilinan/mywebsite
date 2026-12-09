---
title: 'Hardening a Personal Next.js & Headless CMS Website: Practical Security Patterns That Actually Matter'
subtitle: 'From CSP headers and spoof-proof rate limiting to private deploy logs and scoped secrets — a practical defense-in-depth checklist for personal sites and small teams.'
slug: 'hardening-nextjs-headless-cms-personal-website'
excerpt: 'Even a low-traffic personal Next.js and headless CMS site runs live serverless routes, webhooks, and API tokens. Here is the practical, $0 defense-in-depth checklist I use to harden one without over-engineering it.'
author: 'Reggie Pangilinan'
featuredImage: './images/hero.png'
publishDate: '2026-12-09'
tags:
  - 'Security'
  - 'Next.js'
  - 'Web Development'
  - 'Netlify'
  - 'GitHub Actions'
  - 'TypeScript'
---

When I build a personal website with Next.js and a headless CMS, it is tempting to treat security as an enterprise-only problem. After all, there are no user accounts, no credit cards, and no database full of customer records.

That mindset is a trap — especially now. Modern AI tooling has dramatically lowered the cost of automated reconnaissance, code auditing, and exploit generation. Attackers no longer need to hand-pick high-value enterprise targets; automated agents can scan public repositories, probe exposed serverless endpoints, and test misconfigured headers at scale for pennies. "Too small to be a target" is no longer a defense.

Even a modest personal site today usually has live serverless API routes, a CMS webhook endpoint, a draft-preview flow, an AI search key, and a public GitHub repository wired up to automated CI/CD. Every one of those pieces is a real attack surface — and the good news is that locking them down properly costs **$0** and takes far less code than people think.

Here are the six practical hardening layers I focus on for a Next.js and headless CMS personal site, **what** each one does, and **why** it matters.

![Six-layer defense-in-depth security checklist for a Next.js and headless CMS personal website](./images/security-layers.png)

## 🛡️ 1. HTTP Security Headers That Actually Do Work

Think of security headers like posting strict house rules at the front door for the browser — telling it which guests (scripts, images, iframes) are allowed inside and refusing to open the door to anyone else. They are the highest-leverage baseline you can ship because the browser enforces them before your JavaScript even runs.

- **Content Security Policy (`Content-Security-Policy`)**: Define explicit allowlists for `script-src`, `style-src`, `img-src`, and `connect-src`. In production, drop `'unsafe-eval'` from `script-src` (only keep it in local dev if your hot-reload tooling needs it), set `object-src 'none'`, lock down `base-uri 'self'` and `form-action 'self'`, and include `upgrade-insecure-requests`.
- **Clickjacking protection (`frame-ancestors`)**: Prefer CSP's `frame-ancestors` directive over the legacy `X-Frame-Options` header. If your headless CMS has a live-preview iframe, allow only `'self'` plus your CMS studio origin — nothing else.
- **Strict HTTPS (`Strict-Transport-Security`)**: Emit `Strict-Transport-Security: max-age=31536000; includeSubDomains` in production so browsers refuse to downgrade connections to plain HTTP.
- **Baseline hardening headers**: Keep `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, and a minimal `Permissions-Policy` (disabling camera, microphone, and geolocation when your site doesn't use them).

> Why it matters: A strict CSP + `frame-ancestors` policy turns a minor rendering bug into a dead end instead of a full cross-site scripting (XSS) or clickjacking exploit.

## 🚦 2. Rate Limiting Without Trusting Spoofable Headers

Rate limiting is like a bouncer capping how many times the same person can walk up to the bar in a minute — except if you trust `X-Forwarded-For` blindly, it's like letting people write a fake name on a sticky note and walk right back in.

If your personal site exposes an AI-powered search endpoint or any serverless route that calls a metered third-party API, you need rate limiting even on a free tier. Otherwise, a single noisy scraper or bot can burn through your monthly quota in minutes.

- **`X-Forwarded-For` is trivially spoofable** when a client sends its own fake header and your proxy appends to it.
- **Prefer platform-verified client IP headers first** — for example, `x-nf-client-connection-ip` on Netlify or `CF-Connecting-IP` on Cloudflare — and only fall back to `X-Forwarded-For` or `X-Real-IP` when running locally.
- **Pair rate limiting with a short TTL cache**: If your search route reads a list of blog posts from a headless CMS before calling an LLM, cache that catalog in memory for a few minutes. Even under a burst of requests, your CMS API stays quiet.

> Why it matters: Rate limiting keyed on an untrusted header is security theater. Reading the edge-injected client IP ensures each caller actually hits their own bucket.

## 🔐 3. Securing Webhooks, Preview Routes & Admin Tokens

This is like giving a house sitter a spare front-door key (a read-only token) instead of the deed to the house and the safe combination (a write-capable management token) — and never writing the alarm code on the outside of an envelope (URL query strings).

Headless CMS sites almost always have two privileged endpoints: an on-demand revalidation webhook (so publishing a post refreshes the cache) and a draft-preview route (so you can inspect unpublished posts).

- **Use constant-time comparison for secrets**: Never compare webhook tokens with `===`. Hash or buffer both values and compare them with Node's built-in `crypto.timingSafeEqual` so response timing cannot leak secret bytes.
- **Accept secrets in headers, not URL query strings**: Query parameters (`?secret=...`) routinely end up in CDN access logs, proxy logs, browser history, and referrer headers. Require a dedicated request header (like `x-revalidate-secret`) instead.
- **Sign preview cookies and scope them tightly**: When enabling draft mode, set `HttpOnly`, `Secure` (in production), and `SameSite=Lax` cookies, and validate the preview token server-side before bypassing the published-only CMS client.
- **Keep write/management tokens completely out of your web runtime**: Your live website only needs a **read-only** Content Delivery token (plus a read-only Preview token if you use draft mode). Any CMS Management API token that can create, update, or delete entries belongs strictly in local CLI scripts or CI workflows — never in your web hosting environment variables and never behind an HTTP route.

> Why it matters: Separating read-only runtime tokens from write-capable management tokens guarantees that even a worst-case bug in a web route cannot wipe or alter your CMS content.

## 🧼 4. Safe Rendering: JSON-LD, Rich Text & Third-Party Embeds

Safe rendering is like putting museum artifacts behind glass: visitors can read every word on the plaque, but nobody can reach in and rearrange the exhibit.

React escapes text nodes by default, which lulls a lot of us into thinking XSS is "solved." In a blog or personal site, there are still three places where raw strings can sneak past React's escaping:

- **Inline JSON-LD (`<script type="application/ld+json">`)**: `JSON.stringify()` does **not** escape `<`. If a post title or description ever contains `</script><script>...`, the browser's HTML parser closes the JSON-LD tag early and executes the injected script. Always escape `<` as `\u003c` (and `>` / `&` if you want extra safety) before passing JSON-LD to `dangerouslySetInnerHTML`.
- **Rich Text hyperlinks**: Always validate `href` values from CMS content before rendering them. Allow only safe schemes (`http:`, `https:`, `mailto:`, or relative `/` and `#` paths) and reject `javascript:` or `data:` URLs.
- **Third-party embeds and code highlighters**: Never fall back to `dangerouslySetInnerHTML` with raw, unhighlighted code if a syntax highlighter fails to load. Fall back to plain React text children (`<code>{rawCode}</code>`) so React escapes it automatically.

> Why it matters: A personal blog pulls content from external systems (CMS entries, Gists, markdown). Treating every external string as untrusted at the rendering boundary closes the classic edge-case XSS gaps.

## 🔍 5. The Surface Area Most Devs Forget: Deploy Logs, Previews & CI/CD

Locking down your app code while ignoring your hosting and CI settings is like deadbolting your front door while leaving the garage wide open with your blueprints and spare keys sitting on the workbench.

This is the layer that surprises most solo developers — especially when your personal website lives in a **public GitHub repository**:

- **Make deploy logs private**: On platforms like Netlify, sites linked to a public repository default to **Public deploy logs**, meaning anyone with a PR link can read your full build output, internal route tables, and environment variable key names. Flip **Deploy log visibility → Private logs** in your hosting settings; it takes 30 seconds and applies retroactively.
- **Remember that Deploy Previews stay live**: Many hosting platforms keep historical PR Deploy Previews accessible even after a PR is merged. Scope sensitive runtime environment variables (webhook secrets, preview tokens, AI API keys) to **Production only** unless you actively need them in previews, and remove any unused management tokens from your host immediately.
- **Gate diagnostic pages out of production**: If you keep local `/debug` or `/dev-info` routes for development, return `notFound()` whenever `process.env.NODE_ENV === 'production'` (and disallow them in `robots.txt`).
- **Least-privilege GitHub Actions**: Declare an explicit top-level `permissions: contents: read` on every workflow and grant extra permissions (`pull-requests: write`, etc.) only to the exact job that needs them.

> Why it matters: Hardening your application code doesn't help if your build logs, old preview environments, or overly broad CI tokens leak the keys to the kingdom.

## ✅ 6. Keep Dependencies & Guardrails Automated

Automated security checks are like a smoke detector that tests its own batteries every week — you don't have to remember to check it by hand every time you renovate a room.

Security isn't a one-time sprint; it drifts back in over months of small edits. The easiest way to keep a personal site healthy at $0/month is to automate the boring checks:

- Run `npm audit` regularly and keep Dependabot enabled for patch and minor security updates.
- Add a lightweight unit test suite (like Vitest) that tests your URL/href sanitizer, JSON-LD serializer, rate-limiter IP precedence, and webhook auth logic in ~2 seconds on every pull request.
- Keep your security headers, `robots.txt` rules, and production route gates verified in CI so a future refactor can't silently undo them.

None of this requires paid security add-ons or enterprise tooling. It is just clean, intentional engineering — and once it's in place, you can get back to writing and shipping without worrying about what's exposed under the hood.

## 📚 References

- [MDN Web Docs — Content Security Policy (CSP)](https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/CSP)
- [MDN Web Docs — `Content-Security-Policy: frame-ancestors`](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Content-Security-Policy/frame-ancestors)
- [MDN Web Docs — `Strict-Transport-Security` (HSTS)](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Strict-Transport-Security)
- [Node.js Documentation — `crypto.timingSafeEqual`](https://nodejs.org/api/crypto.html)
- [OWASP Cheat Sheet Series — Cross Site Scripting Prevention](https://cheatsheetseries.owasp.org/cheatsheets/Cross_Site_Scripting_Prevention_Cheat_Sheet.html)
- [OWASP Cheat Sheet Series — Content Security Policy](https://cheatsheetseries.owasp.org/cheatsheets/Content_Security_Policy_Cheat_Sheet.html)
- [Netlify Docs — Build Configuration & Deploy Log Visibility](https://docs.netlify.com/build/configure-builds/overview/)
- [Netlify Docs — Environment Variables & Secrets Controller](https://docs.netlify.com/build/environment-variables/secrets-controller/)
