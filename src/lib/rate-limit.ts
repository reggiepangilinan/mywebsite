export interface RateLimiterOptions {
  windowMs: number
  maxRequests: number
  maxTrackedKeys?: number
}

export interface SlidingWindowRateLimiter {
  isLimited: (key: string, now?: number) => boolean
  reset: () => void
}

/**
 * In-memory sliding-window rate limiter with bounded map pruning.
 */
export function createSlidingWindowRateLimiter({
  windowMs,
  maxRequests,
  maxTrackedKeys = 500,
}: RateLimiterOptions): SlidingWindowRateLimiter {
  const requestLog = new Map<string, number[]>()

  return {
    isLimited(key: string, now = Date.now()): boolean {
      const windowStart = now - windowMs
      const timestamps = (requestLog.get(key) || []).filter(
        (ts) => ts > windowStart
      )

      if (timestamps.length >= maxRequests) {
        requestLog.set(key, timestamps)
        return true
      }

      timestamps.push(now)
      requestLog.set(key, timestamps)

      if (requestLog.size > maxTrackedKeys) {
        for (const [trackedKey, list] of requestLog.entries()) {
          const recent = list.filter((ts) => ts > windowStart)
          if (recent.length === 0) {
            requestLog.delete(trackedKey)
          } else {
            requestLog.set(trackedKey, recent)
          }
        }
      }

      return false
    },
    reset() {
      requestLog.clear()
    },
  }
}

export interface TtlCacheOptions {
  ttlMs: number
  maxEntries?: number
}

export interface TtlCache<T> {
  get: (key: string, now?: number) => T | null
  set: (key: string, value: T, now?: number) => void
  clear: () => void
}

/**
 * Bounded in-memory TTL cache with oldest-entry eviction.
 */
export function createTtlCache<T>({
  ttlMs,
  maxEntries = 100,
}: TtlCacheOptions): TtlCache<T> {
  const store = new Map<string, { expiresAt: number; value: T }>()

  return {
    get(key: string, now = Date.now()): T | null {
      const entry = store.get(key)
      if (!entry) return null
      if (now > entry.expiresAt) {
        store.delete(key)
        return null
      }
      return entry.value
    },
    set(key: string, value: T, now = Date.now()): void {
      if (store.size >= maxEntries && !store.has(key)) {
        const oldestKey = store.keys().next().value
        if (oldestKey !== undefined) {
          store.delete(oldestKey)
        }
      }
      store.set(key, {
        expiresAt: now + ttlMs,
        value,
      })
    },
    clear() {
      store.clear()
    },
  }
}

export interface CachedLoader<T> {
  get: (now?: number) => Promise<T>
  peek: () => T | null
  clear: () => void
}

/**
 * Single-value TTL loader used to cache the searchable blog catalog across
 * search requests without hammering Contentful.
 */
export function createCachedLoader<T>(
  ttlMs: number,
  loader: () => Promise<T>
): CachedLoader<T> {
  let entry: { expiresAt: number; value: T } | null = null

  return {
    async get(now = Date.now()): Promise<T> {
      if (entry && now < entry.expiresAt) {
        return entry.value
      }
      const value = await loader()
      entry = { expiresAt: now + ttlMs, value }
      return value
    },
    peek(): T | null {
      return entry ? entry.value : null
    },
    clear() {
      entry = null
    },
  }
}
