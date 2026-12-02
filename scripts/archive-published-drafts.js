#!/usr/bin/env node
/**
 * Archive Published Drafts
 *
 * Scans `drafts/**\/*.md`, checks Contentful for matching `blogPost` entries by
 * `slug`, and moves any published draft out of `drafts/` into `published/`.
 *
 * Supports both per-post folders (`drafts/<slug>/index.md` + `images/` ->
 * moves the entire `drafts/<slug>/` folder to `published/<slug>/`) and flat
 * Markdown files (`drafts/<file>.md` -> `published/<file>.md`).
 *
 * Usage:
 *   node scripts/archive-published-drafts.js [--dry-run]
 *
 * Required env vars (in shell, GitHub Actions secrets, or .env.local):
 *   CONTENTFUL_SPACE_ID
 *   CONTENTFUL_MANAGEMENT_TOKEN
 * Optional:
 *   CONTENTFUL_ENVIRONMENT (default: master)
 */

const fs = require('fs')
const path = require('path')
const { createClient } = require('contentful-management')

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

function collectMarkdownFiles(dir) {
  if (!fs.existsSync(dir)) return []
  const results = []
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const fullPath = path.join(dir, entry.name)
    if (entry.isDirectory()) {
      results.push(...collectMarkdownFiles(fullPath))
    } else if (entry.isFile() && entry.name.endsWith('.md')) {
      results.push(fullPath)
    }
  }
  return results
}

function extractSlug(markdown) {
  const fmMatch = markdown.match(/^---\r?\n([\s\S]*?)\r?\n---/)
  if (!fmMatch) return null
  const slugMatch = fmMatch[1].match(/^slug:\s*(.+)$/m)
  if (!slugMatch) return null
  return slugMatch[1].trim().replace(/^["']|["']$/g, '')
}

async function main() {
  loadDotEnvLocal()

  const dryRun = process.argv.includes('--dry-run')
  const draftsDir = path.resolve(process.cwd(), 'drafts')
  const publishedDir = path.resolve(process.cwd(), 'published')
  const draftFiles = collectMarkdownFiles(draftsDir)

  if (draftFiles.length === 0) {
    console.log('ℹ️  No Markdown files found in drafts/. Nothing to archive.')
    return
  }

  const spaceId = process.env.CONTENTFUL_SPACE_ID
  const managementToken = process.env.CONTENTFUL_MANAGEMENT_TOKEN
  const environmentId = process.env.CONTENTFUL_ENVIRONMENT || 'master'

  if (!spaceId || !managementToken) {
    if (dryRun) {
      console.log(
        `✅ Dry run: found ${draftFiles.length} draft file(s) in drafts/ (skipping Contentful lookup without credentials).`
      )
      return
    }
    console.error(
      '❌ Missing CONTENTFUL_SPACE_ID or CONTENTFUL_MANAGEMENT_TOKEN.'
    )
    process.exit(1)
  }

  const client = createClient(
    { accessToken: managementToken },
    {
      type: 'plain',
      defaults: { spaceId, environmentId },
    }
  )

  let movedCount = 0

  for (const filePath of draftFiles) {
    if (!fs.existsSync(filePath)) continue // Already moved with its parent folder

    const relPath = path.relative(draftsDir, filePath)
    const content = fs.readFileSync(filePath, 'utf8')
    const slug = extractSlug(content)

    if (!slug) {
      console.log(`⚠️  Skipping drafts/${relPath}: no "slug" in frontmatter.`)
      continue
    }

    const res = await client.entry.getMany({
      query: {
        content_type: 'blogPost',
        'fields.slug': slug,
        limit: 1,
      },
    })

    const entry = res.items[0]
    const isPublished = Boolean(entry && entry.sys.publishedVersion)

    if (!isPublished) {
      console.log(
        `📝 Keeping drafts/${relPath} (slug "${slug}" is not published yet).`
      )
      continue
    }

    // If the post lives in its own folder (e.g. drafts/<slug>/index.md), move the whole folder
    const isFolderPost =
      path.basename(filePath) === 'index.md' &&
      path.dirname(filePath) !== draftsDir

    if (isFolderPost) {
      const postFolder = path.dirname(filePath)
      const relFolder = path.relative(draftsDir, postFolder)
      const targetFolder = path.join(publishedDir, relFolder)

      if (dryRun) {
        console.log(
          `📦 [dry-run] Would move folder drafts/${relFolder}/ → published/${relFolder}/`
        )
      } else {
        fs.mkdirSync(path.dirname(targetFolder), { recursive: true })
        fs.renameSync(postFolder, targetFolder)
        console.log(
          `📦 Archived folder drafts/${relFolder}/ → published/${relFolder}/`
        )
      }
    } else {
      const targetPath = path.join(publishedDir, relPath)
      if (dryRun) {
        console.log(
          `📦 [dry-run] Would move drafts/${relPath} → published/${relPath}`
        )
      } else {
        fs.mkdirSync(path.dirname(targetPath), { recursive: true })
        fs.renameSync(filePath, targetPath)
        console.log(`📦 Archived drafts/${relPath} → published/${relPath}`)
      }
    }
    movedCount++
  }

  console.log(
    movedCount > 0
      ? `✅ Archived ${movedCount} published draft(s) to published/.`
      : '✅ All files in drafts/ are still unpublished.'
  )
}

main().catch((err) => {
  console.error('❌ Failed to archive published drafts:', err.message || err)
  process.exit(1)
})
