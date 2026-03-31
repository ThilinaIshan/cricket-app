/**
 * Base URL for API calls. Dev: leave empty so `/api/*` hits the Vite proxy.
 * Production: set `VITE_API_BASE` to the API origin (no trailing slash).
 */
export function getApiBaseUrl() {
  return import.meta.env.VITE_API_BASE ?? ''
}

function buildUrl(path) {
  const base = getApiBaseUrl().replace(/\/$/, '')
  const p = path.startsWith('/') ? path : `/${path}`
  return `${base}${p}`
}

/**
 * @param {string} path
 * @param {RequestInit & { json?: boolean, parseJson?: boolean }} [options]
 * @returns {Promise<unknown>}
 */
export async function apiRequest(path, options = {}) {
  const { json: jsonBody, parseJson = true, headers: initHeaders, ...rest } = options
  /** @type {HeadersInit} */
  const headers = { ...initHeaders }

  /** @type {RequestInit} */
  const init = { ...rest, headers }

  if (jsonBody !== undefined) {
    headers['Content-Type'] = 'application/json'
    init.body = JSON.stringify(jsonBody)
  }

  const res = await fetch(buildUrl(path), init)

  if (!res.ok) {
    let message = `HTTP ${res.status}`
    const text = await res.text()
    try {
      const err = JSON.parse(text)
      if (err && typeof err === 'object' && typeof err.error === 'string') {
        message = err.error
      }
    } catch {
      if (text) message = `${message}: ${text.slice(0, 200)}`
    }
    throw new Error(message)
  }

  if (!parseJson || res.status === 204) {
    return undefined
  }

  const ct = res.headers.get('content-type')
  if (ct?.includes('application/json')) {
    return res.json()
  }

  /** Proxies or older servers sometimes omit Content-Type; body may still be JSON. */
  const text = await res.text()
  if (!text.trim()) return undefined
  try {
    return JSON.parse(text)
  } catch {
    return undefined
  }
}
