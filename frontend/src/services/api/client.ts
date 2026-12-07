import type { ApiError, ProblemDetails } from '../../types/api'

export type ApiRequestInit = RequestInit & { skipSessionExpiredHandling?: boolean }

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

export function parseRetryAfterSeconds(value: string | null): number | null {
  if (!value) return null
  const trimmed = value.trim()
  if (!trimmed) return null

  if (/^\d+$/.test(trimmed)) {
    const seconds = Number.parseInt(trimmed, 10)
    return Number.isFinite(seconds) && seconds >= 0 ? seconds : null
  }

  // Retry-After can be an HTTP-date; reject plain numeric/signed values to avoid Date.parse quirks.
  if (/^[+-]?\d+(\.\d+)?$/.test(trimmed)) return null

  const dateMs = Date.parse(trimmed)
  if (Number.isNaN(dateMs)) return null
  const deltaMs = dateMs - Date.now()
  if (deltaMs <= 0) return 0
  const seconds = Math.ceil(deltaMs / 1000)
  return Number.isFinite(seconds) && seconds >= 0 ? seconds : null
}

function createApiError(status: number, problem: ProblemDetails | null, headers: Headers | null): ApiError {
  const message = problem?.detail ?? problem?.title ?? 'Não foi possível concluir. Tente novamente.'
  return Object.assign(new Error(message), {
    status,
    problem,
    headers,
    retryAfterSeconds: parseRetryAfterSeconds(headers?.get('Retry-After') ?? null),
  })
}

const sessionExpiredListeners = new Set<() => void>()
let isNotifyingSessionExpired = false

export function onSessionExpired(listener: () => void): () => void {
  sessionExpiredListeners.add(listener)
  return () => {
    sessionExpiredListeners.delete(listener)
  }
}

export const registerSessionExpiredListener = onSessionExpired
export const subscribeSessionExpired = onSessionExpired
export const addSessionExpiredListener = onSessionExpired

function notifySessionExpired() {
  if (isNotifyingSessionExpired) return
  isNotifyingSessionExpired = true
  try {
    for (const listener of [...sessionExpiredListeners]) {
      try {
        listener()
      } catch {
        // Ignore listener errors to avoid breaking the request flow.
      }
    }
    if (typeof window !== 'undefined') {
      try {
        window.dispatchEvent(new CustomEvent('compasso:session-expired'))
        window.dispatchEvent(new CustomEvent('session-expired'))
      } catch {
        // Ignore dispatch errors.
      }
    }
  } finally {
    isNotifyingSessionExpired = false
  }
}

function isSessionExpiredNotificationTarget(path: string, init: ApiRequestInit | undefined) {
  if (init?.skipSessionExpiredHandling) return false
  const normalizedPath = path.split('?')[0] ?? path
  if (
    normalizedPath === '/auth/me' ||
    normalizedPath.endsWith('/auth/me') ||
    normalizedPath === '/auth/login' ||
    normalizedPath.endsWith('/auth/login') ||
    normalizedPath === '/auth/logout' ||
    normalizedPath.endsWith('/auth/logout')
  ) {
    return false
  }
  return true
}

export async function sendApiRequest(path: string, init: ApiRequestInit = {}): Promise<Response> {
  const { skipSessionExpiredHandling, ...requestInit } = init
  void skipSessionExpiredHandling
  const method = (requestInit.method ?? 'GET').toUpperCase()
  const headers = new Headers(requestInit.headers)
  const isFormData = typeof FormData !== 'undefined' && requestInit.body instanceof FormData

  if (requestInit.body && !headers.has('Content-Type') && !isFormData) {
    headers.set('Content-Type', 'application/json')
  }

  if (!SAFE_METHODS.has(method)) {
    const csrfToken = readCookie(CSRF_COOKIE_NAME)
    if (csrfToken) headers.set(CSRF_HEADER_NAME, csrfToken)
  }

  const response = await fetch(`${API_BASE_URL}${path.startsWith('/') ? path : `/${path}`}`, {
    ...requestInit,
    method,
    headers,
    credentials: 'include',
  })

  if (!response.ok) {
    const contentType = response.headers.get('content-type') ?? ''
    let problem: ProblemDetails | null = null

    if (contentType.includes('application/problem+json')) {
      try {
        problem = (await response.json()) as ProblemDetails
      } catch {
        problem = null
      }
    }

    const apiError = createApiError(response.status, problem, response.headers)
    if (
      response.status === 401 &&
      problem?.code === 'UNAUTHORIZED' &&
      isSessionExpiredNotificationTarget(path, init)
    ) {
      notifySessionExpired()
    }
    throw apiError
  }

  return response
}

/** JSON API client. Session cookies are sent automatically; no bearer token is used. */
export async function apiRequest<T>(path: string, init: ApiRequestInit = {}): Promise<T> {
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
  init: ApiRequestInit = {},
): Promise<{ blob: Blob; filename: string | null }> {
  const response = await sendApiRequest(path, init)
  return {
    blob: await response.blob(),
    filename: getFilenameFromContentDisposition(response.headers.get('Content-Disposition')),
  }
}
