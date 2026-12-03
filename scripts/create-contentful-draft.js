#!/usr/bin/env node
/**
 * Contentful Draft Pusher
 *
 * Converts a Markdown blog post (with YAML frontmatter and optional local
 * images like `![Alt text](./images/diagram.jpg)`) into a Contentful Rich Text
 * Document and upserts an UNPUBLISHED draft `blogPost` entry by `slug`.
 *
 * Local images referenced via Markdown `![alt](./images/...)` are uploaded and
 * published to Contentful Media (reusing existing assets by unique filename so
 * re-runs don't create duplicates) and embedded as `embedded-asset-block` nodes.
 *
 * Usage:
 *   node scripts/create-contentful-draft.js drafts/<slug>/index.md [--dry-run] [--force]
 *
 * Required env vars (in shell, GitHub Actions secrets, or .env.local):
 *   CONTENTFUL_SPACE_ID
 *   CONTENTFUL_MANAGEMENT_TOKEN
 * Optional:
 *   CONTENTFUL_ENVIRONMENT (default: master)
 *   CONTENTFUL_LOCALE (default: en-US)
 */

const fs = require('fs')
const path = require('path')
const { createClient } = require('contentful-management')
const { BLOCKS, MARKS, INLINES } = require('@contentful/rich-text-types')

// Load .env.local if present (without overwriting existing env vars)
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

function getMimeType(filePath) {
  const ext = path.extname(filePath).toLowerCase()
  const mimeMap = {
    '.jpg': 'image/jpeg',
    '.jpeg': 'image/jpeg',
    '.png': 'image/png',
    '.webp': 'image/webp',
    '.gif': 'image/gif',
    '.svg': 'image/svg+xml',
    '.avif': 'image/avif',
  }
  return mimeMap[ext] || 'application/octet-stream'
}

// Parse simple YAML frontmatter (strings + string lists)
function parseFrontmatter(markdown) {
  const match = markdown.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n([\s\S]*)$/)
  if (!match) {
    throw new Error(
      'Markdown file must start with YAML frontmatter (--- ... ---)'
    )
  }

  const rawYaml = match[1]
  const body = match[2]
  const meta = {}
  let currentListKey = null

  for (const line of rawYaml.split(/\r?\n/)) {
    const listMatch = line.match(/^\s*-\s+(.*)$/)
    if (listMatch && currentListKey) {
      meta[currentListKey].push(listMatch[1].trim().replace(/^["']|["']$/g, ''))
      continue
    }
    const kvMatch = line.match(/^([a-zA-Z0-9_]+):\s*(.*)$/)
    if (kvMatch) {
      const key = kvMatch[1]
      const val = kvMatch[2].trim()
      if (!val) {
        meta[key] = []
        currentListKey = key
      } else {
        meta[key] = val.replace(/^["']|["']$/g, '')
        currentListKey = null
      }
    }
  }

  return { meta, body }
}

// Parse inline markdown (**bold**, *italic*, `code`, [text](url)) recursively into Contentful nodes
function parseInline(text, activeMarks = []) {
  const cleaned = text.replace(/\\\$/g, '$')
  const nodes = []
  // Match order: Markdown links (supporting nested brackets like [slug]), **bold**, *italic*, `code`
  const tokenRegex =
    /(\[((?:[^[\]]|\[[^\]]*\])+)\]\((https?:\/\/[^)]+)\)|\*\*([\s\S]+?)\*\*|\*([^*]+)\*|`([^`]+)`)/g

  let lastIndex = 0
  let match
  while ((match = tokenRegex.exec(cleaned)) !== null) {
    if (match.index > lastIndex) {
      nodes.push({
        nodeType: 'text',
        value: cleaned.slice(lastIndex, match.index),
        marks: [...activeMarks],
        data: {},
      })
    }

    if (match[2] && match[3]) {
      const rawLabel = match[2]
      const isCodeLabel =
        rawLabel.startsWith('`') &&
        rawLabel.endsWith('`') &&
        rawLabel.length > 2
      const linkMarks = isCodeLabel
        ? [...activeMarks, { type: MARKS.CODE }]
        : [...activeMarks]
      nodes.push({
        nodeType: INLINES.HYPERLINK,
        data: { uri: match[3] },
        content: [
          {
            nodeType: 'text',
            value: isCodeLabel ? rawLabel.slice(1, -1) : rawLabel,
            marks: linkMarks,
            data: {},
          },
        ],
      })
    } else if (match[4]) {
      nodes.push(
        ...parseInline(match[4], [...activeMarks, { type: MARKS.BOLD }])
      )
    } else if (match[5]) {
      nodes.push(
        ...parseInline(match[5], [...activeMarks, { type: MARKS.ITALIC }])
      )
    } else if (match[6]) {
      nodes.push({
        nodeType: 'text',
        value: match[6],
        marks: [...activeMarks, { type: MARKS.CODE }],
        data: {},
      })
    }

    lastIndex = tokenRegex.lastIndex
  }

  if (lastIndex < cleaned.length) {
    nodes.push({
      nodeType: 'text',
      value: cleaned.slice(lastIndex),
      marks: [...activeMarks],
      data: {},
    })
  }

  return nodes.length > 0
    ? nodes
    : [{ nodeType: 'text', value: '', marks: [...activeMarks], data: {} }]
}

// Guard against unparsed Markdown links leaking into Rich Text plain-text nodes
function assertNoUnparsedLinks(node) {
  const isCodeNode =
    Array.isArray(node.marks) && node.marks.some((m) => m.type === MARKS.CODE)
  if (
    node.nodeType === 'text' &&
    !isCodeNode &&
    /\]\(https?:\/\//.test(node.value || '')
  ) {
    throw new Error(
      `Unparsed Markdown link detected in text node: "${node.value}"`
    )
  }
  if (Array.isArray(node.content)) {
    for (const child of node.content) {
      assertNoUnparsedLinks(child)
    }
  }
}

function makeParagraph(text) {
  return {
    nodeType: BLOCKS.PARAGRAPH,
    data: {},
    content: parseInline(text),
  }
}

// Convert Markdown body into Contentful Rich Text Document (with async resolver for local images)
async function markdownToRichText(markdownBody, resolveLocalImage) {
  // Strip optional "## Appendix:" section before pushing to Contentful
  const stripped = markdownBody.replace(
    /\r?\n---\r?\n+## Appendix:[\s\S]*$/,
    ''
  )
  const lines = stripped.split(/\r?\n/)
  const content = []

  let i = 0
  while (i < lines.length) {
    const line = lines[i].trim()

    if (!line) {
      i++
      continue
    }

    if (line === '---') {
      content.push({ nodeType: BLOCKS.HR, data: {}, content: [] })
      i++
      continue
    }

    // Standalone Markdown image: ![alt text](./images/diagram.jpg)
    const imgMatch = line.match(/^!\[([^\]]*)\]\(([^)]+)\)$/)
    if (imgMatch) {
      const altText = imgMatch[1].trim()
      const imgSrc = imgMatch[2].trim()
      if (!imgSrc.startsWith('http://') && !imgSrc.startsWith('https://')) {
        const assetId = await resolveLocalImage(imgSrc, altText)
        content.push({
          nodeType: BLOCKS.EMBEDDED_ASSET,
          data: {
            target: {
              sys: {
                type: 'Link',
                linkType: 'Asset',
                id: assetId,
              },
            },
          },
          content: [],
        })
        i++
        continue
      }
    }

    const h2 = line.match(/^##\s+(.*)$/)
    if (h2) {
      content.push({
        nodeType: BLOCKS.HEADING_2,
        data: {},
        content: parseInline(h2[1]),
      })
      i++
      continue
    }

    const h3 = line.match(/^###\s+(.*)$/)
    if (h3) {
      content.push({
        nodeType: BLOCKS.HEADING_3,
        data: {},
        content: parseInline(h3[1]),
      })
      i++
      continue
    }

    const h4 = line.match(/^####\s+(.*)$/)
    if (h4) {
      content.push({
        nodeType: BLOCKS.HEADING_4,
        data: {},
        content: parseInline(h4[1]),
      })
      i++
      continue
    }

    if (line.startsWith('> ')) {
      const quoteLines = []
      while (i < lines.length && lines[i].trim().startsWith('> ')) {
        quoteLines.push(lines[i].trim().replace(/^>\s?/, ''))
        i++
      }
      content.push({
        nodeType: BLOCKS.QUOTE,
        data: {},
        content: [makeParagraph(quoteLines.join(' '))],
      })
      continue
    }

    if (line.startsWith('- ')) {
      const items = []
      while (i < lines.length && lines[i].trim().startsWith('- ')) {
        const itemText = lines[i].trim().replace(/^-\s+/, '')
        items.push({
          nodeType: BLOCKS.LIST_ITEM,
          data: {},
          content: [makeParagraph(itemText)],
        })
        i++
      }
      content.push({
        nodeType: BLOCKS.UL_LIST,
        data: {},
        content: items,
      })
      continue
    }

    const paraLines = []
    while (
      i < lines.length &&
      lines[i].trim() &&
      !lines[i].trim().startsWith('#') &&
      !lines[i].trim().startsWith('- ') &&
      !lines[i].trim().startsWith('> ') &&
      !lines[i].trim().match(/^!\[([^\]]*)\]\(([^)]+)\)$/) &&
      lines[i].trim() !== '---'
    ) {
      paraLines.push(lines[i].trim())
      i++
    }
    content.push(makeParagraph(paraLines.join(' ')))
  }

  const doc = {
    nodeType: BLOCKS.DOCUMENT,
    data: {},
    content,
  }
  assertNoUnparsedLinks(doc)
  return doc
}

async function uploadOrReuseAsset(
  client,
  { absImagePath, uniqueFileName, altText, locale }
) {
  const contentType = getMimeType(absImagePath)
  const fileBuffer = fs.readFileSync(absImagePath)
  const localSize = fileBuffer.length

  // Check if an asset with this unique filename already exists
  const existingAssets = await client.asset.getMany({
    query: {
      query: uniqueFileName,
      limit: 10,
    },
  })

  const matched = existingAssets.items.find(
    (asset) => asset.fields?.file?.[locale]?.fileName === uniqueFileName
  )

  if (matched) {
    const remoteSize = matched.fields?.file?.[locale]?.details?.size
    if (remoteSize === localSize) {
      // Ensure existing unchanged asset is published so RichTextRenderer can render it
      if (!matched.sys.publishedVersion) {
        await client.asset.publish({ assetId: matched.sys.id }, matched)
      }
      console.log(
        `🖼️  Reusing unchanged Contentful asset "${uniqueFileName}" (${matched.sys.id})`
      )
      return matched.sys.id
    }

    console.log(
      `🔄 Updating changed Contentful asset "${uniqueFileName}" (${matched.sys.id}: ${remoteSize ?? 'unknown'}B -> ${localSize}B)...`
    )
    const upload = await client.upload.create({}, { file: fileBuffer })
    const updated = await client.asset.update(
      { assetId: matched.sys.id },
      {
        ...matched,
        fields: {
          ...matched.fields,
          title: { [locale]: altText || uniqueFileName },
          description: { [locale]: altText || '' },
          file: {
            [locale]: {
              contentType,
              fileName: uniqueFileName,
              uploadFrom: {
                sys: {
                  type: 'Link',
                  linkType: 'Upload',
                  id: upload.sys.id,
                },
              },
            },
          },
        },
      }
    )
    const processed = await client.asset.processForAllLocales({}, updated)
    const published = await client.asset.publish(
      { assetId: processed.sys.id },
      processed
    )
    console.log(
      `✅ Replaced & re-published Contentful asset "${uniqueFileName}" (${published.sys.id})`
    )
    return published.sys.id
  }

  console.log(
    `⬆️  Uploading image "${uniqueFileName}" (${contentType}) to Contentful Media...`
  )
  const created = await client.asset.createFromFiles(
    {},
    {
      fields: {
        title: { [locale]: altText || uniqueFileName },
        description: { [locale]: altText || '' },
        file: {
          [locale]: {
            contentType,
            fileName: uniqueFileName,
            file: fileBuffer,
          },
        },
      },
    }
  )

  const processed = await client.asset.processForAllLocales({}, created)
  const published = await client.asset.publish(
    { assetId: processed.sys.id },
    processed
  )

  console.log(
    `✅ Uploaded & published Contentful asset "${uniqueFileName}" (${published.sys.id})`
  )
  return published.sys.id
}

async function main() {
  loadDotEnvLocal()

  const args = process.argv.slice(2)
  const dryRun = args.includes('--dry-run')
  const force = args.includes('--force')
  const fileArg = args.find((a) => !a.startsWith('--'))

  if (!fileArg) {
    console.error(
      'Usage: node scripts/create-contentful-draft.js <path-to-draft.md> [--dry-run] [--force]'
    )
    process.exit(1)
  }

  const absDraftPath = path.resolve(fileArg)
  const draftDir = path.dirname(absDraftPath)
  const markdown = fs.readFileSync(absDraftPath, 'utf8')
  const { meta, body } = parseFrontmatter(markdown)

  if (!meta.slug) {
    console.error('❌ Frontmatter is missing required "slug" field.')
    process.exit(1)
  }

  const locale = process.env.CONTENTFUL_LOCALE || 'en-US'
  const spaceId = process.env.CONTENTFUL_SPACE_ID
  const managementToken = process.env.CONTENTFUL_MANAGEMENT_TOKEN
  const environmentId = process.env.CONTENTFUL_ENVIRONMENT || 'master'

  let client = null
  if (!dryRun) {
    if (!spaceId || !managementToken) {
      console.error(
        '❌ Missing CONTENTFUL_SPACE_ID or CONTENTFUL_MANAGEMENT_TOKEN.'
      )
      process.exit(1)
    }

    client = createClient(
      { accessToken: managementToken },
      {
        type: 'plain',
        defaults: { spaceId, environmentId },
      }
    )

    // Check early if already published (avoid uploading images if skipping)
    const existingCheck = await client.entry.getMany({
      query: {
        content_type: 'blogPost',
        'fields.slug': meta.slug,
        limit: 1,
      },
    })
    const existingEntry = existingCheck.items[0]
    if (
      existingEntry &&
      Boolean(existingEntry.sys.publishedVersion) &&
      !force
    ) {
      console.log(
        `⏭️  Skipping "${meta.slug}": already published in Contentful (entry ${existingEntry.sys.id}). Pass --force to overwrite draft fields.`
      )
      return
    }
  }

  const resolvedImages = []
  const richTextDoc = await markdownToRichText(
    body,
    async (imgSrc, altText) => {
      const absImagePath = path.resolve(draftDir, imgSrc)
      if (!fs.existsSync(absImagePath)) {
        throw new Error(`Referenced local image not found: ${absImagePath}`)
      }
      const uniqueFileName = `${meta.slug}--${path.basename(absImagePath)}`
      resolvedImages.push({ imgSrc, uniqueFileName, altText })

      if (dryRun) {
        return `dry-run-asset-${resolvedImages.length}`
      }

      return uploadOrReuseAsset(client, {
        absImagePath,
        uniqueFileName,
        altText,
        locale,
      })
    }
  )

  let featuredAssetId = null
  let featuredUniqueName = null
  if (meta.featuredImage) {
    const absHeroPath = path.resolve(draftDir, meta.featuredImage)
    if (!fs.existsSync(absHeroPath)) {
      throw new Error(`Referenced featuredImage not found: ${absHeroPath}`)
    }
    featuredUniqueName = `${meta.slug}--${path.basename(absHeroPath)}`
    if (dryRun) {
      featuredAssetId = 'dry-run-featured-asset'
    } else {
      featuredAssetId = await uploadOrReuseAsset(client, {
        absImagePath: absHeroPath,
        uniqueFileName: featuredUniqueName,
        altText: meta.title,
        locale,
      })
    }
  }

  const fields = {
    title: { [locale]: meta.title },
    slug: { [locale]: meta.slug },
    excerpt: { [locale]: meta.excerpt },
    content: { [locale]: richTextDoc },
    publishDate: {
      [locale]: meta.publishDate || new Date().toISOString().slice(0, 10),
    },
    tags: { [locale]: Array.isArray(meta.tags) ? meta.tags : [] },
  }

  if (featuredAssetId) {
    fields.featuredImage = {
      [locale]: {
        sys: {
          type: 'Link',
          linkType: 'Asset',
          id: featuredAssetId,
        },
      },
    }
  }

  if (meta.subtitle) {
    fields.subtitle = { [locale]: meta.subtitle }
  }

  if (meta.author) {
    fields.author = { [locale]: meta.author }
  }

  if (dryRun) {
    const nodeCounts = richTextDoc.content.reduce((acc, n) => {
      acc[n.nodeType] = (acc[n.nodeType] || 0) + 1
      return acc
    }, {})
    console.log('✅ Dry run succeeded! Ready to upsert unpublished draft:')
    console.log('   Title:          ', meta.title)
    console.log('   Slug:           ', meta.slug)
    console.log('   Publish Date:   ', fields.publishDate[locale])
    console.log('   Tags:           ', fields.tags[locale].join(', '))
    console.log('   Force overwrite:', force)
    console.log('   Featured image: ', featuredUniqueName || 'none')
    console.log(
      '   Local images:   ',
      resolvedImages.map((i) => i.uniqueFileName).join(', ') || 'none'
    )
    console.log('   RichText blocks:', nodeCounts)
    return
  }

  // Upsert by slug: update unpublished draft in place (preserving Contentful-only fields like featuredImage)
  const existing = await client.entry.getMany({
    query: {
      content_type: 'blogPost',
      'fields.slug': meta.slug,
      limit: 1,
    },
  })

  let entry
  let action
  if (existing.items.length > 0) {
    const current = existing.items[0]
    const alreadyPublished = Boolean(current.sys.publishedVersion)
    const mergedFields = {
      ...current.fields,
      ...fields,
    }
    entry = await client.entry.update(
      { entryId: current.sys.id },
      {
        sys: current.sys,
        fields: mergedFields,
      }
    )
    action = alreadyPublished
      ? 'Updated draft fields on published Contentful entry (--force; not re-published)'
      : 'Updated existing Contentful draft entry (not auto-published)'
  } else {
    entry = await client.entry.create({ contentTypeId: 'blogPost' }, { fields })
    action = 'Created new unpublished draft in Contentful'
  }

  console.log(`✅ ${action}!`)
  console.log(`   Entry ID: ${entry.sys.id}`)
  console.log(
    `   Review in Contentful: https://app.contentful.com/spaces/${spaceId}/entries/${entry.sys.id}`
  )
}

main().catch((err) => {
  console.error('❌ Failed to upsert Contentful draft:', err.message || err)
  process.exit(1)
})
