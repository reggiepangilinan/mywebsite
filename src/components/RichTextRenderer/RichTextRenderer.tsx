import {
  documentToReactComponents,
  type Options,
} from '@contentful/rich-text-react-renderer'
import {
  Document,
  BLOCKS,
  MARKS,
  INLINES,
  type Block,
  type Inline,
  type Text,
} from '@contentful/rich-text-types'
import Link from 'next/link'
import React, { ReactNode } from 'react'
import EmbeddedImage from '@/components/EmbeddedImage'
import GitHubGist from '@/components/GitHubGist'
import { SITE_CONFIG } from '@/config/site'
import styles from './RichTextRenderer.module.css'
import { isSafeHref } from '@/lib/security'
import {
  createHeadingSlug,
  extractNodePlainText,
  type RichTextNodeLike,
} from '@/lib/toc'

const SITE_HOST = new URL(SITE_CONFIG.url).hostname.replace(/^www\./, '')

function resolveInternalHref(href: string): string | null {
  const trimmed = href.trim()
  if (trimmed.startsWith('/') && !trimmed.startsWith('//')) {
    return trimmed
  }
  if (trimmed.startsWith('#')) {
    return trimmed
  }
  try {
    const parsed = new URL(trimmed)
    const host = parsed.hostname.replace(/^www\./, '')
    if (host === SITE_HOST) {
      return `${parsed.pathname}${parsed.search}${parsed.hash}` || '/'
    }
  } catch {
    // Non-URL string; treat as external/non-internal
  }
  return null
}

interface RichTextRendererProps {
  content: Document
}

interface EmbeddedAssetTarget {
  fields?: {
    title?: string
    description?: string
    file?: {
      url?: string
      fileName?: string
      contentType?: string
      details?: {
        image?: {
          width?: number
          height?: number
        }
      }
    }
  }
}

// Helper function to detect and extract GitHub Gist information from URLs or script tags
const parseGitHubGistUrl = (input: string) => {
  // Handle .js format: https://gist.github.com/username/gistId.js
  const jsGistRegex =
    /^https?:\/\/gist\.github\.com\/([^\/]+)\/([a-f0-9]+)\.js(?:\?file=([^&]+))?/i
  const jsMatch = input.match(jsGistRegex)

  if (jsMatch) {
    return {
      username: jsMatch[1],
      gistId: jsMatch[2],
      revision: null,
      file: jsMatch[3] || null,
      isGist: true as const,
    }
  }

  // Handle regular format: https://gist.github.com/username/gistId
  const gistRegex =
    /^https?:\/\/gist\.github\.com\/([^\/]+)\/([a-f0-9]+)(?:\/([a-f0-9]+))?(?:\?file=([^&]+))?/i
  const match = input.match(gistRegex)

  if (match) {
    return {
      username: match[1],
      gistId: match[2],
      revision: match[3] || null,
      file: match[4] || null,
      isGist: true as const,
    }
  }

  // Handle script tag content: <script src="https://gist.github.com/username/gistId.js"></script>
  const scriptRegex =
    /<script[^>]+src=["']https?:\/\/gist\.github\.com\/([^\/]+)\/([a-f0-9]+)\.js(?:\?file=([^&"']+))?["'][^>]*><\/script>/i
  const scriptMatch = input.match(scriptRegex)

  if (scriptMatch) {
    return {
      username: scriptMatch[1],
      gistId: scriptMatch[2],
      revision: null,
      file: scriptMatch[3] || null,
      isGist: true as const,
    }
  }

  return {
    isGist: false as const,
    gistId: '',
    username: '',
    revision: null,
    file: null,
  }
}

const renderAssetPlaceholder = (message: string) => (
  <div className={styles.embeddedImageContainer}>
    <div
      style={{
        padding: '20px',
        background: '#f5f5f5',
        borderRadius: '8px',
        textAlign: 'center' as const,
        color: '#666',
      }}
    >
      {message}
    </div>
  </div>
)

// Custom rendering options for rich text content
const renderOptions: Options = {
  renderNode: {
    [BLOCKS.PARAGRAPH]: (node: Block | Inline, children: ReactNode) => {
      // Check if this paragraph contains only a GitHub Gist link that should be embedded
      if (node.content && node.content.length === 1) {
        const child = node.content[0]

        // Case 1: Hyperlink with Gist URL
        if (child.nodeType === 'hyperlink') {
          const url = typeof child.data?.uri === 'string' ? child.data.uri : ''
          const gistInfo = parseGitHubGistUrl(url)
          const firstChild = child.content?.[0] as Text | undefined
          const linkText = firstChild?.value || ''
          const isGistEmbed =
            gistInfo.isGist &&
            (linkText === url || linkText.includes('gist.github.com'))

          if (isGistEmbed && gistInfo.gistId) {
            return (
              <div className={styles.embeddedGistContainer}>
                <GitHubGist
                  gistId={gistInfo.gistId}
                  file={gistInfo.file || undefined}
                  className={styles.embeddedGist}
                />
              </div>
            )
          }
        }

        // Case 2: Text content containing script tag or Gist URL
        if (child.nodeType === 'text') {
          const textContent = (child as Text).value || ''
          const gistInfo = parseGitHubGistUrl(textContent)

          if (gistInfo.isGist && gistInfo.gistId) {
            return (
              <div className={styles.embeddedGistContainer}>
                <GitHubGist
                  gistId={gistInfo.gistId}
                  file={gistInfo.file || undefined}
                  className={styles.embeddedGist}
                />
              </div>
            )
          }
        }
      }

      return (
        <p className={styles.paragraph} style={{ marginTop: 0 }}>
          {children}
        </p>
      )
    },
    // Ignore H1 elements - blog post already has an H1 title
    [BLOCKS.HEADING_1]: () => null,
    // Ignore table elements
    [BLOCKS.TABLE]: () => null,
    [BLOCKS.TABLE_ROW]: () => null,
    [BLOCKS.TABLE_CELL]: () => null,
    [BLOCKS.TABLE_HEADER_CELL]: () => null,
    [BLOCKS.HEADING_2]: (_node, children: ReactNode) => (
      <h2 className={styles.heading2}>{children}</h2>
    ),
    [BLOCKS.HEADING_3]: (_node, children: ReactNode) => (
      <h3 className={styles.heading3}>{children}</h3>
    ),
    [BLOCKS.HEADING_4]: (_node, children: ReactNode) => (
      <h4 className={styles.heading4}>{children}</h4>
    ),
    [BLOCKS.HEADING_5]: (_node, children: ReactNode) => (
      <h5 className={styles.heading5}>{children}</h5>
    ),
    [BLOCKS.HEADING_6]: (_node, children: ReactNode) => (
      <h6 className={styles.heading6}>{children}</h6>
    ),
    [BLOCKS.UL_LIST]: (_node, children: ReactNode) => (
      <ul className={styles.unorderedList}>{children}</ul>
    ),
    [BLOCKS.OL_LIST]: (_node, children: ReactNode) => (
      <ol className={styles.orderedList}>{children}</ol>
    ),
    [BLOCKS.LIST_ITEM]: (_node, children: ReactNode) => (
      <li className={styles.listItem}>{children}</li>
    ),
    [BLOCKS.QUOTE]: (_node, children: ReactNode) => (
      <blockquote className={styles.blockquote}>{children}</blockquote>
    ),
    [BLOCKS.HR]: () => <hr className={styles.horizontalRule} />,
    [BLOCKS.EMBEDDED_ASSET]: (node: Block | Inline) => {
      const asset = node.data?.target as EmbeddedAssetTarget | undefined

      if (!asset) return renderAssetPlaceholder('Missing asset data')
      if (!asset.fields) return renderAssetPlaceholder('Asset fields missing')
      if (!asset.fields.file) {
        return renderAssetPlaceholder('Asset file missing')
      }

      const { url, fileName, contentType } = asset.fields.file
      if (!url) return renderAssetPlaceholder('Image URL missing')

      let imageUrl = url
      if (url.startsWith('//')) {
        imageUrl = `https:${url}`
      } else if (url.startsWith('/')) {
        imageUrl = `https://images.ctfassets.net${url}`
      } else if (!url.startsWith('http')) {
        imageUrl = `https:${url}`
      }

      if (contentType?.startsWith('image/')) {
        const dimensions = asset.fields.file.details?.image || {}
        const width = dimensions.width || 800
        const height = dimensions.height || 400
        const alt =
          asset.fields.title ||
          asset.fields.description ||
          fileName ||
          'Embedded image'

        return (
          <figure className={styles.embeddedImageContainer}>
            <EmbeddedImage
              src={imageUrl}
              alt={alt}
              width={width}
              height={height}
              className={styles.embeddedImage}
              sizes="(max-width: 768px) 100vw, (max-width: 1200px) 80vw, 800px"
            />
            {asset.fields.description && (
              <figcaption className={styles.embeddedImageCaption}>
                {asset.fields.description}
              </figcaption>
            )}
          </figure>
        )
      }

      return renderAssetPlaceholder(
        `Non-image asset: ${fileName || 'Unknown file'}`
      )
    },
    [INLINES.HYPERLINK]: (node: Block | Inline, children: ReactNode) => {
      const url = node.data?.uri

      if (!isSafeHref(url)) {
        return <span>{children}</span>
      }

      const internalHref = resolveInternalHref(url)
      if (internalHref) {
        return (
          <Link href={internalHref} className={styles.link}>
            {children}
          </Link>
        )
      }

      return (
        <a
          href={url}
          className={styles.link}
          target="_blank"
          rel="noopener noreferrer"
        >
          {children}
        </a>
      )
    },
  },
  renderMark: {
    [MARKS.BOLD]: (text: ReactNode) => (
      <strong className={styles.bold}>{text}</strong>
    ),
    [MARKS.ITALIC]: (text: ReactNode) => (
      <em className={styles.italic}>{text}</em>
    ),
    [MARKS.UNDERLINE]: (text: ReactNode) => (
      <u className={styles.underline}>{text}</u>
    ),
    [MARKS.CODE]: (text: ReactNode) => (
      <code className={styles.inlineCode}>{text}</code>
    ),
  },
  renderText: (text: string) => {
    const lines = text.split(/\r?\n/)

    if (lines.length === 1) {
      return text
    }

    return lines.reduce(
      (acc, line, index) => {
        if (index === 0) {
          return [line]
        }
        return [...acc, <br key={`br-${index}`} />, line]
      },
      [] as (string | React.ReactElement)[]
    )
  },
}

export default function RichTextRenderer({ content }: RichTextRendererProps) {
  if (!content) {
    return <p>No content available.</p>
  }

  const usedHeadingIds = new Map<string, number>()
  const getHeadingId = (node: Block | Inline) => {
    const text = extractNodePlainText(
      node as unknown as RichTextNodeLike
    ).trim()
    return text ? createHeadingSlug(text, usedHeadingIds) : undefined
  }

  const optionsWithHeadingIds: Options = {
    ...renderOptions,
    renderNode: {
      ...renderOptions.renderNode,
      [BLOCKS.HEADING_2]: (node, children: ReactNode) => (
        <h2 id={getHeadingId(node)} className={styles.heading2}>
          {children}
        </h2>
      ),
      [BLOCKS.HEADING_3]: (node, children: ReactNode) => (
        <h3 id={getHeadingId(node)} className={styles.heading3}>
          {children}
        </h3>
      ),
      [BLOCKS.HEADING_4]: (node, children: ReactNode) => (
        <h4 id={getHeadingId(node)} className={styles.heading4}>
          {children}
        </h4>
      ),
    },
  }

  return (
    <div className={styles.richTextContent}>
      {documentToReactComponents(content, optionsWithHeadingIds)}
    </div>
  )
}
