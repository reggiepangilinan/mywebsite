/* eslint-disable @typescript-eslint/no-explicit-any */
import { getContentfulClient } from '@/lib/contentful'

/**
 * Resolve any embedded Contentful RichText assets that were not already
 * populated inline by `include: 2`. Skips extra Contentful API round-trips
 * whenever all embedded assets already have `fields.file.url`.
 */
export async function resolveRichTextAssets(
  richTextContent: any,
  options: { preview?: boolean } = {}
): Promise<any> {
  if (!richTextContent || !richTextContent.content) {
    return richTextContent
  }

  // Collect only embedded asset IDs missing resolved file metadata
  const unresolvedIds = new Set<string>()
  const findUnresolvedAssetIds = (node: any): void => {
    if (
      node.nodeType === 'embedded-asset-block' &&
      node.data?.target?.sys?.id &&
      !node.data?.target?.fields?.file?.url
    ) {
      unresolvedIds.add(node.data.target.sys.id)
    }

    if (Array.isArray(node.content)) {
      for (const child of node.content) {
        findUnresolvedAssetIds(child)
      }
    }
  }

  findUnresolvedAssetIds(richTextContent)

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
    } as any)

    const assetMap = new Map()
    for (const asset of assets.items) {
      assetMap.set(asset.sys.id, asset)
    }

    const replaceAssetReferences = (node: any): any => {
      if (
        node.nodeType === 'embedded-asset-block' &&
        node.data?.target?.sys?.id &&
        !node.data?.target?.fields?.file?.url
      ) {
        const fullAsset = assetMap.get(node.data.target.sys.id)
        if (fullAsset) {
          return {
            ...node,
            data: {
              ...node.data,
              target: fullAsset,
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

    return replaceAssetReferences(richTextContent)
  } catch (error) {
    console.error('Failed to resolve rich text assets:', error)
    return richTextContent
  }
}
