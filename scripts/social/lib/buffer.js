/**
 * Buffer GraphQL API + Upload Service client.
 *
 * Docs:
 *   - GraphQL endpoint: https://api.buffer.com
 *   - Media upload endpoint: https://uploads.buffer.com/uploads/url
 *
 * Required env var:
 *   BUFFER_API_KEY (Personal API key from https://publish.buffer.com/settings/api
 *                   with posts:write, assets:write, and assets:read scopes)
 */

const BUFFER_GRAPHQL_URL = 'https://api.buffer.com'
const BUFFER_UPLOAD_URL = 'https://uploads.buffer.com/uploads/url'
const POLL_MAX_ATTEMPTS = 8

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

async function bufferGraphQL(apiKey, query, variables = {}) {
  const res = await fetch(BUFFER_GRAPHQL_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({ query, variables }),
  })

  const text = await res.text()
  let payload = {}
  try {
    payload = text ? JSON.parse(text) : {}
  } catch {
    throw new Error(
      `Buffer API returned non-JSON response (HTTP ${res.status})`
    )
  }

  if (!res.ok) {
    const msg =
      payload.errors?.[0]?.message || payload.error || `HTTP ${res.status}`
    throw new Error(`Buffer API error (${res.status}): ${msg}`)
  }

  if (Array.isArray(payload.errors) && payload.errors.length > 0) {
    throw new Error(
      `Buffer GraphQL error: ${payload.errors.map((e) => e.message).join('; ')}`
    )
  }

  return payload.data
}

/**
 * Lists all organizations accessible to the personal API key.
 */
async function getOrganizations(apiKey) {
  const data = await bufferGraphQL(
    apiKey,
    `query GetOrganizations {
      account {
        organizations {
          id
          name
        }
      }
    }`
  )
  return data?.account?.organizations || []
}

/**
 * Lists all connected social channels for a Buffer organization.
 */
async function getChannels(apiKey, organizationId) {
  const data = await bufferGraphQL(
    apiKey,
    `query GetChannels($organizationId: OrganizationId!) {
      channels(input: { organizationId: $organizationId }) {
        id
        name
        service
        type
      }
    }`,
    { organizationId }
  )
  return data?.channels || []
}

/**
 * Polls Buffer's assets query until an uploaded asset reaches status === 'ready'.
 */
async function waitForAssetReady(apiKey, organizationId, assetId) {
  let delayMs = 5000
  for (let attempt = 1; attempt <= POLL_MAX_ATTEMPTS; attempt++) {
    await sleep(delayMs)
    const data = await bufferGraphQL(
      apiKey,
      `query GetAssets($organizationId: OrganizationId!, $ids: [AssetId!]!) {
        assets(input: { organizationId: $organizationId, ids: $ids }) {
          edges {
            node {
              id
              status
              type
            }
          }
        }
      }`,
      { organizationId, ids: [assetId] }
    )

    const node = data?.assets?.edges?.[0]?.node
    if (!node) {
      throw new Error(`Buffer asset ${assetId} not found during status polling`)
    }
    if (node.status === 'ready') {
      return node
    }
    if (node.status === 'failed') {
      throw new Error(`Buffer asset ${assetId} failed processing`)
    }
    delayMs = Math.min(delayMs * 2, 30000)
  }

  throw new Error(`Buffer asset ${assetId} did not become ready in time`)
}

/**
 * Uploads a public image URL into Buffer's media storage and returns its reusable asset ID.
 */
async function uploadImageFromUrl(apiKey, organizationId, imageUrl, filename) {
  const res = await fetch(BUFFER_UPLOAD_URL, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
      Prefer: 'wait=30',
    },
    body: JSON.stringify({
      url: imageUrl,
      metadata: {
        name: filename,
        organizationId,
      },
    }),
  })

  const bodyText = await res.text()
  let parsed = {}
  try {
    parsed = bodyText ? JSON.parse(bodyText) : {}
  } catch {
    parsed = { message: bodyText }
  }

  if (res.status !== 200 && res.status !== 201 && res.status !== 202) {
    const detail = parsed.error || parsed.message || `HTTP ${res.status}`
    throw new Error(`Buffer media upload failed (${res.status}): ${detail}`)
  }

  const assetId = parsed.id
  if (!assetId) {
    throw new Error('Buffer media upload did not return an asset id')
  }

  if (parsed.status !== 'ready') {
    await waitForAssetReady(apiKey, organizationId, assetId)
  }

  return assetId
}

/**
 * Creates/publishes a post on a single Buffer channel.
 */
async function createPost(
  apiKey,
  { channelId, service, channelType, text, mode = 'shareNow', assetId, altText }
) {
  // Instagram personal profiles only support notification scheduling in Buffer;
  // Creator/Business IG accounts and all other networks support automatic publishing.
  const schedulingType =
    service === 'instagram' && channelType === 'profile'
      ? 'notification'
      : 'automatic'

  const input = {
    channelId,
    text,
    schedulingType,
    mode,
  }

  if (assetId) {
    const imageInput = { id: assetId }
    if (altText) {
      imageInput.metadata = { altText: String(altText).slice(0, 1000) }
    }
    input.assets = [{ image: imageInput }]
  }

  if (service === 'instagram') {
    input.metadata = {
      instagram: {
        type: 'post',
        shouldShareToFeed: true,
      },
    }
  }

  const data = await bufferGraphQL(
    apiKey,
    `mutation CreatePost($input: CreatePostInput!) {
      createPost(input: $input) {
        __typename
        ... on PostActionSuccess {
          post {
            id
            status
            dueAt
          }
        }
        ... on MutationError {
          message
        }
      }
    }`,
    { input }
  )

  const result = data?.createPost
  if (!result) {
    throw new Error('Buffer createPost returned an empty response')
  }

  if (result.__typename !== 'PostActionSuccess' || !result.post?.id) {
    throw new Error(
      `Buffer createPost rejected (${result.__typename || 'Error'}): ${result.message || 'Unknown error'}`
    )
  }

  return {
    postId: result.post.id,
    status: result.post.status || null,
    dueAt: result.post.dueAt || null,
    schedulingType,
  }
}

module.exports = {
  getOrganizations,
  getChannels,
  uploadImageFromUrl,
  createPost,
}
