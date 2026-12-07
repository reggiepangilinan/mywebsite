/**
 * Reference-counted scroll lock for modals and mobile navigation drawers.
 *
 * Avoids `body { position: fixed; top: -scrollY }`, which breaks `position: sticky`
 * headers on mobile Safari/Chrome when triggered mid-page, and prevents overlapping
 * overlays (e.g. closing mobile menu while opening Ask AI) from leaking `overflow: hidden`.
 */

let lockCount = 0
let savedHtmlOverflow = ''
let savedHtmlOverscroll = ''
let savedBodyOverflow = ''
let savedBodyOverscroll = ''

export function lockBodyScroll(): () => void {
  if (typeof document === 'undefined') {
    return () => {}
  }

  let released = false

  if (lockCount === 0) {
    savedHtmlOverflow = document.documentElement.style.overflow
    savedHtmlOverscroll = document.documentElement.style.overscrollBehavior
    savedBodyOverflow = document.body.style.overflow
    savedBodyOverscroll = document.body.style.overscrollBehavior

    document.documentElement.style.overflow = 'hidden'
    document.documentElement.style.overscrollBehavior = 'none'
    document.body.style.overflow = 'hidden'
    document.body.style.overscrollBehavior = 'none'
  }

  lockCount += 1

  return () => {
    if (released || typeof document === 'undefined') return
    released = true
    lockCount = Math.max(0, lockCount - 1)

    if (lockCount === 0) {
      document.documentElement.style.overflow = savedHtmlOverflow
      document.documentElement.style.overscrollBehavior = savedHtmlOverscroll
      document.body.style.overflow = savedBodyOverflow
      document.body.style.overscrollBehavior = savedBodyOverscroll
    }
  }
}
