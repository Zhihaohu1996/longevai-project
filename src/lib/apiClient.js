// Typed-ish HTTP client for the LongevAI API.
//
// - Same-origin `/api/v1` (Vite proxies to :3001 in dev; nginx in prod), so the
//   httpOnly auth cookies ride along with `credentials: 'include'`.
// - Understands the API's single error envelope and throws a structured
//   ApiError the UI can branch on by `code` (which it maps to a localized
//   ES/EN message — the server `message` is developer English, never shown).
// - Transparently refreshes an expired access token once, then replays the
//   original request, so a 15-minute token expiry is invisible to the user.

const BASE = '/api/v1'

export class ApiError extends Error {
  constructor(status, code, message, details, requestId) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.code = code
    this.details = details
    this.requestId = requestId
  }
}

async function request(method, path, body, { retryOn401 = true } = {}) {
  let res
  try {
    res = await fetch(BASE + path, {
      method,
      credentials: 'include',
      headers: body !== undefined ? { 'Content-Type': 'application/json' } : undefined,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    })
  } catch {
    // Network / server-down: a distinct code so the UI can say "sin conexión".
    throw new ApiError(0, 'NETWORK', 'Network request failed')
  }

  // Access token expired mid-session: silently refresh once and replay.
  if (res.status === 401 && retryOn401 && !path.startsWith('/auth/')) {
    let refreshed
    try {
      refreshed = await fetch(`${BASE}/auth/refresh`, { method: 'POST', credentials: 'include' })
    } catch {
      refreshed = null
    }
    if (refreshed?.ok) return request(method, path, body, { retryOn401: false })
  }

  const text = await res.text()
  let data = null
  if (text) {
    try {
      data = JSON.parse(text)
    } catch {
      data = null
    }
  }

  if (!res.ok) {
    const e = data?.error ?? {}
    throw new ApiError(res.status, e.code ?? 'ERROR', e.message ?? res.statusText, e.details, e.requestId)
  }
  return data
}

export const api = {
  get: (path) => request('GET', path),
  post: (path, body) => request('POST', path, body),
  patch: (path, body) => request('PATCH', path, body),
  del: (path) => request('DELETE', path),
}
