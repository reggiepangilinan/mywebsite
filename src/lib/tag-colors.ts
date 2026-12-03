export const TAG_TONES = [
  'cobalt',
  'emerald',
  'amber',
  'crimson',
  'teal',
  'violet',
  'terracotta',
  'moss',
] as const

export type TagTone = (typeof TAG_TONES)[number]

/**
 * Deterministically maps a tag name to one of the blog's curated high-contrast
 * Swiss poster color tones so tags look organically varied while staying
 * consistent across the filter bar, post cards, and article pages.
 */
export function getTagTone(tag: string): TagTone {
  const normalized = tag.trim().toLowerCase()
  let hash = 2166136261
  for (let i = 0; i < normalized.length; i++) {
    hash ^= normalized.charCodeAt(i)
    hash = Math.imul(hash, 16777619)
  }
  return TAG_TONES[(hash >>> 0) % TAG_TONES.length]
}
