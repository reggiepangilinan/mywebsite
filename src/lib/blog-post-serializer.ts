import { BlogPost, BlogPostFields } from '@/lib/contentful'

/**
 * Strip heavy RichText body content before serializing posts into client bundles
 * or lightweight search index responses.
 */
export function serializePostForList(post: BlogPost): BlogPost {
  const fields = post.fields as unknown as BlogPostFields & {
    featuredImage?: {
      fields?: { file?: { url?: string }; title?: string }
    }
  }

  return {
    sys: { id: post.sys.id },
    fields: {
      title: fields.title,
      subtitle: fields.subtitle,
      slug: fields.slug,
      excerpt: fields.excerpt,
      publishDate: fields.publishDate,
      tags: Array.isArray(fields.tags) ? fields.tags : [],
      author: fields.author,
      featuredImage: fields.featuredImage?.fields?.file?.url
        ? {
            fields: {
              file: { url: fields.featuredImage.fields.file.url },
              title: fields.featuredImage.fields.title,
            },
          }
        : undefined,
    },
  } as unknown as BlogPost
}
