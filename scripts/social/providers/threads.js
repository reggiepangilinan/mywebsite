/**
 * Threads provider using Meta's official Threads Publishing API
 * (graph.threads.net/v1.0).
 *
 * Required env vars:
 *   THREADS_USER_ID
 *   THREADS_ACCESS_TOKEN
 */
const { buildThreadsPayload } = require('../lib/captions')

const THREADS_BASE_URL = 'https://graph.threads.net/v1.0'
const POLL_INTERVAL_MS = 5000
const MAX_POLL_ATTEMPTS = 12

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

async function threadsFetchJson(url, options = {}) {
  const res = await fetch(url, options)
  const text = await res.text()
  let data = {}
  try {
    data = text ? JSON.parse(text) : {}
  } catch {
    data = { raw: text }
  }

  if (!res.ok || data.error || data.error_message) {
    const errMsg =
      data.error?.error_user_msg ||
      data.error?.message ||
      data.error_message ||
      `HTTP ${res.status}`
    const errCode = data.error?.code || data.code
    const codeSuffix = errCode ? ` (code ${errCode})` : ''
    throw new Error(`Threads API error${codeSuffix}: ${errMsg}`)
  }

  return data
}

const threadsProvider = {
  id: 'threads',
  label: 'Threads',

  isConfigured(env = process.env) {
    return Boolean(
      env.THREADS_USER_ID?.trim() && env.THREADS_ACCESS_TOKEN?.trim()
    )
  },

  validatePost(post) {
    if (!post.imageUrlJpeg) {
      return {
        ok: false,
        reason: 'Missing featuredImage URL for Threads IMAGE post',
      }
    }
    return { ok: true }
  },

  preview(post) {
    const { text, topicTag } = buildThreadsPayload(post)
    return {
      imageUrl: post.imageUrlJpeg,
      text,
      utf8Bytes: Buffer.byteLength(text, 'utf8'),
      topicTag,
      altText: post.imageAlt,
    }
  },

  async publish(post, env = process.env) {
    const userId = env.THREADS_USER_ID.trim()
    const accessToken = env.THREADS_ACCESS_TOKEN.trim()
    const { text, topicTag } = buildThreadsPayload(post)

    // Step 1: Create IMAGE media container
    const createParams = new URLSearchParams({
      media_type: 'IMAGE',
      image_url: post.imageUrlJpeg,
      text,
      access_token: accessToken,
    })
    if (post.imageAlt) {
      createParams.set('alt_text', post.imageAlt.slice(0, 1000))
    }
    if (topicTag) {
      createParams.set('topic_tag', topicTag)
    }

    const created = await threadsFetchJson(
      `${THREADS_BASE_URL}/${userId}/threads`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: createParams.toString(),
      }
    )

    const creationId = created.id
    if (!creationId) {
      throw new Error('Threads API did not return a media container id')
    }

    // Step 2: Poll container status until FINISHED
    let ready = false
    for (let attempt = 1; attempt <= MAX_POLL_ATTEMPTS; attempt++) {
      await sleep(POLL_INTERVAL_MS)
      const statusUrl = new URL(`${THREADS_BASE_URL}/${creationId}`)
      statusUrl.searchParams.set('fields', 'status,error_message')
      statusUrl.searchParams.set('access_token', accessToken)

      const statusData = await threadsFetchJson(statusUrl.toString())
      const status = statusData.status

      if (status === 'FINISHED' || status === 'PUBLISHED') {
        ready = true
        break
      }
      if (status === 'ERROR' || status === 'EXPIRED') {
        const detail = statusData.error_message
          ? ` (${statusData.error_message})`
          : ''
        throw new Error(
          `Threads container ${creationId} failed with status: ${status}${detail}`
        )
      }
    }

    if (!ready) {
      throw new Error(
        `Threads container ${creationId} did not finish processing within ${(POLL_INTERVAL_MS * MAX_POLL_ATTEMPTS) / 1000}s`
      )
    }

    // Step 3: Publish container
    const publishParams = new URLSearchParams({
      creation_id: creationId,
      access_token: accessToken,
    })
    const published = await threadsFetchJson(
      `${THREADS_BASE_URL}/${userId}/threads_publish`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: publishParams.toString(),
      }
    )

    const postId = published.id
    if (!postId) {
      throw new Error('Threads API did not return a published media id')
    }

    // Step 4: Best-effort permalink lookup
    let permalink = null
    try {
      const permalinkUrl = new URL(`${THREADS_BASE_URL}/${postId}`)
      permalinkUrl.searchParams.set('fields', 'permalink')
      permalinkUrl.searchParams.set('access_token', accessToken)
      const meta = await threadsFetchJson(permalinkUrl.toString())
      permalink = meta.permalink || null
    } catch {
      // Non-fatal: post is already live
    }

    return { postId, permalink }
  },
}

module.exports = threadsProvider
