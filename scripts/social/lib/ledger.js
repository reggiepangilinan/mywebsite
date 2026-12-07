/**
 * Idempotent JSON ledger for social syndication (data/social-syndication.json).
 * Tracks which blog post slugs have been posted to each platform so posts are
 * never duplicated across runs and new platforms can backfill independently.
 */
const fs = require('fs')
const path = require('path')

const DEFAULT_LEDGER_PATH = path.resolve(
  process.cwd(),
  'data/social-syndication.json'
)

function loadLedger(ledgerPath = DEFAULT_LEDGER_PATH) {
  if (!fs.existsSync(ledgerPath)) {
    return { version: 1, posts: {} }
  }
  const raw = fs.readFileSync(ledgerPath, 'utf8')
  const parsed = JSON.parse(raw)
  return {
    version: parsed.version || 1,
    posts: parsed.posts && typeof parsed.posts === 'object' ? parsed.posts : {},
  }
}

function hasPosted(ledger, slug, platformId) {
  return Boolean(ledger.posts?.[slug]?.[platformId]?.postId)
}

function recordPost(ledger, slug, platformId, record) {
  if (!ledger.posts[slug]) {
    ledger.posts[slug] = {}
  }
  ledger.posts[slug][platformId] = {
    postId: String(record.postId),
    permalink: record.permalink || null,
    postedAt: record.postedAt || new Date().toISOString(),
  }
}

function saveLedger(ledger, ledgerPath = DEFAULT_LEDGER_PATH) {
  const sortedPosts = {}
  for (const slug of Object.keys(ledger.posts).sort()) {
    const platforms = ledger.posts[slug]
    const sortedPlatforms = {}
    for (const platformId of Object.keys(platforms).sort()) {
      sortedPlatforms[platformId] = platforms[platformId]
    }
    sortedPosts[slug] = sortedPlatforms
  }

  const output = {
    version: ledger.version || 1,
    posts: sortedPosts,
  }

  fs.mkdirSync(path.dirname(ledgerPath), { recursive: true })
  fs.writeFileSync(ledgerPath, `${JSON.stringify(output, null, 2)}\n`, 'utf8')
}

module.exports = {
  DEFAULT_LEDGER_PATH,
  loadLedger,
  hasPosted,
  recordPost,
  saveLedger,
}
