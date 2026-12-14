/**
 * CSRF-aware fetch utility
 * Use this instead of regular fetch for admin API calls
 */

import { getCsrfTokenFromCookie } from '@/hooks/use-csrf'

/**
 * Fetch wrapper that automatically includes CSRF token
 * Use this instead of fetch for admin API calls
 */
async function refreshCsrfToken(): Promise<string | null> {
  // The proxy issues the double-submit cookie on safe GETs when absent.
  // Clear any stale cookie first so a fresh, matching token is issued —
  // this self-heals long-lived admin tabs whose 24h cookie expired or
  // was issued under a different deployment host.
  try {
    document.cookie = 'csrf-token=; Max-Age=0; Path=/; SameSite=Lax'
    await fetch('/api/settings', { method: 'GET', cache: 'no-store' })
  } catch {
    // fall through; the retry will surface the real error
  }
  return getCsrfTokenFromCookie()
}

export async function csrfFetch(
  url: string,
  options: RequestInit = {}
): Promise<Response> {
  const method = (options.method || 'GET').toUpperCase()
  let csrfToken = getCsrfTokenFromCookie()
  if (!csrfToken && method !== 'GET' && typeof document !== 'undefined') {
    csrfToken = await refreshCsrfToken()
  }

  const doFetch = (token: string | null) => {
    const headers = new Headers(options.headers)
    if (token) headers.set('x-csrf-token', token)
    return fetch(url, { ...options, headers })
  }

  const response = await doFetch(csrfToken)
  if (response.status === 403 && method !== 'GET' && typeof document !== 'undefined') {
    // Peek without consuming: only retry genuine CSRF rejections, once,
    // with a freshly issued token. Body is replayable for our callers
    // (JSON strings / FormData), so resending is safe.
    const peek = await response.clone().json().catch(() => null)
    if (peek && typeof peek.error === 'string' && /csrf/i.test(peek.error)) {
      const fresh = await refreshCsrfToken()
      if (fresh && fresh !== csrfToken) return doFetch(fresh)
    }
  }
  return response
}
