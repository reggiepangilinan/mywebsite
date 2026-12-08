import type { Document } from '@contentful/rich-text-types'
import { getContentfulClient } from '@/lib/contentful'

interface AssetFileLike {
  url?: string
}

interface AssetTargetLike {
  sys?: { id?: string }
  fields?: { file?: AssetFileLike }
}

interface RichTextAssetNode {
  nodeType?: string
  data?: {
    target?: AssetTargetLike
    [key: string]: unknown
  }
  content?: RichTextAssetNode[]
  [key: string]: unknown
}

/**
 * Resolve any embedded Contentful RichText assets that were not already
 * populated inline by `include: 2`. Skips extra Contentful API round-trips
 * whenever all embedded assets already have `fields.file.url`.
 */
export async function resolveRichTextAssets(
  richTextContent: Document,
  options: { preview?: boolean } = {}
): Promise<Document> {
  if (!richTextContent || !richTextContent.content) {
    return richTextContent
  }

  const rootNode = richTextContent as unknown as RichTextAssetNode

  // Collect only embedded asset IDs missing resolved file metadata
  const unresolvedIds = new Set<string>()
  const findUnresolvedAssetIds = (node: RichTextAssetNode): void => {
    const targetId = node.data?.target?.sys?.id
    if (
      node.nodeType === 'embedded-asset-block' &&
      targetId &&
      !node.data?.target?.fields?.file?.url
    ) {
      unresolvedIds.add(targetId)
    }

    if (Array.isArray(node.content)) {
      for (const child of node.content) {
        findUnresolvedAssetIds(child)
      }
    }
  }

  findUnresolvedAssetIds(rootNode)

  if (unresolvedIds.size === 0) {
    return richTextContent
  }

  const { preview = false } = options
  const client = getContentfulClient(preview)

  if (!client) {
    console.warn('Contentful credentials not available for asset resolution')
    return richTextContent
  }

  try {
    const assets = await client.getAssets({
      'sys.id[in]': Array.from(unresolvedIds),
    })

    const assetMap = new Map<string, unknown>()
    for (const asset of assets.items) {
      assetMap.set(asset.sys.id, asset)
    }

    const replaceAssetReferences = (
      node: RichTextAssetNode
    ): RichTextAssetNode => {
      const targetId = node.data?.target?.sys?.id
      if (
        node.nodeType === 'embedded-asset-block' &&
        targetId &&
        !node.data?.target?.fields?.file?.url
      ) {
        const fullAsset = assetMap.get(targetId)
        if (fullAsset) {
          return {
            ...node,
            data: {
              ...node.data,
              target: fullAsset as AssetTargetLike,
            },
          }
        }
      }

      if (Array.isArray(node.content)) {
        return {
          ...node,
          content: node.content.map(replaceAssetReferences),
        }
      }

      return node
    }

    return replaceAssetReferences(rootNode) as unknown as Document
  } catch (error) {
    console.error('Failed to resolve rich text assets:', error)
    return richTextContent
  }
}
