---
title: 'Woolworths, Microsoft, and AI Cyberattacks: Should We Be Scared — And Is My Public Repo Safe?'
subtitle: 'Breaking down the Woolworths data breach, the Microsoft 365 outage phishing wave, AI-accelerated attacks, and a live security audit of my own public GitHub repository.'
slug: 'woolworths-microsoft-ai-cybersecurity-public-repo-audit'
excerpt: 'Between the Woolworths customer database breach closer to home and the phishing wave riding the Microsoft 365 outage, security headlines feel relentless. I audited my own public Next.js repo to see what is already hardened, what slipped through, and what every developer maintaining public code should tighten next.'
author: 'Reggie Pangilinan'
featuredImage: './images/hero.png'
publishDate: '2026-12-08'
tags:
  - 'Security'
  - 'AI'
  - 'GitHub Actions'
  - 'Next.js'
  - 'Web Development'
---

If you have glanced at tech news over the past few weeks, it feels like something huge is breaking or leaking every single week. Globally, the November Microsoft 365 outage knocked out email, Teams, and even security tooling for roughly a day. Closer to home here in Australia, the **Woolworths Group customer database breach** hit millions of everyday shoppers — people who just scanned a rewards card at the grocery checkout.

Add the fact that AI is now actively used to speed up phishing and vulnerability hunting, and it is fair to ask: **should we actually be scared?**

My short answer is **no — we should not panic, but we should stop treating security as an enterprise-only problem**. Even a solo developer running a personal blog in a public GitHub repository is part of the same ecosystem. So instead of just reacting to the headlines, I ran a real security audit on my own public repo (`reggiepangilinan/mywebsite`) — including `npm audit`, open issues, Dependabot, and GitHub Actions — to see where I am genuinely hardened and where I still have blind spots.

## 🛒 Closer to Home: The Woolworths Breach

What makes the [Woolworths Group cyber incident](https://www.woolworthsgroup.com.au/au/en/our-newsroom/media-releases/latest-news/2026/woolworths-group-cyber-incident.html) hit so hard is how ordinary the target is. You do not need to be a bank or a crypto exchange to hold data attackers want.

Here are the verified facts from Woolworths Group's official updates (December 4–7, 2026) and [The Guardian's reporting](https://www.theguardian.com/business/2026/dec/07/hacked-personal-data-woolworths-customers-offered-for-sale-on-dark-web-ntwnfb):

- **What happened**: On Friday, December 4, 2026, Woolworths Group confirmed unauthorized external access to its customer database. The company took the affected database offline and notified the Australian Cyber Security Centre (ACSC) and relevant authorities.
- **What was exposed**: First and last names, email addresses, phone numbers, home addresses, dates of birth, and Everyday Rewards loyalty card numbers. Woolworths confirmed that financial credentials and passwords were not part of the exposed set.
- **The second wave**: By Monday, December 7, 2026, Woolworths confirmed that an unverified sample claimed to belong to customers had been posted on the dark web.
- **The real danger for everyday people**: Even without stolen passwords or credit cards, a full name + email + phone number + date of birth + home address is **rocket fuel for hyper-convincing phishing emails, SMS scams, and phone impersonation**. Woolworths itself warned that targeted phishing impersonating Woolworths or Everyday Rewards is the primary ongoing risk.

## ☁️ The Microsoft 365 Outage: When a Technical Fault Becomes a Security Event

A few weeks earlier (November 12–13, 2026), a massive global Microsoft 365 outage disrupted Exchange Online, Outlook, Teams, SharePoint Online, Copilot, and Microsoft Defender XDR.

It is important to separate fact from rumor here: Microsoft confirmed the outage itself was **not a cyberattack** — it was a technical fault triggered during a network capacity upgrade. **However**, it turned into a textbook security event almost immediately.

On November 13, 2026, [Microsoft Threat Intelligence reported](https://www.microsoft.com/en-us/security/blog/2026/11/16/high-volume-phishing-campaign-uses-microsoft-365-outage-lures-target-multiple-industry-sectors-2/) a coordinated, high-volume phishing campaign exploiting the outage itself. Attackers sent fake "restore held messages" emails citing Microsoft's real incident ID (`EX1550543`) to harvest credentials while IT teams were scrambling and security tooling was degraded.

That is the lesson most engineers miss: **attackers do not wait for zero-days**. They weaponize confusion, outages, and freshly leaked customer records within hours.

## 🤖 AI as an Attack Force Multiplier — Should We Be Scared?

This is where AI changes the math. In its [Annual Review 2026](https://www.ncsc.gov.uk/collection/annual-review-2026/understanding-threat/ai-impact-cyber-threat), the UK National Cyber Security Centre (NCSC) assessed that AI is acting as a **force multiplier** across reconnaissance, social engineering, vulnerability discovery, and exploit coding — shrinking the time window maintainers have to patch bugs before automated tools weaponize them. Similarly, [Google Threat Intelligence Group (GTIG)](https://cloud.google.com/blog/topics/threat-intelligence/agentic-threat-activity-crosses-a-significant-threshold) has tracked adversaries moving into agentic, AI-assisted workflows.

I recently wrote about the cryptography side of this in [my breakdown of the AI cryptanalysis joint statement and application security audit](https://reggiepangilinan.com/blog/ai-cryptanalysis-joint-statement-application-security-audit). The takeaway there still holds true here:

> 💡 **Do not panic about sci-fi attacks — fix the boring fundamentals first.** AI makes cheap, sloppy attacks faster and more convincing. That means unpatched dependencies, leaked tokens, weak two-factor authentication, and sloppy permissions get punished much faster than they used to.

## 🔍 Auditing My Own Public Repo: Am I Actually Vulnerable?

Since this website's entire source code lives in a public GitHub repository, I ran a live audit across my dependencies, open issues, security headers, and GitHub Actions workflows. Here is the honest scorecard — both what is already hardened and what actually showed up as a gap.

![Public repo security hardening checklist](./images/repo-security-checklist.png)

### ✅ What Is Already Hardened

- **Zero open security issues in the tracker**: I scanned all 15 open GitHub Issues on the repo — every single one is a performance, cost-optimization, accessibility, or testing roadmap item, with zero open security bugs.
- **Strict GitHub Actions actor gating**: Because my repo is public, anyone on the internet can comment on an Issue. In [`.github/workflows/blog-autopilot-respond.yml`](https://github.com/reggiepangilinan/mywebsite/blob/main/.github/workflows/blog-autopilot-respond.yml), every automated job strictly enforces `github.actor == github.repository_owner` before touching any API key or running an AI prompt — preventing prompt injection or token abuse from outside commenters.
- **Zero-secret local builds & pre-commit guards**: [`scripts/check-hardcoded-values.js`](https://github.com/reggiepangilinan/mywebsite/blob/main/scripts/check-hardcoded-values.js) runs on every commit and CI check, webhook secrets are never logged, and my social syndication workflow reads my public `/api/search/index` route so it requires zero CMS credentials in GitHub Secrets.
- **Active security headers & Content Security Policy**: [`src/proxy.ts`](https://github.com/reggiepangilinan/mywebsite/blob/main/src/proxy.ts) and [`netlify.toml`](https://github.com/reggiepangilinan/mywebsite/blob/main/netlify.toml) already enforce `Content-Security-Policy` (including `frame-ancestors 'self' https://app.contentful.com`, `base-uri 'self'`, and `form-action 'self'`), `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, and `Permissions-Policy: camera=(), microphone=(), geolocation=()`.

### ⚠️ What My Live Scan Actually Caught

Auditing honestly means sharing the rough edges too:

- **4 transitive `npm audit` vulnerabilities (1 critical, 2 high, 1 moderate)**: Running `npm audit` flagged `cross-spawn` (critical — Windows command injection), `brace-expansion` (high — DoS), `flatted` (high — prototype pollution & DoS), and `@humanfs/node` (moderate — symlink traversal). All four are **dev/build-time transitive dependencies** (`isDirect: false`) rather than runtime browser code, so live site visitors are not directly exposed — **but** all four have fixes available and should be patched promptly alongside the 6 open Dependabot PRs sitting in my queue.
- **Dependabot Alerts were turned off**: Even though I had Dependabot version-update PRs enabled, querying GitHub's Dependabot alerts endpoint returned HTTP `403` (_"Dependabot alerts are disabled for this repository"_). That is an easy, free switch to flip on in GitHub Settings → Code security.
- **CSP & API rate-limiting room to grow**: In [`src/proxy.ts`](https://github.com/reggiepangilinan/mywebsite/blob/main/src/proxy.ts), `script-src` still permits `'unsafe-inline' 'unsafe-eval'`, `Strict-Transport-Security` (HSTS) is not explicitly declared in `netlify.toml`, and the API rate-limit headers are currently placeholders rather than enforced per-IP throttling (worth tightening on AI-backed routes like `/api/search`).
- **Action version tags vs. commit SHAs**: My GitHub Actions workflows currently reference major tags (`actions/checkout@v4`) rather than immutable commit SHAs.

## 🛡️ Maintaining a Public Repo Safely: A Practical Playbook

Whether you maintain a personal portfolio, an open-source library, or a small team's web app, here is the practical checklist I recommend to anyone in the same boat:

- **1. Turn on GitHub's free Code Security suite**: Enable [Dependabot Alerts](https://docs.github.com/en/code-security/dependabot/dependabot-alerts/about-dependabot-alerts), **Secret Scanning**, and **Push Protection** (all free on public repositories). Push Protection blocks accidental `.env` or API key commits _before_ they ever hit Git history.
- **2. Gate every Issue/PR-triggered workflow**: Never run workflows with secrets on `pull_request_target` or unverified `issue_comment` events without checking `github.actor == github.repository_owner` (or explicit collaborator approval), and follow [GitHub's Actions security hardening guide](https://docs.github.com/en/actions/security-for-github-actions/security-guides/security-hardening-for-github-actions) — least-privilege `permissions:` blocks and SHA-pinned actions.
- **3. Shrink your patch window**: AI-assisted scanning means known CVEs get probed faster. Run `npm audit` (or `dotnet list package --vulnerable` in .NET) in CI, merge Dependabot security updates quickly, and keep lockfiles fresh.
- **4. Treat public Issues as untrusted input**: Manage issues cleanly with clear labels, never ask users to paste tokens/logs with credentials in public threads, and add a `SECURITY.md` with private vulnerability reporting enabled so researchers have a safe way to contact you instead of filing a public exploit issue.
- **5. Protect yourself personally after breaches like Woolworths**: Use a password manager with unique passwords everywhere, turn on phishing-resistant MFA (passkeys or authenticator apps, not SMS where possible), and treat any unexpected "urgent account" email or text — especially right after a headline breach or outage — as phishing until proven otherwise.

You do not need a 50-person security operations center to be a hard target. Most real-world compromises still succeed on basic hygiene gaps. Close the boring holes first, keep your dependencies moving, and treat every public repo as if automated scanners are reading every commit — because in 2026, they are.

## 📚 References

- [Woolworths Group — Information for Customers on Cyber Incident (Dec 2026)](https://www.woolworthsgroup.com.au/au/en/our-newsroom/media-releases/latest-news/2026/woolworths-group-cyber-incident.html)
- [The Guardian — Hacked Personal Data of 10m Woolworths Customers Offered for Sale on Dark Web](https://www.theguardian.com/business/2026/dec/07/hacked-personal-data-woolworths-customers-offered-for-sale-on-dark-web-ntwnfb)
- [Microsoft Security Blog — High-Volume Phishing Campaign Uses Microsoft 365 Outage Lures](https://www.microsoft.com/en-us/security/blog/2026/11/16/high-volume-phishing-campaign-uses-microsoft-365-outage-lures-target-multiple-industry-sectors-2/)
- [UK NCSC Annual Review 2026 — The Impact of AI on Cyber Threat](https://www.ncsc.gov.uk/collection/annual-review-2026/understanding-threat/ai-impact-cyber-threat)
- [Google Threat Intelligence Group (GTIG) — Agentic Threat Activity Crosses a Significant Threshold](https://cloud.google.com/blog/topics/threat-intelligence/agentic-threat-activity-crosses-a-significant-threshold)
- [My Previous Security Post — AI Cryptanalysis Joint Statement & Application Security Audit](https://reggiepangilinan.com/blog/ai-cryptanalysis-joint-statement-application-security-audit)
- [GitHub Docs — About Dependabot Alerts](https://docs.github.com/en/code-security/dependabot/dependabot-alerts/about-dependabot-alerts)
- [GitHub Docs — Security Hardening for GitHub Actions](https://docs.github.com/en/actions/security-for-github-actions/security-guides/security-hardening-for-github-actions)
