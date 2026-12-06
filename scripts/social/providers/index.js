/**
 * Pluggable social provider registry.
 *
 * To add a new social network later (e.g. LinkedIn, X/Twitter, Bluesky, Dev.to):
 *   1. Create scripts/social/providers/<platform>.js implementing:
 *      { id, label, isConfigured(env), validatePost(post), preview(post), publish(post, env) }
 *   2. Register it in ALL_PROVIDERS below.
 */
const instagramProvider = require('./instagram')
const threadsProvider = require('./threads')

const ALL_PROVIDERS = [instagramProvider, threadsProvider]

function getProviders(requestedIds = []) {
  if (!requestedIds || requestedIds.length === 0) {
    return ALL_PROVIDERS
  }
  const wanted = new Set(requestedIds.map((id) => id.trim().toLowerCase()))
  const matched = ALL_PROVIDERS.filter((p) => wanted.has(p.id))
  const unknown = [...wanted].filter(
    (id) => !ALL_PROVIDERS.some((p) => p.id === id)
  )
  if (unknown.length > 0) {
    throw new Error(
      `Unknown social platform(s): ${unknown.join(', ')}. Supported: ${ALL_PROVIDERS.map((p) => p.id).join(', ')}`
    )
  }
  return matched
}

module.exports = {
  ALL_PROVIDERS,
  getProviders,
}
