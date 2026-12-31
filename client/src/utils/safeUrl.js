/* Author: Praveen Kumar Jayswal */
/**
 * URL safety for links/images that come from an agent, an LLM, or a stored
 * row — i.e. content we did not author. React escapes text, but an
 * `href="javascript:…"` is still a live script URL when clicked, so every
 * such URL is allowlisted by scheme before it reaches the DOM.
 */

// Ordinary outbound link (publish intent URL, scheduled result, …).
export function isSafeHttpUrl(url) {
  if (!url || typeof url !== 'string') return false;
  try {
    const u = new URL(url, window.location.origin);
    return u.protocol === 'https:' || u.protocol === 'http:';
  } catch {
    return false;
  }
}

// Image that may legitimately be an inline/persisted payload.
export function isSafeImageSrc(url) {
  if (!url || typeof url !== 'string') return false;
  if (url.startsWith('data:image/')) return true;
  if (url.startsWith('blob:')) return true;
  return isSafeHttpUrl(url);
}

// href value for stored/agent URLs: undefined (inert anchor) when unsafe.
export function safeHref(url) { return isSafeHttpUrl(url) ? url : undefined; }
