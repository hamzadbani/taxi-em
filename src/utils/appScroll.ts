/** The app mounts in #root, which is position:fixed + overflow-y:auto (see index.html).
 *  Window scroll stays at 0 — use this for scroll position and listeners on all devices. */
export function getAppScrollEl(): HTMLElement | null {
  return document.getElementById('root');
}

export function getAppScrollTop(): number {
  const root = getAppScrollEl();
  if (root && root.scrollHeight > root.clientHeight) return root.scrollTop;
  return window.scrollY;
}

export function subscribeAppScroll(handler: () => void): () => void {
  const root = getAppScrollEl();
  const target: Window | HTMLElement = root ?? window;
  const opts: AddEventListenerOptions = { passive: true };
  target.addEventListener('scroll', handler, opts);
  return () => target.removeEventListener('scroll', handler);
}
