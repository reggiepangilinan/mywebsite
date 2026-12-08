import { describe, expect, it, vi } from 'vitest'
import {
  createCachedLoader,
  createSlidingWindowRateLimiter,
  createTtlCache,
} from '@/lib/rate-limit'

describe('rate-limit utilities', () => {
  it('enforces sliding-window request limits and resets after window expires', () => {
    const limiter = createSlidingWindowRateLimiter({
      windowMs: 1000,
      maxRequests: 2,
    })

    expect(limiter.isLimited('1.2.3.4', 100)).toBe(false)
    expect(limiter.isLimited('1.2.3.4', 200)).toBe(false)
    expect(limiter.isLimited('1.2.3.4', 300)).toBe(true)

    // Other IP is unaffected
    expect(limiter.isLimited('5.6.7.8', 300)).toBe(false)

    // After first request exits the 1000ms window
    expect(limiter.isLimited('1.2.3.4', 1150)).toBe(false)
  })

  it('stores, expires, and evicts oldest entries in TTL cache', () => {
    const cache = createTtlCache<string>({ ttlMs: 500, maxEntries: 2 })

    cache.set('a', '1', 1000)
    cache.set('b', '2', 1000)
    expect(cache.get('a', 1200)).toBe('1')

    // Adding a 3rd evicts oldest ('a')
    cache.set('c', '3', 1200)
    expect(cache.get('a', 1200)).toBeNull()
    expect(cache.get('b', 1200)).toBe('2')
    expect(cache.get('c', 1200)).toBe('3')

    // Expired after ttlMs
    expect(cache.get('b', 1600)).toBeNull()
  })

  it('caches loader result until TTL expires and supports peek()', async () => {
    const fn = vi.fn().mockResolvedValue(['item-1'])
    const loader = createCachedLoader(1000, fn)

    expect(loader.peek()).toBeNull()
    expect(await loader.get(100)).toEqual(['item-1'])
    expect(loader.peek()).toEqual(['item-1'])
    expect(await loader.get(500)).toEqual(['item-1'])
    expect(fn).toHaveBeenCalledTimes(1)

    // Expired at t=1200 triggers refresh
    await loader.get(1200)
    expect(fn).toHaveBeenCalledTimes(2)
  })
})
