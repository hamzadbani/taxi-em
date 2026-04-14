import type { MouseEvent } from 'react'

const ROOT_ID = 'root'

/**
 * Scroll target into view inside `#root` (fixed app scrollport). Falls back to
 * `scrollIntoView` if `#root` is missing.
 */
export function scrollElementIntoAppView(
  element: HTMLElement,
  options?: { offset?: number; behavior?: ScrollBehavior },
): void {
  const root = document.getElementById(ROOT_ID)
  const offset = options?.offset ?? 12
  const behavior = options?.behavior ?? 'smooth'
  if (root) {
    const top =
      element.getBoundingClientRect().top -
      root.getBoundingClientRect().top +
      root.scrollTop
    root.scrollTo({ top: Math.max(0, top - offset), behavior })
  } else {
    element.scrollIntoView({ behavior, block: 'start' })
  }
}

function notifyHashListeners(): void {
  try {
    window.dispatchEvent(new Event('hashchange'))
  } catch {
    /* ignore */
  }
}

/**
 * `href` is `#section` or `#section?foo=bar` (query after # is still one fragment string).
 * Returns true if the navigation was handled (caller should preventDefault).
 * For `#contact`, retries briefly so it works while the Contact chunk is still loading.
 */
export function scrollToHashHref(href: string): boolean {
  if (!href.startsWith('#')) return false
  const withoutHash = href.slice(1)
  const id = withoutHash.split('?')[0]
  if (!id) return false

  const apply = (): boolean => {
    const el = document.getElementById(id)
    if (!el) return false
    scrollElementIntoAppView(el)
    try {
      history.replaceState(null, '', `#${withoutHash}`)
    } catch {
      /* ignore */
    }
    notifyHashListeners()
    return true
  }

  if (apply()) return true

  if (id !== 'contact') return false

  let attempts = 0
  const maxAttempts = 90
  const timer = window.setInterval(() => {
    attempts += 1
    if (apply() || attempts >= maxAttempts) {
      window.clearInterval(timer)
    }
  }, 40)

  return true
}

export function onInPageHashClick(e: MouseEvent<HTMLAnchorElement>): void {
  const href = e.currentTarget.getAttribute('href')
  if (!href?.startsWith('#')) return
  if (scrollToHashHref(href)) e.preventDefault()
}

/** After `navigate('/')` from 404, wait for the home tree to mount then scroll. */
export function scrollToSectionIdAfterNavigation(
  sectionId: string,
  hash: string = `#${sectionId}`,
  delayMs = 280,
): void {
  window.setTimeout(() => {
    const el = document.getElementById(sectionId)
    if (!el) return
    scrollElementIntoAppView(el)
    try {
      history.replaceState(null, '', hash)
    } catch {
      /* ignore */
    }
    notifyHashListeners()
  }, delayMs)
}
