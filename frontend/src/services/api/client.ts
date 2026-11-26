import type { ApiError, ProblemDetails } from '../../types/api'

const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL ?? '/api/v1').replace(/\/$/, '')
const CSRF_COOKIE_NAME = 'XSRF-TOKEN'
const CSRF_HEADER_NAME = 'X-XSRF-TOKEN'
const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS', 'TRACE'])

function readCookie(name: string): string | null {
  const prefix = `${name}=`
  const cookie = document.cookie.split('; ').find((item) => item.startsWith(prefix))

  if (!cookie) return null

  try {
    return decodeURIComponent(cookie.slice(prefix.length))
  } catch {
    return cookie.slice(prefix.length)
  }
}

function createApiError(status: number, problem: ProblemDetails | null): ApiError {
  const message = problem?.detail ?? problem?.title ?? `A API respondeu com HTTP ${status}.`
  return Object.assign(new Error(message), { status, problem })
}

export async function sendApiRequest(path: string, init: RequestInit): Promise<Response> {
  const method = (init.method ?? 'GET').toUpperCase()
  const headers = new Headers(init.headers)

  if (init.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json')
  }

  if (!SAFE_METHODS.has(method)) {
    const csrfToken = readCookie(CSRF_COOKIE_NAME)
    if (csrfToken) headers.set(CSRF_HEADER_NAME, csrfToken)
  }

  const response = await fetch(`${API_BASE_URL}${path.startsWith('/') ? path : `/${path}`}`, {
    ...init,
    method,
    headers,
    credentials: 'include',
  })

  if (!response.ok) {
    const contentType = response.headers.get('content-type') ?? ''
    let problem: ProblemDetails | null = null

    if (contentType.includes('application/problem+json')) {
      problem = (await response.json()) as ProblemDetails
    }

    throw createApiError(response.status, problem)
  }

  return response
}

/** JSON API client. Session cookies are sent automatically; no bearer token is used. */
export async function apiRequest<T>(path: string, init: RequestInit = {}): Promise<T> {
  const response = await sendApiRequest(path, init)

  if (response.status === 204) return undefined as T

  const contentType = response.headers.get('content-type') ?? ''
  if (!contentType.includes('application/json') && !contentType.includes('+json')) {
    return undefined as T
  }

  return (await response.json()) as T
}

function getFilenameFromContentDisposition(header: string | null): string | null {
  if (!header) return null
  const utf8Match = header.match(/filename\*=UTF-8''([^;]+)/i)
  if (utf8Match?.[1]) {
    try {
      return decodeURIComponent(utf8Match[1])
    } catch {
      return utf8Match[1]
    }
  }
  const basicMatch = header.match(/filename="?([^";]+)"?/i)
  return basicMatch?.[1] ?? null
}

/** Use for endpoints that return files or another non-JSON representation. */
export async function apiDownload(
  path: string,
  init: RequestInit = {},
): Promise<{ blob: Blob; filename: string | null }> {
  const response = await sendApiRequest(path, init)
  return {
    blob: await response.blob(),
    filename: getFilenameFromContentDisposition(response.headers.get('Content-Disposition')),
  }
}
