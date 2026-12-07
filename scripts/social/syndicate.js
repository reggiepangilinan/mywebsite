#!/usr/bin/env node
/**
 * Buffer Social Syndication Orchestrator
 *
 * Fetches published blog posts from Contentful, auto-discovers your connected
 * Buffer channels (Instagram, Threads, X/Twitter, LinkedIn, Bluesky, etc.),
 * uploads each post's hero poster once to Buffer, and publishes any unsyndicated
 * posts with idempotent tracking in data/social-syndication.json.
 *
 * Usage:
 *   node scripts/social/syndicate.js [options]
 *
 * Options:
 *   --dry-run                       Preview posts & captions without calling Buffer or writing ledger
 *   --services=instagram,threads,x  Comma-separated Buffer services to target (default: all connected)
 *   --mode=shareNow|addToQueue      Buffer ShareMode (default: shareNow)
 *   --limit=<N>                     Max blog posts to process in this run (default: 20)
 *   --delay-seconds=<N>             Pause between posts during batch runs (default: 45)
 *   --slug=<slug>                   Syndicate only a specific blog post slug
 *   --order=oldest|newest           Backfill order (default: oldest, so newest lands on top)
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
const { buildCaptionForService } = require('./lib/captions')
const {
  getOrganizations,
  getChannels,
  uploadImageFromUrl,
  createPost,
} = require('./lib/buffer')

const SERVICE_ALIASES = {
  x: 'twitter',
  ig: 'instagram',
}

function normalizeServiceName(raw) {
  const cleaned = String(raw || '')
    .trim()
    .toLowerCase()
  return SERVICE_ALIASES[cleaned] || cleaned
}

function parseArgs(argv) {
  const args = {
    dryRun: false,
    services: [],
    mode: 'shareNow',
    limit: 20,
    delaySeconds: 45,
    slug: '',
    order: 'oldest',
  }

  for (const raw of argv.slice(2)) {
    if (raw === '--dry-run') {
      args.dryRun = true
    } else if (raw.startsWith('--services=')) {
      const val = raw.slice('--services='.length).trim()
      if (val) {
        args.services = val.split(',').map(normalizeServiceName).filter(Boolean)
      }
    } else if (raw.startsWith('--mode=')) {
      const val = raw.slice('--mode='.length).trim()
      if (val === 'shareNow' || val === 'addToQueue' || val === 'shareNext') {
        args.mode = val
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

  if (args.services.length === 0 && process.env.BUFFER_SERVICES) {
    args.services = process.env.BUFFER_SERVICES.split(',')
      .map(normalizeServiceName)
      .filter(Boolean)
  }

  return args
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

async function resolveTargetChannels(apiKey, requestedServices, dryRun) {
  if (!apiKey) {
    if (!dryRun) return { organizationId: null, channels: [] }
    // Preview default channels during zero-secret local dry runs
    const previewServices =
      requestedServices.length > 0
        ? requestedServices
        : ['instagram', 'threads', 'twitter']
    return {
      organizationId: 'dry-run-org',
      channels: previewServices.map((service) => ({
        id: `dry-run-${service}`,
        name: `${service} (preview)`,
        service,
        type: 'business',
      })),
    }
  }

  const orgs = await getOrganizations(apiKey)
  if (orgs.length === 0) {
    throw new Error('No Buffer organizations found for this BUFFER_API_KEY.')
  }

  const orgId = process.env.BUFFER_ORGANIZATION_ID?.trim() || orgs[0].id
  const allChannels = await getChannels(apiKey, orgId)

  if (allChannels.length === 0) {
    throw new Error(
      'No social channels are connected in Buffer yet. Connect Instagram, Threads, or X in Buffer first.'
    )
  }

  const filtered =
    requestedServices.length > 0
      ? allChannels.filter((ch) =>
          requestedServices.includes(normalizeServiceName(ch.service))
        )
      : allChannels

  return { organizationId: orgId, channels: filtered }
}

async function main() {
  loadDotEnvLocal()
  const args = parseArgs(process.argv)
  const apiKey = process.env.BUFFER_API_KEY?.trim() || ''
  const ledger = loadLedger()

  if (!apiKey && !args.dryRun) {
    console.log(
      'ℹ️  BUFFER_API_KEY is not configured yet — skipping live syndication.'
    )
    return
  }

  const { organizationId, channels } = await resolveTargetChannels(
    apiKey,
    args.services,
    args.dryRun
  )

  if (channels.length === 0) {
    console.log(
      'ℹ️  No matching Buffer channels found for the requested services.'
    )
    return
  }

  console.log(
    `📣 Buffer Social Syndication (${args.dryRun ? 'DRY RUN' : 'LIVE'}) — channels: ${channels.map((c) => `${c.service}:${c.name}`).join(', ')} | mode: ${args.mode} | order: ${args.order} | limit: ${args.limit}`
  )

  let posts = []
  try {
    posts = await fetchPublishedPosts({ order: args.order })
  } catch (err) {
    if (args.dryRun) {
      console.log(
        `ℹ️  Could not reach live blog index (${err.message}) — using local published/*/index.md fallback for dry run.`
      )
      posts = loadLocalPublishedPostsFallback({ order: args.order })
    } else {
      throw err
    }
  }

  if (args.slug) {
    posts = posts.filter((p) => p.slug === args.slug)
    if (posts.length === 0) {
      throw new Error(`No published post found matching slug "${args.slug}".`)
    }
  }

  const pendingPosts = posts.filter((post) =>
    channels.some(
      (ch) => !hasPosted(ledger, post.slug, normalizeServiceName(ch.service))
    )
  )

  if (pendingPosts.length === 0) {
    console.log(
      '✅ All published posts are already syndicated to every connected Buffer channel.'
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

    const targetChannelsForPost = channels.filter(
      (ch) => !hasPosted(ledger, post.slug, normalizeServiceName(ch.service))
    )

    if (targetChannelsForPost.length === 0) {
      console.log('  ✓ Already syndicated to all target channels.')
      continue
    }

    // Cache uploaded Buffer asset IDs per image URL for this post
    // (Instagram uses 1080x1080 square matte; X/Threads/others share 16:9 landscape)
    const uploadedAssetsByUrl = new Map()
    let publishedAnyForPost = false

    for (const channel of targetChannelsForPost) {
      const serviceKey = normalizeServiceName(channel.service)
      const caption = buildCaptionForService(serviceKey, post)
      const targetImageUrl =
        serviceKey === 'instagram'
          ? post.imageUrlSquareJpeg || post.imageUrlJpeg
          : post.imageUrlJpeg

      if (serviceKey === 'instagram' && !targetImageUrl) {
        console.warn(
          `  ⚠️  ${channel.service} (${channel.name}): skipped (Instagram requires a hero image)`
        )
        continue
      }

      if (args.dryRun) {
        console.log(`  🔍 [dry-run] ${channel.service} (${channel.name}):`)
        console.log(`     image: ${targetImageUrl || '(none)'}`)
        console.log(
          `     length: ${caption.length} chars / ${Buffer.byteLength(caption, 'utf8')} UTF-8 bytes`
        )
        console.log(`     copy: ${caption.replace(/\n/g, ' ↵ ')}`)
        continue
      }

      let assetId = null
      if (targetImageUrl) {
        if (uploadedAssetsByUrl.has(targetImageUrl)) {
          assetId = uploadedAssetsByUrl.get(targetImageUrl)
        } else {
          try {
            const variant = serviceKey === 'instagram' ? 'square' : 'landscape'
            console.log(`  🖼️  Uploading ${variant} hero image to Buffer...`)
            assetId = await uploadImageFromUrl(
              apiKey,
              organizationId,
              targetImageUrl,
              `${post.slug}-hero-${variant}.jpg`
            )
            uploadedAssetsByUrl.set(targetImageUrl, assetId)
            console.log(`  ✅ Uploaded Buffer asset (${variant}): ${assetId}`)
          } catch (err) {
            failureCount++
            console.error(
              `  ❌ ${channel.service} image upload failed: ${err.message || err}`
            )
            continue
          }
        }
      }

      try {
        console.log(
          `  🚀 Publishing to ${channel.service} (${channel.name})...`
        )
        const result = await createPost(apiKey, {
          channelId: channel.id,
          service: serviceKey,
          channelType: channel.type,
          text: caption,
          mode: args.mode,
          assetId,
          altText: post.imageAlt,
        })

        recordPost(ledger, post.slug, serviceKey, {
          postId: result.postId,
          permalink: null,
        })
        saveLedger(ledger)
        successCount++
        publishedAnyForPost = true
        console.log(
          `  ✅ ${channel.service}: created in Buffer (id=${result.postId}, status=${result.status || 'ok'}, scheduling=${result.schedulingType})`
        )
      } catch (err) {
        failureCount++
        console.error(
          `  ❌ ${channel.service} (${channel.name}): ${err.message || err}`
        )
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
