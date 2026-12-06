/**
 * Reads SITE_CONFIG.url from src/config/site.ts (or SITE_URL env var)
 * so scripts never hardcode personal domains or metadata.
 */
const fs = require('fs')
const path = require('path')

function getSiteUrl() {
  if (process.env.SITE_URL) {
    return process.env.SITE_URL.trim().replace(/\/+$/, '')
  }

  const siteConfigPath = path.resolve(process.cwd(), 'src/config/site.ts')
  if (fs.existsSync(siteConfigPath)) {
    const content = fs.readFileSync(siteConfigPath, 'utf8')
    const match = content.match(/url:\s*['"]([^'"]+)['"]/)
    if (match && match[1]) {
      return match[1].trim().replace(/\/+$/, '')
    }
  }

  throw new Error(
    'Unable to resolve site URL from SITE_URL env var or src/config/site.ts'
  )
}

function loadDotEnvLocal() {
  const envPath = path.resolve(process.cwd(), '.env.local')
  if (!fs.existsSync(envPath)) return
  const lines = fs.readFileSync(envPath, 'utf8').split(/\r?\n/)
  for (const line of lines) {
    const trimmed = line.trim()
    if (!trimmed || trimmed.startsWith('#')) continue
    const eqIndex = trimmed.indexOf('=')
    if (eqIndex === -1) continue
    const key = trimmed.slice(0, eqIndex).trim()
    const rawVal = trimmed.slice(eqIndex + 1).trim()
    const value = rawVal.replace(/^["']|["']$/g, '')
    if (!process.env[key]) {
      process.env[key] = value
    }
  }
}

module.exports = {
  getSiteUrl,
  loadDotEnvLocal,
}
