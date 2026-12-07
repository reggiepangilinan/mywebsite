/**
 * Instagram provider using Meta's Instagram API with Instagram Login
 * (graph.instagram.com — works for Creator/Business accounts without a Facebook Page).
 *
 * Required env vars:
 *   INSTAGRAM_USER_ID
 *   INSTAGRAM_ACCESS_TOKEN
 * Optional:
 *   INSTAGRAM_GRAPH_VERSION (default: v25.0)
 */
const { buildInstagramCaption } = require('../lib/captions')

const DEFAULT_GRAPH_VERSION = 'v25.0'
const POLL_INTERVAL_MS = 5000
const MAX_POLL_ATTEMPTS = 12

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

function getBaseUrl(env) {
  const version = (env.INSTAGRAM_GRAPH_VERSION || DEFAULT_GRAPH_VERSION).trim()
  if (env.INSTAGRAM_API_HOST?.trim()) {
    const host = env.INSTAGRAM_API_HOST.trim()
      .replace(/^https?:\/\//, '')
      .replace(/\/+$/, '')
    return `https://${host}/${version}`
  }
  const token = (env.INSTAGRAM_ACCESS_TOKEN || '').trim()
  // Unified Login / Business System-User tokens start with "EAA" (graph.facebook.com);
  // legacy Instagram Login tokens start with "IGA" (graph.instagram.com).
  const host = token.startsWith('IGA')
    ? 'graph.instagram.com'
    : 'graph.facebook.com'
  return `https://${host}/${version}`
}

async function metaFetchJson(url, options = {}) {
  const res = await fetch(url, options)
  const text = await res.text()
  let data = {}
  try {
    data = text ? JSON.parse(text) : {}
  } catch {
    data = { raw: text }
  }

  if (!res.ok || data.error) {
    const errMsg =
      data.error?.error_user_msg ||
      data.error?.message ||
      data.error_message ||
      `HTTP ${res.status}`
    const errCode = data.error?.code ? ` (code ${data.error.code})` : ''
    throw new Error(`Instagram API error${errCode}: ${errMsg}`)
  }

  return data
}

const instagramProvider = {
  id: 'instagram',
  label: 'Instagram',

  isConfigured(env = process.env) {
    return Boolean(
      env.INSTAGRAM_USER_ID?.trim() && env.INSTAGRAM_ACCESS_TOKEN?.trim()
    )
  },

  validatePost(post) {
    if (!post.imageUrlJpeg) {
      return {
        ok: false,
        reason: 'Missing featuredImage URL (Instagram requires a JPEG image)',
      }
    }
    return { ok: true }
  },

  preview(post) {
    return {
      imageUrl: post.imageUrlJpeg,
      caption: buildInstagramCaption(post),
      altText: post.imageAlt,
    }
  },

  async publish(post, env = process.env) {
    const userId = env.INSTAGRAM_USER_ID.trim()
    const accessToken = env.INSTAGRAM_ACCESS_TOKEN.trim()
    const baseUrl = getBaseUrl(env)
    const caption = buildInstagramCaption(post)

    // Step 1: Create media container
    const createParams = new URLSearchParams({
      image_url: post.imageUrlJpeg,
      caption,
      access_token: accessToken,
    })
    if (post.imageAlt) {
      createParams.set('alt_text', post.imageAlt.slice(0, 1000))
    }

    const created = await metaFetchJson(`${baseUrl}/${userId}/media`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: createParams.toString(),
    })

    const creationId = created.id
    if (!creationId) {
      throw new Error('Instagram API did not return a media container id')
    }

    // Step 2: Poll container processing status until FINISHED
    let ready = false
    for (let attempt = 1; attempt <= MAX_POLL_ATTEMPTS; attempt++) {
      await sleep(POLL_INTERVAL_MS)
      const statusUrl = new URL(`${baseUrl}/${creationId}`)
      statusUrl.searchParams.set('fields', 'status_code')
      statusUrl.searchParams.set('access_token', accessToken)

      const statusData = await metaFetchJson(statusUrl.toString())
      const statusCode = statusData.status_code

      if (statusCode === 'FINISHED' || statusCode === 'PUBLISHED') {
        ready = true
        break
      }
      if (statusCode === 'ERROR' || statusCode === 'EXPIRED') {
        throw new Error(
          `Instagram media container ${creationId} failed with status: ${statusCode}`
        )
      }
    }

    if (!ready) {
      throw new Error(
        `Instagram media container ${creationId} did not finish processing within ${(POLL_INTERVAL_MS * MAX_POLL_ATTEMPTS) / 1000}s`
      )
    }

    // Step 3: Publish media container
    const publishParams = new URLSearchParams({
      creation_id: creationId,
      access_token: accessToken,
    })
    const published = await metaFetchJson(
      `${baseUrl}/${userId}/media_publish`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: publishParams.toString(),
      }
    )

    const postId = published.id
    if (!postId) {
      throw new Error('Instagram API did not return a published media id')
    }

    // Step 4: Best-effort permalink lookup
    let permalink = null
    try {
      const permalinkUrl = new URL(`${baseUrl}/${postId}`)
      permalinkUrl.searchParams.set('fields', 'permalink')
      permalinkUrl.searchParams.set('access_token', accessToken)
      const meta = await metaFetchJson(permalinkUrl.toString())
      permalink = meta.permalink || null
    } catch {
      // Non-fatal: post is already live
    }

    return { postId, permalink }
  },
}

module.exports = instagramProvider
