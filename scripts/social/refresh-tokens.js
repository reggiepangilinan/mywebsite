#!/usr/bin/env node
/**
 * Refreshes 60-day long-lived Meta access tokens for Instagram and Threads.
 *
 * When GITHUB_OUTPUT is set (inside GitHub Actions), masks refreshed tokens
 * via ::add-mask:: and writes them to GITHUB_OUTPUT so the workflow can persist
 * them via `gh secret set` without ever printing raw tokens to logs.
 */
const fs = require('fs')
const { loadDotEnvLocal } = require('./lib/site-config')

async function refreshToken(label, url) {
  const res = await fetch(url)
  const text = await res.text()
  let data = {}
  try {
    data = text ? JSON.parse(text) : {}
  } catch {
    data = {}
  }

  if (!res.ok || !data.access_token) {
    const errMsg =
      data.error?.message || data.error_message || `HTTP ${res.status}`
    throw new Error(`${label} token refresh failed: ${errMsg}`)
  }

  return {
    accessToken: data.access_token,
    expiresInDays: data.expires_in
      ? Math.round(Number(data.expires_in) / 86400)
      : 60,
  }
}

function writeGithubOutput(key, value) {
  if (!process.env.GITHUB_OUTPUT) return
  console.log(`::add-mask::${value}`)
  fs.appendFileSync(process.env.GITHUB_OUTPUT, `${key}=${value}\n`, 'utf8')
}

async function main() {
  loadDotEnvLocal()

  let refreshedAny = false
  let failedAny = false

  const igToken = process.env.INSTAGRAM_ACCESS_TOKEN?.trim()
  if (igToken && igToken.startsWith('IGA')) {
    try {
      const url = new URL('https://graph.instagram.com/refresh_access_token')
      url.searchParams.set('grant_type', 'ig_refresh_token')
      url.searchParams.set('access_token', igToken)
      const { accessToken, expiresInDays } = await refreshToken(
        'Instagram',
        url.toString()
      )
      writeGithubOutput('instagram_token', accessToken)
      console.log(
        `✅ Instagram long-lived token refreshed (valid for ~${expiresInDays} days).`
      )
      refreshedAny = true
    } catch (err) {
      failedAny = true
      console.error(`❌ ${err.message}`)
    }
  } else if (igToken) {
    console.log(
      'ℹ️  INSTAGRAM_ACCESS_TOKEN is a Unified Login / System-User token (never expires) — skipping refresh.'
    )
  } else {
    console.log(
      '⏭️  INSTAGRAM_ACCESS_TOKEN not set — skipping Instagram refresh.'
    )
  }

  if (process.env.THREADS_ACCESS_TOKEN?.trim()) {
    try {
      const url = new URL('https://graph.threads.net/refresh_access_token')
      url.searchParams.set('grant_type', 'th_refresh_token')
      url.searchParams.set(
        'access_token',
        process.env.THREADS_ACCESS_TOKEN.trim()
      )
      const { accessToken, expiresInDays } = await refreshToken(
        'Threads',
        url.toString()
      )
      writeGithubOutput('threads_token', accessToken)
      console.log(
        `✅ Threads long-lived token refreshed (valid for ~${expiresInDays} days).`
      )
      refreshedAny = true
    } catch (err) {
      failedAny = true
      console.error(`❌ ${err.message}`)
    }
  } else {
    console.log('⏭️  THREADS_ACCESS_TOKEN not set — skipping Threads refresh.')
  }

  if (!refreshedAny && !failedAny) {
    console.log('ℹ️  No Meta social tokens configured yet.')
  }

  if (failedAny) {
    process.exitCode = 1
  }
}

main().catch((err) => {
  console.error('❌ Token refresh script failed:', err.message || err)
  process.exit(1)
})
