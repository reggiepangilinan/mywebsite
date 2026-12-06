#!/usr/bin/env node
/**
 * Social Syndication Orchestrator
 *
 * Fetches published blog posts from Contentful, checks data/social-syndication.json,
 * and publishes any unsyndicated posts to configured social providers (Instagram,
 * Threads, and future platforms).
 *
 * Usage:
 *   node scripts/social/syndicate.js [options]
 *
 * Options:
 *   --dry-run                Preview posts & captions without publishing or writing ledger
 *   --platforms=ig,threads   Comma-separated provider IDs (default: all registered)
 *   --limit=<N>              Max blog posts to process in this run (default: 20)
 *   --delay-seconds=<N>      Pause between posts during batch runs (default: 45)
 *   --slug=<slug>            Syndicate only a specific blog post slug
 *   --order=oldest|newest    Backfill order (default: oldest, so newest lands on top)
 */
const { loadDotEnvLocal } = require('./lib/site-config')
const {
  fetchPublishedPosts,
  loadLocalPublishedPostsFallback,
} = require('./lib/contentful')
const {
  loadLedger,
  hasPosted,
  recordPost,
  saveLedger,
} = require('./lib/ledger')
const { getProviders } = require('./providers')

function parseArgs(argv) {
  const args = {
    dryRun: false,
    platforms: [],
    limit: 20,
    delaySeconds: 45,
    slug: '',
    order: 'oldest',
  }

  for (const raw of argv.slice(2)) {
    if (raw === '--dry-run') {
      args.dryRun = true
    } else if (raw.startsWith('--platforms=')) {
      const val = raw.slice('--platforms='.length).trim()
      if (val) {
        args.platforms = val
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean)
      }
    } else if (raw.startsWith('--limit=')) {
      const n = Number(raw.slice('--limit='.length))
      if (Number.isFinite(n) && n > 0) args.limit = Math.floor(n)
    } else if (raw.startsWith('--delay-seconds=')) {
      const n = Number(raw.slice('--delay-seconds='.length))
      if (Number.isFinite(n) && n >= 0) args.delaySeconds = Math.floor(n)
    } else if (raw.startsWith('--slug=')) {
      args.slug = raw.slice('--slug='.length).trim()
    } else if (raw.startsWith('--order=')) {
      const val = raw.slice('--order='.length).trim().toLowerCase()
      if (val === 'oldest' || val === 'newest') args.order = val
    }
  }

  if (args.platforms.length === 0 && process.env.SOCIAL_PLATFORMS) {
    args.platforms = process.env.SOCIAL_PLATFORMS.split(',')
      .map((s) => s.trim())
      .filter(Boolean)
  }

  return args
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

async function main() {
  loadDotEnvLocal()
  const args = parseArgs(process.argv)
  const providers = getProviders(args.platforms)
  const ledger = loadLedger()

  console.log(
    `📣 Social Syndication (${args.dryRun ? 'DRY RUN' : 'LIVE'}) — platforms: ${providers.map((p) => p.id).join(', ')} | order: ${args.order} | limit: ${args.limit}`
  )

  const configuredProviders = args.dryRun
    ? providers
    : providers.filter((p) => {
        if (p.isConfigured(process.env)) return true
        console.log(
          `⏭️  Skipping ${p.label}: credentials not configured in environment.`
        )
        return false
      })

  if (configuredProviders.length === 0) {
    console.log(
      'ℹ️  No social providers are configured yet. Add platform secrets to enable live publishing.'
    )
    return
  }

  let posts = await fetchPublishedPosts({ order: args.order })
  if (!posts) {
    if (args.dryRun) {
      console.log(
        'ℹ️  Contentful credentials not set — using local published/*/index.md fallback for dry run.'
      )
      posts = loadLocalPublishedPostsFallback({ order: args.order })
    } else {
      console.log(
        'ℹ️  CONTENTFUL_SPACE_ID / CONTENTFUL_ACCESS_TOKEN not configured — skipping live syndication.'
      )
      return
    }
  }

  if (args.slug) {
    posts = posts.filter((p) => p.slug === args.slug)
    if (posts.length === 0) {
      throw new Error(`No published post found matching slug "${args.slug}".`)
    }
  }

  // Filter to posts that still need at least one target platform
  const pendingPosts = posts.filter((post) =>
    configuredProviders.some((p) => !hasPosted(ledger, post.slug, p.id))
  )

  if (pendingPosts.length === 0) {
    console.log(
      '✅ All published posts are already syndicated to target platforms.'
    )
    return
  }

  const batch = pendingPosts.slice(0, args.limit)
  console.log(
    `📋 Found ${pendingPosts.length} unsyndicated post(s); processing ${batch.length} in this run.`
  )

  let successCount = 0
  let failureCount = 0

  for (let i = 0; i < batch.length; i++) {
    const post = batch[i]
    console.log(
      `\n─── [${i + 1}/${batch.length}] ${post.slug} (${post.publishDate}) ───`
    )

    let publishedAnyForPost = false

    for (const provider of configuredProviders) {
      if (hasPosted(ledger, post.slug, provider.id)) {
        console.log(`  ✓ ${provider.label}: already posted (skipping)`)
        continue
      }

      const validation = provider.validatePost(post)
      if (!validation.ok) {
        console.warn(`  ⚠️  ${provider.label}: skipped (${validation.reason})`)
        continue
      }

      if (args.dryRun) {
        const preview = provider.preview(post)
        console.log(`  🔍 [dry-run] ${provider.label}:`)
        console.log(`     image: ${preview.imageUrl}`)
        if (preview.topicTag) {
          console.log(`     topic_tag: ${preview.topicTag}`)
        }
        if (typeof preview.utf8Bytes === 'number') {
          console.log(`     utf8Bytes: ${preview.utf8Bytes}/500`)
        }
        const textPreview = (preview.caption || preview.text || '').replace(
          /\n/g,
          ' ↵ '
        )
        console.log(`     copy: ${textPreview}`)
        continue
      }

      try {
        console.log(`  🚀 Publishing to ${provider.label}...`)
        const result = await provider.publish(post, process.env)
        recordPost(ledger, post.slug, provider.id, result)
        saveLedger(ledger)
        successCount++
        publishedAnyForPost = true
        console.log(
          `  ✅ ${provider.label}: published (id=${result.postId}${result.permalink ? `, url=${result.permalink}` : ''})`
        )
      } catch (err) {
        failureCount++
        console.error(`  ❌ ${provider.label}: ${err.message || err}`)
      }
    }

    if (
      !args.dryRun &&
      publishedAnyForPost &&
      i < batch.length - 1 &&
      args.delaySeconds > 0
    ) {
      console.log(`⏳ Waiting ${args.delaySeconds}s before next post...`)
      await sleep(args.delaySeconds * 1000)
    }
  }

  console.log(
    `\n🏁 Syndication complete: ${successCount} published, ${failureCount} failed${args.dryRun ? ' (dry run)' : ''}.`
  )

  if (failureCount > 0) {
    process.exitCode = 1
  }
}

main().catch((err) => {
  console.error('❌ Social syndication failed:', err.message || err)
  process.exit(1)
})
