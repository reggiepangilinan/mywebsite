// Blog configuration
export const blogConfig = {
  // ISR revalidation time in seconds
  // 3600 = 1 hour, 1800 = 30 minutes, 300 = 5 minutes
  revalidate: 300,

  // Pagination settings
  postsPerPage: 10,

  // Maximum length for blog post excerpts
  excerptMaxLength: 250,

  // Date formatting options (full date + time for detail/legacy views)
  dateFormat: {
    year: 'numeric' as const,
    month: 'long' as const,
    day: 'numeric' as const,
    hour: 'numeric' as const,
    minute: '2-digit' as const,
    hour12: true as const,
  },

  // Clean editorial date formatting for blog listing pages (no timestamp)
  listDateFormat: {
    year: 'numeric' as const,
    month: 'long' as const,
    day: 'numeric' as const,
  },

  // AI & instant blog search configuration
  search: {
    maxQueryLength: 200,
    cacheTtlMs: 10 * 60 * 1000, // 10 minutes
    rateLimitWindowMs: 60 * 1000, // 1 minute
    rateLimitMaxRequests: 10,
    defaultGeminiModel: 'gemini-3.5-flash-lite',
    maxBodyCharsPerPost: 1800,
    maxCatalogPosts: 100,
    starterPrompts: [
      'How does on-demand ISR revalidation work?',
      'How do you optimize Next.js for SEO and AI search?',
      'How is the Git-to-Contentful publishing pipeline built?',
      'How do you embed GitHub Gists or QR sharing?',
    ],
  },
}
